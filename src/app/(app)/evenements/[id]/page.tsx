import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EventRegistrationForm } from "@/components/event-registration-form";
import { EventSummaryTable } from "@/components/event-summary-table";
import { EventAdminPanel } from "@/components/event-admin-panel";
import type { Profile, UserRole, EventNight, EventMeal, EventRegistration } from "@/lib/types";

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("id", user?.id ?? "")
    .single();

  const currentUserId = profileRow?.id ?? "";
  const currentUserRole: UserRole = (profileRow?.role as UserRole) ?? "member";

  const { data: event } = await supabase
    .from("events")
    .select(
      `
      *,
      author:profiles!author_id(id, full_name, avatar_url, role)
    `
    )
    .eq("id", id)
    .single();

  if (!event) notFound();

  const { data: nightsData } = await supabase
    .from("event_nights")
    .select("*")
    .eq("event_id", id)
    .order("date", { ascending: true });

  const { data: mealsData } = await supabase
    .from("event_meals")
    .select("*")
    .eq("event_id", id)
    .order("date", { ascending: true });

  const { data: registrationsData } = await supabase
    .from("event_registrations")
    .select(
      `
      *,
      user:profiles!user_id(id, full_name, avatar_url, email)
    `
    )
    .eq("event_id", id);

  const nights: EventNight[] = nightsData ?? [];
  const meals: EventMeal[] = mealsData ?? [];
  const registrations: EventRegistration[] = (registrationsData ?? []).map((r) => ({
    id: r.id,
    event_id: r.event_id,
    user_id: r.user_id,
    night_ids: r.night_ids ?? [],
    meal_ids: r.meal_ids ?? [],
    created_at: r.created_at,
    user: r.user as Profile | undefined,
  }));

  const myRegistration = registrations.find((r) => r.user_id === currentUserId);
  const isAuthorOrAdmin =
    event.author_id === currentUserId || currentUserRole === "admin";
  const isPast = new Date(event.end_date) < new Date();

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mb-2">
          <a
            href="/evenements"
            className="hover:text-primary-600 transition-colors"
          >
            Événements
          </a>
          <span>/</span>
          <span className="text-gray-700">{event.title}</span>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          {event.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-1.5">
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
            {formatDate(event.start_date)} — {formatDate(event.end_date)}
          </div>
          {event.location && (
            <div className="flex items-center gap-1.5">
              <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              {event.location}
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            {registrations.length} inscrit{registrations.length !== 1 ? "s" : ""}
          </div>
        </div>

        {event.description && (
          <p className="mt-4 text-gray-700 whitespace-pre-wrap">
            {event.description}
          </p>
        )}

        {isPast && (
          <div className="mt-4 rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-medium text-gray-600">
            Cet événement est terminé.
          </div>
        )}
      </div>

      {/* Registration form */}
      {!isPast && (
        <EventRegistrationForm
          eventId={id}
          nights={nights}
          meals={meals}
          existingRegistration={myRegistration ?? null}
        />
      )}

      {/* Summary table (visible to author/admin or if user is registered) */}
      <EventSummaryTable
        nights={nights}
        meals={meals}
        registrations={registrations}
        isAdmin={isAuthorOrAdmin}
      />

      {/* Admin panel */}
      {isAuthorOrAdmin && (
        <EventAdminPanel eventId={id} eventTitle={event.title} />
      )}
    </div>
  );
}
