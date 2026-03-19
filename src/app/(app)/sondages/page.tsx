import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import type { Profile, Survey } from "@/lib/types";

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 1) return "À l'instant";
      if (diffMins === 1) return "Il y a 1 minute";
      return `Il y a ${diffMins} minutes`;
    }
    if (diffHours === 1) return "Il y a 1 heure";
    return `Il y a ${diffHours} heures`;
  }
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return `Il y a ${diffDays} jours`;
  if (diffDays < 30) return `Il y a ${Math.floor(diffDays / 7)} semaines`;
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function excerpt(text: string | null, maxLength: number): string {
  if (!text?.trim()) return "";
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return trimmed.slice(0, maxLength).trim() + "…";
}

export default async function SondagesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
    .eq("id", user?.id ?? "")
    .single();

  const profile: Profile | null = profileRow
    ? {
        id: profileRow.id,
        email: profileRow.email,
        full_name: profileRow.full_name,
        avatar_url: profileRow.avatar_url,
        bio: profileRow.bio,
        role: profileRow.role as Profile["role"],
        created_at: profileRow.created_at,
        updated_at: profileRow.updated_at,
      }
    : null;

  const canCreate =
    profile?.role === "admin" || profile?.role === "organizer";

  const { data: surveysData } = await supabase
    .from("surveys")
    .select(
      `
      id,
      author_id,
      title,
      description,
      status,
      created_at,
      author:profiles!author_id(id, email, full_name, avatar_url, bio, role, created_at, updated_at)
    `
    )
    .order("created_at", { ascending: false });

  const surveys: Survey[] = (surveysData ?? []).map((s) => {
    const authorRaw = s.author;
    const author: Profile | undefined = Array.isArray(authorRaw)
      ? (authorRaw[0] as Profile)
      : (authorRaw as Profile);
    return {
      id: s.id,
      author_id: s.author_id,
      title: s.title,
      description: s.description,
      status: s.status as "open" | "closed",
      created_at: s.created_at,
      author,
    };
  });

  const surveyIds = surveys.map((s) => s.id);

  let responseCountMap: Record<string, number> = {};
  if (surveyIds.length > 0) {
    const { data: questions } = await supabase
      .from("survey_questions")
      .select("id, survey_id")
      .in("survey_id", surveyIds);

    if (questions?.length) {
      const questionIds = questions.map((q) => q.id);
      const { data: responses } = await supabase
        .from("survey_responses")
        .select("question_id, user_id")
        .in("question_id", questionIds);

      const surveyRespondents: Record<string, Set<string>> = {};
      for (const q of questions) {
        if (!surveyRespondents[q.survey_id]) {
          surveyRespondents[q.survey_id] = new Set();
        }
        const respForQ = (responses ?? []).filter((r) => r.question_id === q.id);
        respForQ.forEach((r) => surveyRespondents[q.survey_id].add(r.user_id));
      }
      responseCountMap = Object.fromEntries(
        Object.entries(surveyRespondents).map(([id, set]) => [id, set.size])
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            Sondages
          </h1>
          <p className="mt-1 text-gray-600">
            Consultez et participez aux sondages de l&apos;association.
          </p>
        </div>
        {canCreate && (
          <Link
            href="/sondages/nouveau"
            className="inline-flex items-center justify-center rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          >
            Créer un sondage
          </Link>
        )}
      </div>

      {surveys.length === 0 ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-12 text-center shadow-sm">
          <p className="text-gray-500">Aucun sondage pour le moment.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {surveys.map((survey) => (
            <Link
              key={survey.id}
              href={`/sondages/${survey.id}`}
              className="block rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-gray-900 line-clamp-2">
                    {survey.title}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      survey.status === "open"
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {survey.status === "open" ? "Ouvert" : "Clôturé"}
                  </span>
                </div>
                {survey.description && (
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {excerpt(survey.description, 100)}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                  <span>
                    {survey.author?.full_name || survey.author?.email || "Anonyme"}
                  </span>
                  <span>·</span>
                  <span>{formatRelativeDate(survey.created_at)}</span>
                  <span>·</span>
                  <span>
                    {responseCountMap[survey.id] ?? 0} réponse
                    {(responseCountMap[survey.id] ?? 0) !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
