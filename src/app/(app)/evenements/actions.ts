"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { EventMeal } from "@/lib/types";

type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string };

async function requireRole(
  roles: string[]
): Promise<
  ActionResult<{ userId: string; userRole: string }> & { userId?: string; userRole?: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Non authentifié." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || !roles.includes(profile.role)) {
    return { success: false, error: "Droits insuffisants." };
  }

  return { success: true, userId: user.id, userRole: profile.role };
}

// ────────────────────────────────────────
// CREATE EVENT
// ────────────────────────────────────────
export async function createEvent(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const auth = await requireRole(["admin", "organizer"]);
  if (!auth.success) return auth;

  const title = (formData.get("title") as string)?.trim();
  const description = (formData.get("description") as string)?.trim() || null;
  const location = (formData.get("location") as string)?.trim() || null;
  const startDate = formData.get("start_date") as string;
  const endDate = formData.get("end_date") as string;
  const carpoolingEnabled = formData.get("carpooling_enabled") === "true";
  const nightsJson = formData.get("nights") as string;
  const mealsJson = formData.get("meals") as string;

  if (!title || !startDate || !endDate) {
    return { success: false, error: "Titre, date de début et date de fin requis." };
  }

  const supabase = await createClient();

  const { data: event, error: eventError } = await supabase
    .from("events")
    .insert({
      author_id: auth.userId!,
      title,
      description,
      location,
      start_date: startDate,
      end_date: endDate,
      carpooling_enabled: carpoolingEnabled,
    })
    .select("id")
    .single();

  if (eventError || !event) {
    return { success: false, error: eventError?.message ?? "Erreur lors de la création." };
  }

  // Insert nights
  if (nightsJson) {
    const nights: { label: string; date: string }[] = JSON.parse(nightsJson);
    if (nights.length > 0) {
      const { error } = await supabase.from("event_nights").insert(
        nights.map((n) => ({ event_id: event.id, label: n.label, date: n.date }))
      );
      if (error) return { success: false, error: error.message };
    }
  }

  // Insert meals
  if (mealsJson) {
    const meals: { label: string; date: string; meal_type: EventMeal["meal_type"] }[] =
      JSON.parse(mealsJson);
    if (meals.length > 0) {
      const { error } = await supabase.from("event_meals").insert(
        meals.map((m) => ({
          event_id: event.id,
          label: m.label,
          date: m.date,
          meal_type: m.meal_type,
        }))
      );
      if (error) return { success: false, error: error.message };
    }
  }

  revalidatePath("/evenements");
  revalidatePath("/");
  return { success: true, data: { id: event.id } };
}

// ────────────────────────────────────────
// DELETE EVENT
// ────────────────────────────────────────
export async function deleteEvent(eventId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Non authentifié." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const { data: event } = await supabase
    .from("events")
    .select("author_id")
    .eq("id", eventId)
    .single();

  if (!event) return { success: false, error: "Événement introuvable." };

  const isAuthor = event.author_id === user.id;
  const isAdmin = profile?.role === "admin";
  if (!isAuthor && !isAdmin) {
    return { success: false, error: "Droits insuffisants." };
  }

  const { error } = await supabase.from("events").delete().eq("id", eventId);
  if (error) return { success: false, error: error.message };

  revalidatePath("/evenements");
  revalidatePath("/");
  return { success: true };
}

// ────────────────────────────────────────
// REGISTER / UPDATE REGISTRATION
// ────────────────────────────────────────
export async function registerToEvent(
  eventId: string,
  nightIds: string[],
  mealIds: string[]
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Non authentifié." };

  const { error } = await supabase.from("event_registrations").upsert(
    {
      event_id: eventId,
      user_id: user.id,
      night_ids: nightIds,
      meal_ids: mealIds,
    },
    { onConflict: "event_id,user_id" }
  );

  if (error) return { success: false, error: error.message };

  revalidatePath(`/evenements/${eventId}`);
  revalidatePath("/evenements");
  return { success: true };
}

// ────────────────────────────────────────
// CANCEL REGISTRATION
// ────────────────────────────────────────
export async function cancelRegistration(eventId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Non authentifié." };

  const { error } = await supabase
    .from("event_registrations")
    .delete()
    .eq("event_id", eventId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath(`/evenements/${eventId}`);
  revalidatePath("/evenements");
  return { success: true };
}
