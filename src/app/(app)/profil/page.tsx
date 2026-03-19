"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { RoleBadge } from "@/components/role-badge";
import type { Profile, UserRole } from "@/lib/types";

export default function ProfilPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    full_name: "",
    bio: "",
    avatar_url: "",
  });

  useEffect(() => {
    async function fetchProfile() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
        .eq("id", user.id)
        .single();

      if (error) {
        setMessage({ type: "error", text: "Impossible de charger le profil." });
        setLoading(false);
        return;
      }

      const profileData: Profile = data ?? {
        id: user.id,
        email: user.email ?? "",
        full_name: user.user_metadata?.full_name ?? "",
        avatar_url: user.user_metadata?.avatar_url ?? null,
        bio: null,
        role: "member" as UserRole,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setProfile(profileData);
      setFormData({
        full_name: profileData.full_name,
        bio: profileData.bio ?? "",
        avatar_url: profileData.avatar_url ?? "",
      });
      setLoading(false);
    }

    fetchProfile();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    setMessage(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: formData.full_name,
        bio: formData.bio || null,
        avatar_url: formData.avatar_url || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.id);

    setSaving(false);

    if (error) {
      setMessage({ type: "error", text: "Erreur lors de la mise à jour du profil." });
      return;
    }

    setProfile({
      ...profile,
      full_name: formData.full_name,
      bio: formData.bio || null,
      avatar_url: formData.avatar_url || null,
      updated_at: new Date().toISOString(),
    });
    setMessage({ type: "success", text: "Profil mis à jour avec succès." });
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
        Profil introuvable.
      </div>
    );
  }

  const initials = profile.full_name
    ? profile.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : profile.email?.[0]?.toUpperCase() ?? "?";

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
        Mon profil
      </h1>
      <p className="mt-1 text-gray-600">
        Modifiez vos informations personnelles.
      </p>

      <div className="mt-8 rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-8">
        {/* Avatar preview + role */}
        <div className="mb-8 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="flex-shrink-0">
            {formData.avatar_url ? (
              <img
                src={formData.avatar_url}
                alt=""
                className="h-20 w-20 rounded-full object-cover ring-2 ring-gray-100"
              />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 text-2xl font-semibold text-primary-700">
                {initials}
              </span>
            )}
          </div>
          <div className="text-center sm:text-left">
            <p className="text-sm font-medium text-gray-500">{profile.email}</p>
            <div className="mt-2">
              <RoleBadge role={profile.role} className="text-xs" />
            </div>
          </div>
        </div>

        {message && (
          <div
            className={`mb-6 rounded-xl px-4 py-3 text-sm ${
              message.type === "success"
                ? "bg-green-50 text-green-800"
                : "bg-red-50 text-red-800"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="full_name"
              className="block text-sm font-medium text-gray-700"
            >
              Nom complet
            </label>
            <input
              id="full_name"
              type="text"
              value={formData.full_name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, full_name: e.target.value }))
              }
              className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="Votre nom"
            />
          </div>

          <div>
            <label
              htmlFor="bio"
              className="block text-sm font-medium text-gray-700"
            >
              Bio
            </label>
            <textarea
              id="bio"
              rows={4}
              value={formData.bio}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, bio: e.target.value }))
              }
              className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="Présentez-vous en quelques mots..."
            />
          </div>

          <div>
            <label
              htmlFor="avatar_url"
              className="block text-sm font-medium text-gray-700"
            >
              URL de l&apos;avatar
            </label>
            <input
              id="avatar_url"
              type="url"
              value={formData.avatar_url}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, avatar_url: e.target.value }))
              }
              className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="https://..."
            />
            <p className="mt-1 text-xs text-gray-500">
              L&apos;upload de fichier sera disponible prochainement.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-primary-600 px-4 py-3 font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 sm:w-auto sm:px-6"
            >
              {saving ? "Enregistrement…" : "Enregistrer les modifications"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
