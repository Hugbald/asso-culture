"use client";

import { useState } from "react";
import type { EventNight, EventMeal, EventRegistration } from "@/lib/types";

interface Props {
  nights: EventNight[];
  meals: EventMeal[];
  registrations: EventRegistration[];
  isAdmin: boolean;
}

export function EventSummaryTable({
  nights,
  meals,
  registrations,
  isAdmin,
}: Props) {
  const [expandedSlot, setExpandedSlot] = useState<string | null>(null);

  if (registrations.length === 0) {
    return (
      <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">
          Récapitulatif
        </h2>
        <p className="mt-3 text-sm text-gray-500">
          Aucune inscription pour le moment.
        </p>
      </section>
    );
  }

  function getCountForSlot(
    type: "night" | "meal",
    slotId: string
  ): { count: number; names: string[] } {
    const matching = registrations.filter((r) =>
      type === "night"
        ? r.night_ids.includes(slotId)
        : r.meal_ids.includes(slotId)
    );
    return {
      count: matching.length,
      names: matching.map(
        (r) => r.user?.full_name || r.user?.email || "Membre"
      ),
    };
  }

  function toggleSlot(slotId: string) {
    setExpandedSlot((prev) => (prev === slotId ? null : slotId));
  }

  return (
    <section className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          Récapitulatif
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {registrations.length} inscrit{registrations.length !== 1 ? "s" : ""} au total
        </p>
      </div>

      {/* Nights summary */}
      {nights.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
            Nuitées
          </h3>
          <div className="space-y-2">
            {nights.map((night) => {
              const { count, names } = getCountForSlot("night", night.id);
              const isExpanded = expandedSlot === `night-${night.id}`;
              const pct =
                registrations.length > 0
                  ? Math.round((count / registrations.length) * 100)
                  : 0;

              return (
                <div key={night.id}>
                  <button
                    type="button"
                    onClick={() => toggleSlot(`night-${night.id}`)}
                    className="w-full text-left rounded-xl border border-gray-100 bg-gray-50/50 p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900">
                        {night.label}
                      </span>
                      <span className="text-sm font-semibold text-primary-700">
                        {count} <span className="text-gray-400 font-normal">/ {registrations.length}</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                  {isExpanded && isAdmin && names.length > 0 && (
                    <div className="mt-1 ml-3 flex flex-wrap gap-1.5 py-2">
                      {names.map((name, i) => (
                        <span
                          key={i}
                          className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Meals summary */}
      {meals.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
            Repas
          </h3>
          <div className="space-y-2">
            {meals.map((meal) => {
              const { count, names } = getCountForSlot("meal", meal.id);
              const isExpanded = expandedSlot === `meal-${meal.id}`;
              const pct =
                registrations.length > 0
                  ? Math.round((count / registrations.length) * 100)
                  : 0;

              return (
                <div key={meal.id}>
                  <button
                    type="button"
                    onClick={() => toggleSlot(`meal-${meal.id}`)}
                    className="w-full text-left rounded-xl border border-gray-100 bg-gray-50/50 p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900">
                        {meal.label}
                      </span>
                      <span className="text-sm font-semibold text-primary-700">
                        {count} <span className="text-gray-400 font-normal">/ {registrations.length}</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                  {isExpanded && isAdmin && names.length > 0 && (
                    <div className="mt-1 ml-3 flex flex-wrap gap-1.5 py-2">
                      {names.map((name, i) => (
                        <span
                          key={i}
                          className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full registration list for admins */}
      {isAdmin && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
            Liste des inscrits
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">
                    Membre
                  </th>
                  {nights.map((n) => (
                    <th
                      key={n.id}
                      className="text-center py-2 px-2 font-medium text-gray-700 whitespace-nowrap"
                    >
                      {n.label.replace(/^Nuit du\s*/i, "")}
                    </th>
                  ))}
                  {meals.map((m) => (
                    <th
                      key={m.id}
                      className="text-center py-2 px-2 font-medium text-gray-700 whitespace-nowrap"
                    >
                      {m.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {registrations.map((reg) => (
                  <tr key={reg.id} className="border-b border-gray-100">
                    <td className="py-2 pr-4 font-medium text-gray-900 whitespace-nowrap">
                      {reg.user?.full_name || reg.user?.email || "Membre"}
                    </td>
                    {nights.map((n) => (
                      <td key={n.id} className="text-center py-2 px-2">
                        {reg.night_ids.includes(n.id) ? (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-green-100 text-green-600">
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                    ))}
                    {meals.map((m) => (
                      <td key={m.id} className="text-center py-2 px-2">
                        {reg.meal_ids.includes(m.id) ? (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-green-100 text-green-600">
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
