import { RoleBadge } from "@/components/role-badge";
import type { Profile } from "@/lib/types";

interface MemberCardProps {
  profile: Profile;
  bioMaxLength?: number;
}

function getInitials(fullName: string, email: string): string {
  if (fullName) {
    return fullName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }
  return email?.[0]?.toUpperCase() ?? "?";
}

function truncateBio(bio: string | null, maxLength: number): string {
  if (!bio) return "";
  if (bio.length <= maxLength) return bio;
  return bio.slice(0, maxLength).trim() + "…";
}

export function MemberCard({ profile, bioMaxLength = 100 }: MemberCardProps) {
  const initials = getInitials(profile.full_name, profile.email);
  const bioExcerpt = truncateBio(profile.bio, bioMaxLength);

  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left">
        {/* Avatar or initials */}
        <div className="mb-3 flex-shrink-0 sm:mb-0 sm:mr-4">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt=""
              className="h-14 w-14 rounded-full object-cover ring-2 ring-gray-100"
            />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 text-lg font-semibold text-primary-700">
              {initials}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-gray-900 truncate">
            {profile.full_name || profile.email}
          </h3>
          <div className="mt-1.5">
            <RoleBadge role={profile.role} />
          </div>
          {bioExcerpt && (
            <p className="mt-2 text-sm text-gray-600 line-clamp-3">
              {bioExcerpt}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
