"use client";

import { useState } from "react";
import type { SurveyQuestion } from "@/lib/types";
import { submitResponses } from "@/app/(app)/sondages/actions";

interface SurveyResponseFormProps {
  surveyId: string;
  questions: SurveyQuestion[];
  existingAnswers?: Record<string, string | string[]>;
}

export function SurveyResponseForm({
  surveyId,
  questions,
  existingAnswers = {},
}: SurveyResponseFormProps) {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(
    () => {
      const initial: Record<string, string | string[]> = {};
      for (const q of questions) {
        const existing = existingAnswers[q.id];
        if (existing !== undefined) {
          initial[q.id] = existing;
        } else if (q.type === "date_poll" || q.type === "multiple_choice") {
          initial[q.id] = [];
        } else {
          initial[q.id] = "";
        }
      }
      return initial;
    }
  );
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    questionId: string,
    value: string | string[],
    type: SurveyQuestion["type"]
  ) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setStatus({ type: "idle" });
  };

  const handleCheckboxChange = (
    questionId: string,
    option: string,
    checked: boolean,
    multiSelect: boolean
  ) => {
    setAnswers((prev) => {
      const current = prev[questionId];
      const arr = Array.isArray(current) ? [...current] : [];
      if (checked) {
        arr.push(option);
      } else {
        const idx = arr.indexOf(option);
        if (idx >= 0) arr.splice(idx, 1);
      }
      return { ...prev, [questionId]: arr };
    });
    setStatus({ type: "idle" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus({ type: "loading" });

    const responses = questions.map((q) => ({
      questionId: q.id,
      answer: answers[q.id] ?? (q.type === "date_poll" || q.type === "multiple_choice" ? [] : ""),
    }));

    const result = await submitResponses({ surveyId, responses });

    setIsSubmitting(false);
    if (result.success) {
      setStatus({ type: "success", message: "Vos réponses ont été enregistrées." });
    } else {
      setStatus({ type: "error", message: result.error });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">
        {existingAnswers && Object.keys(existingAnswers).length > 0
          ? "Modifier vos réponses"
          : "Répondre au sondage"}
      </h2>

      {questions.map((q) => (
        <fieldset
          key={q.id}
          className="rounded-xl border border-gray-200/80 bg-gray-50/50 p-4 sm:p-5"
        >
          <legend className="text-base font-medium text-gray-900">
            {q.label}
          </legend>

          {q.type === "date_poll" && (
            <div className="mt-3 flex flex-col gap-3">
              {q.options.map((opt) => {
                const current = answers[q.id];
                const arr = Array.isArray(current) ? current : [];
                const checked = arr.includes(opt);
                return (
                  <label
                    key={opt}
                    className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 transition-colors hover:bg-gray-50 has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50/50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        handleCheckboxChange(q.id, opt, e.target.checked, true)
                      }
                      className="h-5 w-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-gray-900">{opt}</span>
                  </label>
                );
              })}
            </div>
          )}

          {q.type === "multiple_choice" && (
            <div className="mt-3 flex flex-col gap-3">
              {q.options.map((opt) => {
                const current = answers[q.id];
                const arr = Array.isArray(current) ? current : [];
                const checked = arr.includes(opt);
                return (
                  <label
                    key={opt}
                    className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 transition-colors hover:bg-gray-50 has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50/50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        handleCheckboxChange(q.id, opt, e.target.checked, true)
                      }
                      className="h-5 w-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-gray-900">{opt}</span>
                  </label>
                );
              })}
            </div>
          )}

          {q.type === "yes_no" && (
            <div className="mt-3 flex gap-4">
              {["Oui", "Non"].map((opt) => (
                <label
                  key={opt}
                  className="flex min-h-[44px] min-w-[120px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 transition-colors hover:bg-gray-50 has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50/50"
                >
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    value={opt}
                    checked={(answers[q.id] as string) === opt}
                    onChange={() => handleChange(q.id, opt, "yes_no")}
                    className="h-4 w-4 border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-gray-900">{opt}</span>
                </label>
              ))}
            </div>
          )}

          {q.type === "free_text" && (
            <textarea
              value={(answers[q.id] as string) ?? ""}
              onChange={(e) => handleChange(q.id, e.target.value, "free_text")}
              rows={4}
              className="mt-3 w-full rounded-lg border border-gray-200 px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:ring-primary-500"
              placeholder="Votre réponse..."
            />
          )}
        </fieldset>
      ))}

      {status.type === "success" && (
        <div className="rounded-lg bg-green-50 p-4 text-green-800">
          {status.message}
        </div>
      )}
      {status.type === "error" && (
        <div className="rounded-lg bg-red-50 p-4 text-red-800">
          {status.message}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-primary-600 px-4 py-3 text-base font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-60 sm:w-auto sm:min-w-[200px]"
      >
        {isSubmitting ? "Enregistrement..." : "Enregistrer mes réponses"}
      </button>
    </form>
  );
}
