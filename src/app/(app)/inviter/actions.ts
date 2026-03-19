"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/types";

export type InviteResult =
  | { success: true; email: string }
  | { success: false; error: string };

export async function inviteUser(
  email: string,
  role: string
): Promise<InviteResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return { success: false, error: "L'adresse e-mail est requise." };
  }

  const validRoles: UserRole[] = ["member", "organizer"];
  const roleValue = validRoles.includes(role as UserRole)
    ? (role as UserRole)
    : "member";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vous devez être connecté pour inviter." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    return {
      success: false,
      error: "Seuls les administrateurs peuvent inviter des membres.",
    };
  }

  try {
    const adminClient = createAdminClient();
    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(normalizedEmail, {
        data: { role: roleValue },
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/login`,
      });

    if (inviteError) {
      return {
        success: false,
        error: inviteError.message || "Erreur lors de l'envoi de l'invitation.",
      };
    }

    if (inviteData?.user) {
      await adminClient
        .from("profiles")
        .upsert(
          {
            id: inviteData.user.id,
            email: normalizedEmail,
            full_name: inviteData.user.user_metadata?.full_name ?? "",
            avatar_url: inviteData.user.user_metadata?.avatar_url ?? null,
            bio: null,
            role: roleValue,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );
    }

    return { success: true, email: normalizedEmail };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Une erreur inattendue s'est produite.";
    return { success: false, error: message };
  }
}

export type UpdateRoleResult =
  | { success: true }
  | { success: false; error: string };

export async function updateMemberRole(
  memberId: string,
  newRole: string
): Promise<UpdateRoleResult> {
  const validRoles: UserRole[] = ["admin", "organizer", "member"];
  if (!validRoles.includes(newRole as UserRole)) {
    return { success: false, error: "Rôle invalide." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vous devez être connecté." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    return {
      success: false,
      error: "Seuls les administrateurs peuvent modifier les rôles.",
    };
  }

  if (memberId === user.id) {
    return {
      success: false,
      error: "Vous ne pouvez pas modifier votre propre rôle.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: newRole, updated_at: new Date().toISOString() })
    .eq("id", memberId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/inviter");
  revalidatePath("/annuaire");
  return { success: true };
}
