"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { inviteUser, updateMemberRole, type InviteResult } from "./actions";
import { RoleBadge } from "@/components/role-badge";
import type { Profile, UserRole } from "@/lib/types";

export default function InviterPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("member");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<InviteResult | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profileRow } = await supabase
        .from("profiles")
        .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
        .eq("id", user.id)
        .single();

      const profileData: Profile | null = profileRow
        ? {
            id: profileRow.id,
            email: profileRow.email,
            full_name: profileRow.full_name,
            avatar_url: profileRow.avatar_url,
            bio: profileRow.bio,
            role: profileRow.role as UserRole,
            created_at: profileRow.created_at,
            updated_at: profileRow.updated_at,
          }
        : null;

      setProfile(profileData);

      if (profileData?.role === "admin") {
        const { data: rows } = await supabase
          .from("profiles")
          .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
          .order("full_name", { ascending: true });

        const list: Profile[] = (rows ?? []).map((r) => ({
          id: r.id,
          email: r.email,
          full_name: r.full_name,
          avatar_url: r.avatar_url,
          bio: r.bio,
          role: r.role as UserRole,
          created_at: r.created_at,
          updated_at: r.updated_at,
        }));
        setProfiles(list);
      }

      setLoading(false);
    }

    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    setSubmitting(true);

    const res = await inviteUser(email, role);
    setResult(res);
    setSubmitting(false);

    if (res.success) {
      setEmail("");
      setRole("member");
      const supabase = createClient();
      const { data: rows } = await supabase
        .from("profiles")
        .select("id, email, full_name, avatar_url, bio, role, created_at, updated_at")
        .order("full_name", { ascending: true });
      const list: Profile[] = (rows ?? []).map((r) => ({
        id: r.id,
        email: r.email,
        full_name: r.full_name,
        avatar_url: r.avatar_url,
        bio: r.bio,
        role: r.role as UserRole,
        created_at: r.created_at,
        updated_at: r.updated_at,
      }));
      setProfiles(list);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!profile || profile.role !== "admin") {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
        <p className="font-medium">Accès refusé</p>
        <p className="mt-2 text-sm">
          Seuls les administrateurs peuvent accéder à cette page.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Inviter des membres
        </h1>
        <p className="mt-1 text-gray-600">
          Envoyez une invitation par e-mail pour rejoindre l&apos;association.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700"
            >
              Adresse e-mail <span className="text-red-500">*</span>
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="nom@exemple.fr"
            />
          </div>

          <div>
            <label
              htmlFor="role"
              className="block text-sm font-medium text-gray-700"
            >
              Rôle
            </label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 block w-full rounded-xl border border-gray-300 px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="member">Membre</option>
              <option value="organizer">Organisateur</option>
            </select>
          </div>

          {result && (
            <div
              className={`rounded-xl px-4 py-3 text-sm ${
                result.success
                  ? "bg-green-50 text-green-800"
                  : "bg-red-50 text-red-800"
              }`}
            >
              {result.success ? (
                <>
                  Invitation envoyée à <strong>{result.email}</strong>.
                </>
              ) : (
                result.error
              )}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-primary-600 px-4 py-3 font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 sm:w-auto sm:px-6"
            >
              {submitting ? "Envoi en cours…" : "Envoyer l'invitation"}
            </button>
          </div>
        </form>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          Gestion des membres
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          {profiles.length} membre{profiles.length !== 1 ? "s" : ""} — modifiez les rôles ci-dessous.
        </p>
        <div className="mt-4 space-y-3">
          {profiles.map((p) => (
            <MemberRoleRow
              key={p.id}
              member={p}
              isCurrentUser={p.id === profile.id}
            />
          ))}
        </div>
        {profiles.length === 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-6 text-center text-sm text-gray-500">
            Aucun membre pour le moment.
          </div>
        )}
      </div>
    </div>
  );
}

function MemberRoleRow({
  member,
  isCurrentUser,
}: {
  member: Profile;
  isCurrentUser: boolean;
}) {
  const [saving, setSaving] = useState(false);
  const [currentRole, setCurrentRole] = useState<UserRole>(member.role);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const initials = member.full_name
    ? member.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : member.email?.[0]?.toUpperCase() ?? "?";

  async function handleRoleChange(newRole: UserRole) {
    if (newRole === currentRole) return;
    setSaving(true);
    setMessage(null);
    const result = await updateMemberRole(member.id, newRole);
    setSaving(false);
    if (result.success) {
      setCurrentRole(newRole);
      setMessage({ type: "success", text: "Rôle mis à jour." });
      setTimeout(() => setMessage(null), 2000);
    } else {
      setMessage({ type: "error", text: result.error });
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3 min-w-0">
        {member.avatar_url ? (
          <img
            src={member.avatar_url}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
            {initials}
          </span>
        )}
        <div className="min-w-0">
          <p className="font-medium text-gray-900 truncate">
            {member.full_name || member.email}
          </p>
          <p className="text-xs text-gray-500 truncate">{member.email}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isCurrentUser ? (
          <div className="flex items-center gap-2">
            <RoleBadge role={currentRole} />
            <span className="text-xs text-gray-400">(vous)</span>
          </div>
        ) : (
          <select
            value={currentRole}
            onChange={(e) => handleRoleChange(e.target.value as UserRole)}
            disabled={saving}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:opacity-50"
          >
            <option value="member">Membre</option>
            <option value="organizer">Organisateur</option>
            <option value="admin">Admin</option>
          </select>
        )}
        {message && (
          <span
            className={`text-xs font-medium ${
              message.type === "success" ? "text-green-600" : "text-red-600"
            }`}
          >
            {message.text}
          </span>
        )}
      </div>
    </div>
  );
}
