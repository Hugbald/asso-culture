"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Profile } from "@/lib/types";
import { closeSurvey, deleteSurvey } from "@/app/(app)/sondages/actions";

interface SurveyAdminPanelProps {
  surveyId: string;
  surveyStatus: string;
  isAuthorOrAdmin: boolean;
  nonRespondents: Profile[];
}

function getDisplayName(profile: Profile): string {
  return profile.full_name?.trim() || profile.email || "Inconnu";
}

export function SurveyAdminPanel({
  surveyId,
  surveyStatus,
  isAuthorOrAdmin,
  nonRespondents,
}: SurveyAdminPanelProps) {
  const router = useRouter();
  const [isClosing, setIsClosing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = async () => {
    if (!confirm("Êtes-vous sûr de vouloir clôturer ce sondage ?")) return;
    setIsClosing(true);
    setError(null);
    const result = await closeSurvey(surveyId);
    setIsClosing(false);
    if (result.success) {
      router.refresh();
    } else {
      setError(result.error);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(
        "Êtes-vous sûr de vouloir supprimer ce sondage ? Cette action est irréversible."
      )
    )
      return;
    setIsDeleting(true);
    setError(null);
    const result = await deleteSurvey(surveyId);
    setIsDeleting(false);
    if (result.success) {
      router.push("/sondages");
    } else {
      setError(result.error);
    }
  };

  if (!isAuthorOrAdmin) return null;

  return (
    <div className="rounded-2xl border border-amber-200/80 bg-amber-50/30 p-5 shadow-sm">
      <h3 className="font-semibold text-gray-900">Administration</h3>

      {error && (
        <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        {surveyStatus === "open" && (
          <button
            type="button"
            onClick={handleClose}
            disabled={isClosing}
            className="rounded-xl border border-amber-300 bg-amber-100 px-4 py-2.5 text-sm font-medium text-amber-900 hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 disabled:opacity-60"
          >
            {isClosing ? "Clôture en cours..." : "Clôturer le sondage"}
          </button>
        )}
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-60"
        >
          {isDeleting ? "Suppression..." : "Supprimer le sondage"}
        </button>
      </div>

      {nonRespondents.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-medium text-gray-700">
            Rappel — Membres n&apos;ayant pas encore répondu ({nonRespondents.length})
          </h4>
          <p className="mt-1 text-xs text-gray-500">
            Vous pouvez les contacter manuellement pour leur rappeler de
            participer.
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {nonRespondents.map((p) => (
              <li
                key={p.id}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
              >
                {getDisplayName(p)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
