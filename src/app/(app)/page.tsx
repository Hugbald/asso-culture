import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CreatePostForm } from "@/components/create-post-form";
import { PostCard } from "@/components/post-card";
import type { Post, Profile, Event } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
    .eq("id", user?.id ?? "")
    .single();

  const profile: Profile | null = profileRow ?? null;
  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Membre";

  const { data: postsData } = await supabase
    .from("posts")
    .select(
      `
      *,
      author:profiles!author_id(id, email, full_name, avatar_url, bio, role, created_at, updated_at),
      comments(*, author:profiles!author_id(id, email, full_name, avatar_url, bio, role, created_at, updated_at)),
      reactions(*)
    `
    )
    .order("created_at", { ascending: false });

  const posts: Post[] = (postsData ?? []).map((p) => ({
    id: p.id,
    author_id: p.author_id,
    type: p.type,
    title: p.title,
    content: p.content,
    image_url: p.image_url,
    created_at: p.created_at,
    updated_at: p.updated_at,
    author: p.author as Profile | undefined,
    comments: p.comments ?? [],
    reactions: p.reactions ?? [],
  }));

  const { data: eventsData } = await supabase
    .from("events")
    .select("id, title, location, start_date, end_date, event_registrations(user_id)")
    .gte("end_date", new Date().toISOString())
    .order("start_date", { ascending: true })
    .limit(5);

  const upcomingEvents = (eventsData ?? []).map((e) => ({
    id: e.id as string,
    title: e.title as string,
    location: e.location as string | null,
    start_date: e.start_date as string,
    end_date: e.end_date as string,
    registrationCount: (e.event_registrations as { user_id: string }[])?.length ?? 0,
  }));

  return (
    <div className="space-y-8">
      {/* Welcome section */}
      <section>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Bienvenue, {displayName} 👋
        </h1>
        <p className="mt-2 text-gray-600">
          Voici votre fil d&apos;actualités et les prochaines activités de
          l&apos;association.
        </p>
      </section>

      {/* Main grid: feed + sidebar */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Feed column */}
        <div className="lg:col-span-2 space-y-6">
          <CreatePostForm
            currentUserId={profile?.id ?? ""}
            currentUserRole={profile?.role ?? "member"}
            userFullName={profile?.full_name ?? ""}
            userAvatarUrl={profile?.avatar_url ?? null}
          />

          <div className="space-y-4">
            {posts.length === 0 ? (
              <div className="rounded-2xl border border-gray-200/80 bg-white p-8 text-center shadow-sm">
                <p className="text-gray-500">
                  Aucune publication pour le moment. Soyez le premier à partager !
                </p>
              </div>
            ) : (
              posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={profile?.id ?? ""}
                  currentUserRole={profile?.role ?? "member"}
                  currentUserFullName={profile?.full_name ?? ""}
                />
              ))
            )}
          </div>
        </div>

        {/* Sidebar: Prochains événements */}
        <div className="lg:col-span-1">
          <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold text-gray-900">
              Prochains événements
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              {upcomingEvents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-4 text-center text-sm text-gray-400">
                  Aucun événement à venir
                </div>
              ) : (
                upcomingEvents.map((evt) => (
                  <Link
                    key={evt.id}
                    href={`/evenements/${evt.id}`}
                    className="block rounded-xl border border-gray-100 bg-gray-50/50 p-3.5 hover:border-primary-200 hover:bg-primary-50/30 transition-colors"
                  >
                    <p className="text-sm font-semibold text-gray-900 line-clamp-1">
                      {evt.title}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(evt.start_date).toLocaleDateString("fr-FR", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                      {" — "}
                      {new Date(evt.end_date).toLocaleDateString("fr-FR", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                    {evt.location && (
                      <p className="mt-0.5 text-xs text-gray-400 truncate">
                        {evt.location}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs text-primary-600 font-medium">
                      {evt.registrationCount} inscrit{evt.registrationCount !== 1 ? "s" : ""}
                    </p>
                  </Link>
                ))
              )}
              {upcomingEvents.length > 0 && (
                <Link
                  href="/evenements"
                  className="text-center text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
                >
                  Voir tous les événements
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
