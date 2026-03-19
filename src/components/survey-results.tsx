"use client";

import { useState } from "react";
import type { Profile, SurveyQuestion } from "@/lib/types";

interface SurveyResultsProps {
  questions: SurveyQuestion[];
  responses: Array<{ question_id: string; user_id: string; answer: unknown }>;
  profiles: Profile[];
  totalMembers: number;
}

function getDisplayName(profile: Profile | undefined): string {
  if (!profile) return "Inconnu";
  return profile.full_name?.trim() || profile.email || "Inconnu";
}

function getAnswerArray(answer: unknown): string[] {
  if (Array.isArray(answer)) return answer;
  if (typeof answer === "string") return answer ? [answer] : [];
  return [];
}

function getAnswerString(answer: unknown): string {
  if (typeof answer === "string") return answer;
  if (Array.isArray(answer)) return answer.join(", ");
  return String(answer ?? "");
}

export function SurveyResults({
  questions,
  responses,
  profiles,
  totalMembers,
}: SurveyResultsProps) {
  const [expandedOptions, setExpandedOptions] = useState<Set<string>>(
    new Set()
  );

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const respondentCount = new Set(
    responses.map((r) => r.user_id)
  ).size;

  const toggleExpand = (key: string) => {
    setExpandedOptions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">Résultats</h2>

      <div className="rounded-xl border border-gray-200/80 bg-gray-50/50 p-4">
        <p className="text-sm font-medium text-gray-700">
          {respondentCount}/{totalMembers} membres ont répondu
        </p>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-primary-600 transition-all duration-300"
            style={{
              width: totalMembers > 0 ? `${(respondentCount / totalMembers) * 100}%` : "0%",
            }}
          />
        </div>
      </div>

      {questions.map((q) => {
        const questionResponses = responses.filter(
          (r) => r.question_id === q.id
        );

        if (q.type === "free_text") {
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm"
            >
              <h3 className="font-medium text-gray-900">{q.label}</h3>
              <div className="mt-4 space-y-3">
                {questionResponses.length === 0 ? (
                  <p className="text-sm text-gray-500">Aucune réponse.</p>
                ) : (
                  questionResponses.map((r) => {
                    const profile = profileMap.get(r.user_id);
                    return (
                      <div
                        key={`${r.user_id}-${r.question_id}`}
                        className="rounded-lg border border-gray-100 bg-gray-50/50 p-3"
                      >
                        <p className="text-xs font-medium text-gray-500">
                          {getDisplayName(profile)}
                        </p>
                        <p className="mt-1 text-gray-900">
                          {getAnswerString(r.answer)}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        }

        if (q.type === "yes_no") {
          const ouiResponses = questionResponses.filter(
            (r) => getAnswerString(r.answer).toLowerCase() === "oui"
          );
          const nonResponses = questionResponses.filter(
            (r) => getAnswerString(r.answer).toLowerCase() === "non"
          );
          const total = questionResponses.length;
          const ouiPct = total > 0 ? (ouiResponses.length / total) * 100 : 0;
          const nonPct = total > 0 ? (nonResponses.length / total) * 100 : 0;

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm"
            >
              <h3 className="font-medium text-gray-900">{q.label}</h3>
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-green-700">Oui</span>
                    <span>
                      {ouiResponses.length} ({ouiPct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="mt-1 h-6 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-green-500"
                      style={{ width: `${ouiPct}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleExpand(`${q.id}-oui`)}
                    className="mt-1 text-xs text-gray-500 hover:text-gray-700"
                  >
                    {expandedOptions.has(`${q.id}-oui`)
                      ? "Masquer les noms"
                      : `Voir les ${ouiResponses.length} réponse(s)`}
                  </button>
                  {expandedOptions.has(`${q.id}-oui`) && (
                    <p className="mt-1 text-sm text-gray-600">
                      {ouiResponses
                        .map((r) => getDisplayName(profileMap.get(r.user_id)))
                        .join(", ")}
                    </p>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-red-700">Non</span>
                    <span>
                      {nonResponses.length} ({nonPct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="mt-1 h-6 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-red-500"
                      style={{ width: `${nonPct}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleExpand(`${q.id}-non`)}
                    className="mt-1 text-xs text-gray-500 hover:text-gray-700"
                  >
                    {expandedOptions.has(`${q.id}-non`)
                      ? "Masquer les noms"
                      : `Voir les ${nonResponses.length} réponse(s)`}
                  </button>
                  {expandedOptions.has(`${q.id}-non`) && (
                    <p className="mt-1 text-sm text-gray-600">
                      {nonResponses
                        .map((r) => getDisplayName(profileMap.get(r.user_id)))
                        .join(", ")}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        }

        if (q.type === "date_poll" || q.type === "multiple_choice") {
          const optionCounts: Record<string, { count: number; userIds: string[] }> = {};
          for (const opt of q.options) {
            optionCounts[opt] = { count: 0, userIds: [] };
          }
          for (const r of questionResponses) {
            const arr = getAnswerArray(r.answer);
            for (const opt of arr) {
              if (optionCounts[opt]) {
                optionCounts[opt].count++;
                optionCounts[opt].userIds.push(r.user_id);
              }
            }
          }
          const total = questionResponses.length;
          const maxCount = Math.max(
            ...Object.values(optionCounts).map((o) => o.count),
            1
          );

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm"
            >
              <h3 className="font-medium text-gray-900">{q.label}</h3>
              <div className="mt-4 space-y-4">
                {q.options.map((opt) => {
                  const { count, userIds } = optionCounts[opt] ?? {
                    count: 0,
                    userIds: [],
                  };
                  const pct = total > 0 ? (count / total) * 100 : 0;
                  const barWidth = maxCount > 0 ? (count / maxCount) * 100 : 0;
                  const expandKey = `${q.id}-${opt}`;
                  const isExpanded = expandedOptions.has(expandKey);

                  return (
                    <div key={opt}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-gray-900">{opt}</span>
                        <span className="text-gray-600">
                          {count} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="mt-1 h-6 w-full overflow-hidden rounded-full bg-gray-200">
                        <div
                          className="h-full rounded-full bg-primary-500 transition-all"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                      {userIds.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleExpand(expandKey)}
                            className="mt-1 text-xs text-gray-500 hover:text-gray-700"
                          >
                            {isExpanded
                              ? "Masquer les noms"
                              : `Voir les ${count} réponse(s)`}
                          </button>
                          {isExpanded && (
                            <p className="mt-1 text-sm text-gray-600">
                              {userIds
                                .map((uid) =>
                                  getDisplayName(profileMap.get(uid))
                                )
                                .join(", ")}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
