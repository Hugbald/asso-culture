"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { createEvent } from "../actions";
import type { UserRole, EventMeal } from "@/lib/types";

interface NightEntry {
  key: string;
  label: string;
  date: string;
}

interface MealEntry {
  key: string;
  label: string;
  date: string;
  meal_type: EventMeal["meal_type"];
}

const MEAL_TYPE_LABELS: Record<EventMeal["meal_type"], string> = {
  breakfast: "Petit-déjeuner",
  brunch: "Brunch",
  lunch: "Déjeuner",
  snack: "Goûter",
  dinner: "Dîner",
};

function generateDateRange(start: string, end: string): string[] {
  const dates: string[] = [];
  const current = new Date(start);
  const last = new Date(end);
  while (current <= last) {
    dates.push(current.toISOString().slice(0, 10));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default function NouvelEvenementPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [carpoolingEnabled, setCarpoolingEnabled] = useState(false);
  const [nights, setNights] = useState<NightEntry[]>([]);
  const [meals, setMeals] = useState<MealEntry[]>([]);

  useEffect(() => {
    async function check() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      setAllowed(data?.role === "admin" || data?.role === "organizer");
      setLoading(false);
    }
    check();
  }, []);

  function handleDatesChange(newStart: string, newEnd: string) {
    setStartDate(newStart);
    setEndDate(newEnd);
    if (!newStart || !newEnd || newEnd < newStart) {
      setNights([]);
      setMeals([]);
      return;
    }
    const dates = generateDateRange(newStart, newEnd);

    // Auto-generate nights (all dates except the last)
    const newNights: NightEntry[] = dates.slice(0, -1).map((d) => ({
      key: `night-${d}`,
      label: `Nuit du ${formatDateLabel(d)}`,
      date: d,
    }));
    setNights(newNights);

    // Auto-generate meals
    const newMeals: MealEntry[] = [];
    dates.forEach((d, i) => {
      const isFirst = i === 0;
      const isLast = i === dates.length - 1;
      if (!isFirst) {
        newMeals.push({
          key: `breakfast-${d}`,
          label: `Petit-déjeuner ${formatDateLabel(d)}`,
          date: d,
          meal_type: "breakfast",
        });
      }
      newMeals.push({
        key: `lunch-${d}`,
        label: `Déjeuner ${formatDateLabel(d)}`,
        date: d,
        meal_type: "lunch",
      });
      if (!isLast) {
        newMeals.push({
          key: `dinner-${d}`,
          label: `Dîner ${formatDateLabel(d)}`,
          date: d,
          meal_type: "dinner",
        });
      }
    });
    setMeals(newMeals);
  }

  function addNight() {
    setNights((prev) => [
      ...prev,
      { key: `night-custom-${Date.now()}`, label: "", date: startDate || "" },
    ]);
  }

  function removeNight(key: string) {
    setNights((prev) => prev.filter((n) => n.key !== key));
  }

  function updateNight(key: string, field: keyof NightEntry, value: string) {
    setNights((prev) =>
      prev.map((n) => (n.key === key ? { ...n, [field]: value } : n))
    );
  }

  function addMeal() {
    setMeals((prev) => [
      ...prev,
      {
        key: `meal-custom-${Date.now()}`,
        label: "",
        date: startDate || "",
        meal_type: "lunch" as const,
      },
    ]);
  }

  function removeMeal(key: string) {
    setMeals((prev) => prev.filter((m) => m.key !== key));
  }

  function updateMeal(key: string, field: keyof MealEntry, value: string) {
    setMeals((prev) =>
      prev.map((m) => (m.key === key ? { ...m, [field]: value } : m))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const fd = new FormData();
    fd.set("title", title);
    fd.set("description", description);
    fd.set("location", location);
    fd.set("start_date", new Date(startDate).toISOString());
    fd.set("end_date", new Date(endDate).toISOString());
    fd.set("carpooling_enabled", String(carpoolingEnabled));
    fd.set(
      "nights",
      JSON.stringify(nights.filter((n) => n.label && n.date))
    );
    fd.set(
      "meals",
      JSON.stringify(
        meals
          .filter((m) => m.label && m.date)
          .map((m) => ({ label: m.label, date: m.date, meal_type: m.meal_type }))
      )
    );

    const result = await createEvent(fd);
    setSubmitting(false);

    if (result.success && result.data) {
      router.push(`/evenements/${result.data.id}`);
    } else if (!result.success) {
      setError(result.error);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
        <p className="font-medium">Accès refusé</p>
        <p className="mt-2 text-sm">
          Seuls les admins et organisateurs peuvent créer des événements.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Créer un événement
        </h1>
        <p className="mt-1 text-gray-600">
          Configurez les détails, nuitées et repas de votre événement.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Informations générales */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-semibold text-gray-900">
            Informations générales
          </h2>

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700">
              Titre <span className="text-red-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="Ex : Weekend annuel à la montagne"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              id="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="Détails de l'événement..."
            />
          </div>

          <div>
            <label htmlFor="location" className="block text-sm font-medium text-gray-700">
              Lieu
            </label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="Ex : Gîte du Col, 74000 Annecy"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="start_date" className="block text-sm font-medium text-gray-700">
                Date de début <span className="text-red-500">*</span>
              </label>
              <input
                id="start_date"
                type="date"
                required
                value={startDate}
                onChange={(e) => handleDatesChange(e.target.value, endDate)}
                className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
            <div>
              <label htmlFor="end_date" className="block text-sm font-medium text-gray-700">
                Date de fin <span className="text-red-500">*</span>
              </label>
              <input
                id="end_date"
                type="date"
                required
                value={endDate}
                min={startDate}
                onChange={(e) => handleDatesChange(startDate, e.target.value)}
                className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={carpoolingEnabled}
              onChange={(e) => setCarpoolingEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="text-sm text-gray-700">
              Activer le covoiturage pour cet événement
            </span>
          </label>
        </section>

        {/* Nuitées */}
        {startDate && endDate && endDate >= startDate && (
          <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Nuitées ({nights.length})
              </h2>
              <button
                type="button"
                onClick={addNight}
                className="text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                + Ajouter une nuit
              </button>
            </div>

            {nights.length === 0 && (
              <p className="text-sm text-gray-500">Aucune nuitée configurée.</p>
            )}

            <div className="space-y-3">
              {nights.map((night) => (
                <div
                  key={night.key}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-3"
                >
                  <input
                    type="text"
                    value={night.label}
                    onChange={(e) => updateNight(night.key, "label", e.target.value)}
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    placeholder="Libellé (ex : Nuit du vendredi)"
                  />
                  <input
                    type="date"
                    value={night.date}
                    onChange={(e) => updateNight(night.key, "date", e.target.value)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeNight(night.key)}
                    className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    aria-label="Supprimer"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Repas */}
        {startDate && endDate && endDate >= startDate && (
          <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Repas ({meals.length})
              </h2>
              <button
                type="button"
                onClick={addMeal}
                className="text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                + Ajouter un repas
              </button>
            </div>

            {meals.length === 0 && (
              <p className="text-sm text-gray-500">Aucun repas configuré.</p>
            )}

            <div className="space-y-3">
              {meals.map((meal) => (
                <div
                  key={meal.key}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-3"
                >
                  <input
                    type="text"
                    value={meal.label}
                    onChange={(e) => updateMeal(meal.key, "label", e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    placeholder="Libellé (ex : Dîner samedi)"
                  />
                  <select
                    value={meal.meal_type}
                    onChange={(e) => updateMeal(meal.key, "meal_type", e.target.value)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  >
                    {Object.entries(MEAL_TYPE_LABELS).map(([val, lbl]) => (
                      <option key={val} value={val}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={meal.date}
                    onChange={(e) => updateMeal(meal.key, "date", e.target.value)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeMeal(meal.key)}
                    className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    aria-label="Supprimer"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-primary-600 px-6 py-3 font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50"
          >
            {submitting ? "Création en cours…" : "Créer l'événement"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl border border-gray-300 px-6 py-3 font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
}
