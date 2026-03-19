"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { createSurvey, type CreateSurveyInput } from "../actions";
import type { Profile, UserRole } from "@/lib/types";

type QuestionType = "date_poll" | "multiple_choice" | "yes_no" | "free_text";

interface QuestionDraft {
  id: string;
  type: QuestionType;
  label: string;
  options: string[];
}

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "date_poll", label: "Choix de dates" },
  { value: "multiple_choice", label: "Choix multiples" },
  { value: "yes_no", label: "Oui/Non" },
  { value: "free_text", label: "Texte libre" },
];

function generateId() {
  return Math.random().toString(36).slice(2);
}

export default function NouveauSondagePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<QuestionDraft[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
        .eq("id", user.id)
        .single();

      if (profileRow) {
        setProfile({
          id: profileRow.id,
          email: profileRow.email,
          full_name: profileRow.full_name,
          avatar_url: profileRow.avatar_url,
          bio: profileRow.bio,
          role: profileRow.role as UserRole,
          created_at: profileRow.created_at,
          updated_at: profileRow.updated_at,
        });
      }
      setLoading(false);
    }
    load();
  }, []);

  const canCreate = profile?.role === "admin" || profile?.role === "organizer";

  function addQuestion() {
    setQuestions((prev) => [
      ...prev,
      { id: generateId(), type: "free_text", label: "", options: [] },
    ]);
  }

  function updateQuestion(
    id: string,
    updates: Partial<Pick<QuestionDraft, "type" | "label" | "options">>
  ) {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const next = { ...q, ...updates };
        if (updates.type && !["date_poll", "multiple_choice"].includes(updates.type)) {
          next.options = [];
        }
        if (
          updates.type === "date_poll" &&
          q.type !== "date_poll" &&
          q.options.length === 0
        ) {
          next.options = [""];
        }
        if (
          updates.type === "multiple_choice" &&
          q.type !== "multiple_choice" &&
          q.options.length === 0
        ) {
          next.options = [""];
        }
        return next;
      })
    );
  }

  function removeQuestion(id: string) {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  function moveQuestion(id: string, direction: "up" | "down") {
    setQuestions((prev) => {
      const idx = prev.findIndex((q) => q.id === id);
      if (idx < 0) return prev;
      const newIdx = direction === "up" ? idx - 1 : idx + 1;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const arr = [...prev];
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr;
    });
  }

  function addOption(questionId: string) {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId ? { ...q, options: [...q.options, ""] } : q
      )
    );
  }

  function updateOption(questionId: string, optionIdx: number, value: string) {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const opts = [...q.options];
        opts[optionIdx] = value;
        return { ...q, options: opts };
      })
    );
  }

  function removeOption(questionId: string, optionIdx: number) {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const opts = q.options.filter((_, i) => i !== optionIdx);
        return { ...q, options: opts };
      })
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const input: CreateSurveyInput = {
      title: title.trim(),
      description: description.trim() || undefined,
      questions: questions
        .filter((q) => q.label.trim())
        .map((q) => ({
          type: q.type,
          label: q.label.trim(),
          options:
            q.type === "date_poll" || q.type === "multiple_choice"
              ? q.options.filter((o) => o.trim())
              : [],
        })),
    };

    const result = await createSurvey(input);
    setSubmitting(false);

    if (result.success) {
      router.push("/sondages");
      return;
    }
    setError(result.error);
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            Créer un sondage
          </h1>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
          <p className="font-medium">Accès refusé</p>
          <p className="mt-2 text-sm">
            Seuls les administrateurs et organisateurs peuvent créer des sondages.
          </p>
          <Link
            href="/sondages"
            className="mt-4 inline-block text-sm font-medium text-red-800 underline hover:no-underline"
          >
            Retour aux sondages
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Créer un sondage
        </h1>
        <p className="mt-1 text-gray-600">
          Ajoutez un titre, une description et les questions de votre sondage.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="space-y-6">
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-gray-700"
              >
                Titre <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="Ex. : Weekend du 15 juin"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-gray-700"
              >
                Description (optionnel)
              </label>
              <textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="Précisez le contexte du sondage..."
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Questions</h2>
            <button
              type="button"
              onClick={addQuestion}
              className="rounded-xl border border-primary-300 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-700 hover:bg-primary-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            >
              Ajouter une question
            </button>
          </div>

          {questions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-8 text-center text-gray-500">
              Aucune question. Cliquez sur &quot;Ajouter une question&quot; pour
              commencer.
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-4">
                    <div className="flex-1 space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <select
                          value={q.type}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              type: e.target.value as QuestionType,
                            })
                          }
                          className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        >
                          {QUESTION_TYPES.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`label-${q.id}`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Intitulé de la question
                        </label>
                        <input
                          id={`label-${q.id}`}
                          type="text"
                          value={q.label}
                          onChange={(e) =>
                            updateQuestion(q.id, { label: e.target.value })
                          }
                          className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                          placeholder="Ex. : Quelles dates vous conviennent ?"
                        />
                      </div>

                      {(q.type === "date_poll" || q.type === "multiple_choice") && (
                        <div>
                          <div className="flex items-center justify-between">
                            <label className="block text-sm font-medium text-gray-700">
                              Options
                            </label>
                            <button
                              type="button"
                              onClick={() => addOption(q.id)}
                              className="text-sm font-medium text-primary-600 hover:text-primary-700"
                            >
                              + Ajouter
                            </button>
                          </div>
                          <div className="mt-2 space-y-2">
                            {q.options.map((opt, oi) => (
                              <div
                                key={oi}
                                className="flex gap-2"
                              >
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) =>
                                    updateOption(q.id, oi, e.target.value)
                                  }
                                  className="block flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                                  placeholder={
                                    q.type === "date_poll"
                                      ? "Ex. : Samedi 15 juin"
                                      : "Ex. : Option A"
                                  }
                                />
                                <button
                                  type="button"
                                  onClick={() => removeOption(q.id, oi)}
                                  className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                                  aria-label="Supprimer l'option"
                                >
                                  <svg
                                    className="h-5 w-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                    />
                                  </svg>
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 gap-1 sm:flex-col">
                      <button
                        type="button"
                        onClick={() => moveQuestion(q.id, "up")}
                        disabled={idx === 0}
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40 disabled:hover:bg-transparent"
                        aria-label="Monter"
                      >
                        <svg
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 15l7-7 7 7"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveQuestion(q.id, "down")}
                        disabled={idx === questions.length - 1}
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40 disabled:hover:bg-transparent"
                        aria-label="Descendre"
                      >
                        <svg
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeQuestion(q.id)}
                        className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Supprimer la question"
                      >
                        <svg
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={submitting || questions.every((q) => !q.label.trim())}
            className="rounded-xl bg-primary-600 px-6 py-3 font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50"
          >
            {submitting ? "Création en cours…" : "Créer le sondage"}
          </button>
          <Link
            href="/sondages"
            className="rounded-xl border border-gray-300 px-6 py-3 text-center font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          >
            Annuler
          </Link>
        </div>
      </form>
    </div>
  );
}
