import type { UserRole } from "@/lib/types";

interface RoleBadgeProps {
  role: UserRole;
  className?: string;
}

const roleConfig: Record<
  UserRole,
  { label: string; className: string }
> = {
  admin: {
    label: "Admin",
    className: "bg-red-100 text-red-800",
  },
  organizer: {
    label: "Organisateur",
    className: "bg-purple-100 text-purple-800",
  },
  member: {
    label: "Membre",
    className: "bg-blue-100 text-blue-800",
  },
};

export function RoleBadge({ role, className = "" }: RoleBadgeProps) {
  const config = roleConfig[role];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.className} ${className}`}
    >
      {config.label}
    </span>
  );
}
