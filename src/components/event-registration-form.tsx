"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { registerToEvent, cancelRegistration } from "@/app/(app)/evenements/actions";
import type { EventNight, EventMeal, EventRegistration } from "@/lib/types";

interface Props {
  eventId: string;
  nights: EventNight[];
  meals: EventMeal[];
  existingRegistration: EventRegistration | null;
}

const MEAL_TYPE_EMOJI: Record<string, string> = {
  breakfast: "🌅",
  brunch: "🥐",
  lunch: "🍽️",
  dinner: "🌙",
  snack: "☕",
};

export function EventRegistrationForm({
  eventId,
  nights,
  meals,
  existingRegistration,
}: Props) {
  const router = useRouter();
  const [selectedNights, setSelectedNights] = useState<Set<string>>(
    new Set(existingRegistration?.night_ids ?? [])
  );
  const [selectedMeals, setSelectedMeals] = useState<Set<string>>(
    new Set(existingRegistration?.meal_ids ?? [])
  );
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function toggleNight(id: string) {
    setSelectedNights((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleMeal(id: string) {
    setSelectedMeals((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedNights(new Set(nights.map((n) => n.id)));
    setSelectedMeals(new Set(meals.map((m) => m.id)));
  }

  function deselectAll() {
    setSelectedNights(new Set());
    setSelectedMeals(new Set());
  }

  async function handleSubmit() {
    setSubmitting(true);
    setMessage(null);
    const result = await registerToEvent(
      eventId,
      Array.from(selectedNights),
      Array.from(selectedMeals)
    );
    setSubmitting(false);
    if (result.success) {
      setMessage({
        type: "success",
        text: existingRegistration
          ? "Inscription mise à jour !"
          : "Inscription confirmée !",
      });
      router.refresh();
    } else {
      setMessage({ type: "error", text: result.error });
    }
  }

  async function handleCancel() {
    if (!confirm("Annuler votre inscription ?")) return;
    setSubmitting(true);
    const result = await cancelRegistration(eventId);
    setSubmitting(false);
    if (result.success) {
      setSelectedNights(new Set());
      setSelectedMeals(new Set());
      setMessage({ type: "success", text: "Inscription annulée." });
      router.refresh();
    } else {
      setMessage({ type: "error", text: result.error });
    }
  }

  const hasNightsOrMeals = nights.length > 0 || meals.length > 0;

  return (
    <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">
          {existingRegistration ? "Modifier mon inscription" : "S'inscrire"}
        </h2>
        {hasNightsOrMeals && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={selectAll}
              className="text-xs font-medium text-primary-600 hover:text-primary-700"
            >
              Tout cocher
            </button>
            <span className="text-gray-300">|</span>
            <button
              type="button"
              onClick={deselectAll}
              className="text-xs font-medium text-gray-500 hover:text-gray-700"
            >
              Tout décocher
            </button>
          </div>
        )}
      </div>

      {/* Nights */}
      {nights.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            Nuitées ({selectedNights.size}/{nights.length})
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {nights.map((night) => (
              <label
                key={night.id}
                className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                  selectedNights.has(night.id)
                    ? "border-primary-300 bg-primary-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedNights.has(night.id)}
                  onChange={() => toggleNight(night.id)}
                  className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">
                    {night.label}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Meals */}
      {meals.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            Repas ({selectedMeals.size}/{meals.length})
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {meals.map((meal) => (
              <label
                key={meal.id}
                className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                  selectedMeals.has(meal.id)
                    ? "border-primary-300 bg-primary-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedMeals.has(meal.id)}
                  onChange={() => toggleMeal(meal.id)}
                  className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">
                    {MEAL_TYPE_EMOJI[meal.meal_type] ?? ""} {meal.label}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      {!hasNightsOrMeals && (
        <p className="text-sm text-gray-500">
          Aucune nuitée ni repas configuré. Votre inscription confirmera votre présence.
        </p>
      )}

      {message && (
        <div
          className={`rounded-xl px-4 py-3 text-sm ${
            message.type === "success"
              ? "bg-green-50 text-green-800"
              : "bg-red-50 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex flex-wrap gap-3 pt-1">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          {submitting
            ? "Enregistrement…"
            : existingRegistration
              ? "Mettre à jour"
              : "Confirmer mon inscription"}
        </button>
        {existingRegistration && (
          <button
            type="button"
            onClick={handleCancel}
            disabled={submitting}
            className="rounded-xl border border-red-300 px-5 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 transition-colors"
          >
            Annuler mon inscription
          </button>
        )}
      </div>
    </section>
  );
}
