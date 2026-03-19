import { createClient } from "@/lib/supabase/server";
import { AnnuaireContent } from "@/components/annuaire-content";
import type { Profile } from "@/lib/types";

export default async function AnnuairePage() {
  const supabase = await createClient();

  const { data: rows } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
    .order("full_name", { ascending: true });

  const profiles: Profile[] = (rows ?? []).map((r) => ({
    id: r.id,
    email: r.email,
    full_name: r.full_name,
    avatar_url: r.avatar_url,
    bio: r.bio,
    role: r.role as Profile["role"],
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Annuaire des membres
        </h1>
        <p className="mt-1 text-gray-600">
          Découvrez les membres de l&apos;association.
        </p>
      </div>

      <AnnuaireContent profiles={profiles} />
    </div>
  );
}
