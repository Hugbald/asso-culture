"use client";

import { useState, useMemo } from "react";
import { MemberCard } from "@/components/member-card";
import type { Profile } from "@/lib/types";

interface AnnuaireContentProps {
  profiles: Profile[];
}

export function AnnuaireContent({ profiles }: AnnuaireContentProps) {
  const [search, setSearch] = useState("");

  const filteredProfiles = useMemo(() => {
    if (!search.trim()) return profiles;
    const q = search.trim().toLowerCase();
    return profiles.filter(
      (p) =>
        p.full_name?.toLowerCase().includes(q) ||
        p.email?.toLowerCase().includes(q)
    );
  }, [profiles, search]);

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="search" className="sr-only">
          Rechercher un membre
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </span>
          <input
            id="search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom ou email..."
            className="block w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-12 pr-4 text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </div>
      </div>

      <p className="text-sm text-gray-600">
        {filteredProfiles.length} membre{filteredProfiles.length !== 1 ? "s" : ""}{" "}
        {search ? "trouvé(s)" : "au total"}
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProfiles.map((profile) => (
          <MemberCard key={profile.id} profile={profile} bioMaxLength={100} />
        ))}
      </div>

      {filteredProfiles.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 py-12 text-center text-gray-500">
          Aucun membre ne correspond à votre recherche.
        </div>
      )}
    </div>
  );
}
