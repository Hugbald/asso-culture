import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Event, Profile, UserRole } from "@/lib/types";
import { EventCalendar } from "@/components/event-calendar";

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function EvenementsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user?.id ?? "")
    .single();

  const userRole: UserRole = (profileRow?.role as UserRole) ?? "member";
  const canCreate = userRole === "admin" || userRole === "organizer";

  const { data: eventsData } = await supabase
    .from("events")
    .select(
      `
      *,
      author:profiles!author_id(id, full_name, avatar_url, role),
      event_nights(*),
      event_meals(*),
      event_registrations(user_id)
    `
    )
    .order("start_date", { ascending: true });

  const events: (Event & { _registrationCount: number })[] = (eventsData ?? []).map((e) => ({
    id: e.id,
    author_id: e.author_id,
    title: e.title,
    description: e.description,
    location: e.location,
    start_date: e.start_date,
    end_date: e.end_date,
    carpooling_enabled: e.carpooling_enabled,
    created_at: e.created_at,
    author: e.author as Profile | undefined,
    nights: e.event_nights ?? [],
    meals: e.event_meals ?? [],
    _registrationCount: (e.event_registrations as { user_id: string }[])?.length ?? 0,
  }));

  const now = new Date();
  const upcoming = events.filter((e) => new Date(e.end_date) >= now);
  const past = events.filter((e) => new Date(e.end_date) < now);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            Événements
          </h1>
          <p className="mt-1 text-gray-600">
            Découvrez et participez aux événements de l&apos;association.
          </p>
        </div>
        {canCreate && (
          <Link
            href="/evenements/nouveau"
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Créer un événement
          </Link>
        )}
      </div>

      {/* Calendar view */}
      <EventCalendar events={upcoming} />

      {/* Upcoming events */}
      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          À venir ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-8 text-center text-gray-500">
            Aucun événement à venir pour le moment.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((event) => (
              <Link
                key={event.id}
                href={`/evenements/${event.id}`}
                className="group rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm hover:shadow-md hover:border-primary-200 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors line-clamp-2">
                    {event.title}
                  </h3>
                  {event.carpooling_enabled && (
                    <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                      Covoit.
                    </span>
                  )}
                </div>

                {event.location && (
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-gray-500">
                    <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                    </svg>
                    <span className="truncate">{event.location}</span>
                  </p>
                )}

                <div className="mt-3 flex items-center gap-1.5 text-sm text-gray-600">
                  <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                  </svg>
                  {formatDate(event.start_date)} — {formatDate(event.end_date)}
                </div>

                <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
                  <span>{event._registrationCount} inscrit{event._registrationCount !== 1 ? "s" : ""}</span>
                  {event.nights && <span>{event.nights.length} nuit{(event.nights.length ?? 0) !== 1 ? "s" : ""}</span>}
                  {event.meals && <span>{event.meals.length} repas</span>}
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                  <span>par {event.author?.full_name || "Organisateur"}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Past events */}
      {past.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Passés ({past.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((event) => (
              <Link
                key={event.id}
                href={`/evenements/${event.id}`}
                className="group rounded-2xl border border-gray-200/60 bg-gray-50/50 p-5 shadow-sm opacity-75 hover:opacity-100 transition-all"
              >
                <h3 className="font-semibold text-gray-700 group-hover:text-primary-700 transition-colors line-clamp-2">
                  {event.title}
                </h3>
                <div className="mt-2 text-sm text-gray-500">
                  {formatDate(event.start_date)} — {formatDate(event.end_date)}
                </div>
                <div className="mt-2 text-xs text-gray-400">
                  {event._registrationCount} inscrit{event._registrationCount !== 1 ? "s" : ""}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
