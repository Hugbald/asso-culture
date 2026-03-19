import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Profile, SurveyQuestion } from "@/lib/types";
import { RoleBadge } from "@/components/role-badge";
import { SurveyResponseForm } from "@/components/survey-response-form";
import { SurveyResults } from "@/components/survey-results";
import { SurveyAdminPanel } from "@/components/survey-admin-panel";
import { getRespondentIds } from "../actions";

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function SurveyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: surveyId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: surveyRow } = await supabase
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
    .eq("id", surveyId)
    .single();

  if (!surveyRow) {
    notFound();
  }

  const { data: questionsData } = await supabase
    .from("survey_questions")
    .select("id, survey_id, type, label, options, order_index")
    .eq("survey_id", surveyId)
    .order("order_index", { ascending: true });

  const questions: SurveyQuestion[] = (questionsData ?? []).map((q) => ({
    id: q.id,
    survey_id: q.survey_id,
    type: q.type as SurveyQuestion["type"],
    label: q.label,
    options: Array.isArray(q.options) ? q.options : [],
    order_index: q.order_index,
  }));

  const questionIds = questions.map((q) => q.id);

  let responses: Array<{ question_id: string; user_id: string; answer: unknown }> =
    [];
  if (questionIds.length > 0) {
    const { data: responsesData } = await supabase
      .from("survey_responses")
      .select("question_id, user_id, answer")
      .in("question_id", questionIds);
    responses = (responsesData ?? []).map((r) => ({
      question_id: r.question_id,
      user_id: r.user_id,
      answer: r.answer,
    }));
  }

  const { data: profilesData } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
    .order("full_name", { ascending: true });

  const profiles: Profile[] = (profilesData ?? []).map((r) => ({
    id: r.id,
    email: r.email,
    full_name: r.full_name,
    avatar_url: r.avatar_url,
    bio: r.bio,
    role: r.role as Profile["role"],
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));

  const { data: currentProfileRow } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
    .eq("id", user.id)
    .single();

  const currentProfile: Profile | null = currentProfileRow
    ? {
        id: currentProfileRow.id,
        email: currentProfileRow.email,
        full_name: currentProfileRow.full_name,
        avatar_url: currentProfileRow.avatar_url,
        bio: currentProfileRow.bio,
        role: currentProfileRow.role as Profile["role"],
        created_at: currentProfileRow.created_at,
        updated_at: currentProfileRow.updated_at,
      }
    : null;

  const respondentIds = await getRespondentIds(surveyId);
  const hasResponded = respondentIds.includes(user.id);

  const existingAnswers: Record<string, string | string[]> = {};
  if (hasResponded) {
    for (const r of responses) {
      if (r.user_id === user.id) {
        const val = r.answer;
        if (Array.isArray(val)) {
          existingAnswers[r.question_id] = val;
        } else if (typeof val === "string") {
          existingAnswers[r.question_id] = val;
        }
      }
    }
  }

  const authorRaw = surveyRow.author;
  const author: Profile | undefined = Array.isArray(authorRaw)
    ? (authorRaw[0] as Profile)
    : (authorRaw as Profile);
  const status = surveyRow.status as "open" | "closed";
  const isAuthorOrAdmin =
    currentProfile?.role === "admin" || surveyRow.author_id === user.id;

  const nonRespondents = profiles.filter((p) => !respondentIds.includes(p.id));

  return (
    <div className="space-y-6">
      <Link
        href="/sondages"
        className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
      >
        ← Retour aux sondages
      </Link>

      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              {surveyRow.title}
            </h1>
            {surveyRow.description && (
              <p className="mt-2 text-gray-600">{surveyRow.description}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              {author && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Par</span>
                  <span className="font-medium text-gray-900">
                    {author.full_name || author.email || "Anonyme"}
                  </span>
                  <RoleBadge role={author.role} />
                </div>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  status === "open"
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {status === "open" ? "Ouvert" : "Clôturé"}
              </span>
              <span className="text-sm text-gray-500">
                Créé le {formatDate(surveyRow.created_at)}
              </span>
            </div>
          </div>
        </div>

        {status === "open" && !hasResponded && (
          <div className="mt-8">
            <SurveyResponseForm
              surveyId={surveyId}
              questions={questions}
            />
          </div>
        )}

        {status === "open" && hasResponded && (
          <div className="mt-8 rounded-xl border border-green-200 bg-green-50/50 p-4">
            <p className="font-medium text-green-800">
              Vous avez déjà répondu à ce sondage.
            </p>
            <p className="mt-1 text-sm text-green-700">
              Vous pouvez modifier vos réponses ci-dessous.
            </p>
            <div className="mt-4">
              <SurveyResponseForm
                surveyId={surveyId}
                questions={questions}
                existingAnswers={existingAnswers}
              />
            </div>
          </div>
        )}

        <div className="mt-8">
          <SurveyResults
            questions={questions}
            responses={responses}
            profiles={profiles}
            totalMembers={profiles.length}
          />
        </div>

        {isAuthorOrAdmin && (
          <div className="mt-8">
            <SurveyAdminPanel
              surveyId={surveyId}
              surveyStatus={status}
              isAuthorOrAdmin={isAuthorOrAdmin}
              nonRespondents={nonRespondents}
            />
          </div>
        )}
      </div>
    </div>
  );
}
