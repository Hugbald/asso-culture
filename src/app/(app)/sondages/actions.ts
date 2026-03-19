"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type CreateSurveyInput = {
  title: string;
  description?: string;
  questions: Array<{
    type: string;
    label: string;
    options: string[];
  }>;
};

export type CreateSurveyResult =
  | { success: true; surveyId: string }
  | { success: false; error: string };

export async function createSurvey(
  input: CreateSurveyInput
): Promise<CreateSurveyResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vous devez être connecté." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || !["admin", "organizer"].includes(profile.role ?? "")) {
    return {
      success: false,
      error: "Seuls les administrateurs et organisateurs peuvent créer des sondages.",
    };
  }

  const title = input.title?.trim();
  if (!title) {
    return { success: false, error: "Le titre est requis." };
  }

  if (!input.questions?.length) {
    return { success: false, error: "Au moins une question est requise." };
  }

  const { data: survey, error: surveyError } = await supabase
    .from("surveys")
    .insert({
      author_id: user.id,
      title,
      description: input.description?.trim() || null,
      status: "open",
    })
    .select("id")
    .single();

  if (surveyError || !survey) {
    return {
      success: false,
      error: surveyError?.message ?? "Erreur lors de la création du sondage.",
    };
  }

  const questionsToInsert = input.questions
    .filter((q) => q.label?.trim())
    .map((q, i) => ({
      survey_id: survey.id,
      type: q.type,
      label: q.label.trim(),
      options: Array.isArray(q.options) ? q.options.filter(Boolean) : [],
      order_index: i,
    }));

  if (questionsToInsert.length === 0) {
    await supabase.from("surveys").delete().eq("id", survey.id);
    return { success: false, error: "Au moins une question valide est requise." };
  }

  const { error: questionsError } = await supabase
    .from("survey_questions")
    .insert(questionsToInsert);

  if (questionsError) {
    await supabase.from("surveys").delete().eq("id", survey.id);
    return {
      success: false,
      error: questionsError.message ?? "Erreur lors de l'ajout des questions.",
    };
  }

  revalidatePath("/sondages");
  return { success: true, surveyId: survey.id };
}

export type CloseSurveyResult =
  | { success: true }
  | { success: false; error: string };

export async function closeSurvey(surveyId: string): Promise<CloseSurveyResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vous devez être connecté." };
  }

  const { data: survey } = await supabase
    .from("surveys")
    .select("author_id")
    .eq("id", surveyId)
    .single();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const canClose =
    survey &&
    (profile?.role === "admin" || survey.author_id === user.id);

  if (!canClose) {
    return { success: false, error: "Sondage introuvable ou non autorisé." };
  }

  const { error } = await supabase
    .from("surveys")
    .update({ status: "closed" })
    .eq("id", surveyId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/sondages");
  revalidatePath(`/sondages/${surveyId}`);
  return { success: true };
}

export type DeleteSurveyResult =
  | { success: true }
  | { success: false; error: string };

export async function deleteSurvey(surveyId: string): Promise<DeleteSurveyResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vous devez être connecté." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const { data: survey } = await supabase
    .from("surveys")
    .select("author_id")
    .eq("id", surveyId)
    .single();

  if (!survey) {
    return { success: false, error: "Sondage introuvable." };
  }

  const canDelete =
    profile?.role === "admin" || survey.author_id === user.id;

  if (!canDelete) {
    return { success: false, error: "Non autorisé à supprimer ce sondage." };
  }

  const { error } = await supabase.from("surveys").delete().eq("id", surveyId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/sondages");
  return { success: true };
}

export type SubmitResponsesInput = {
  surveyId: string;
  responses: Array<{ questionId: string; answer: string | string[] }>;
};

export type SubmitResponsesResult =
  | { success: true }
  | { success: false; error: string };

export async function submitResponses(
  input: SubmitResponsesInput
): Promise<SubmitResponsesResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vous devez être connecté." };
  }

  if (!input.responses?.length) {
    return { success: false, error: "Aucune réponse fournie." };
  }

  const rows = input.responses.map((r) => ({
    question_id: r.questionId,
    user_id: user.id,
    answer: Array.isArray(r.answer) ? r.answer : r.answer,
  }));

  const { error } = await supabase.from("survey_responses").upsert(rows, {
    onConflict: "question_id,user_id",
    ignoreDuplicates: false,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/sondages/${input.surveyId}`);
  return { success: true };
}

export async function getRespondentIds(surveyId: string): Promise<string[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data: questions } = await supabase
    .from("survey_questions")
    .select("id")
    .eq("survey_id", surveyId);

  if (!questions?.length) return [];

  const questionIds = questions.map((q) => q.id);

  const { data: responses } = await supabase
    .from("survey_responses")
    .select("user_id")
    .in("question_id", questionIds);

  const userIds = [...new Set((responses ?? []).map((r) => r.user_id))];
  return userIds;
}
