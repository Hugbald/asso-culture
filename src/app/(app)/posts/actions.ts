"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export type CreatePostResult =
  | { success: true }
  | { success: false; error: string };

export async function createPost(
  formData: FormData
): Promise<CreatePostResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vous devez être connecté pour publier." };
  }

  const type = formData.get("type") as string;
  const title = (formData.get("title") as string)?.trim();
  const content = (formData.get("content") as string)?.trim();
  const imageFile = formData.get("image") as File | null;

  if (!type || !title || !content) {
    return {
      success: false,
      error: "Le type, le titre et le contenu sont requis.",
    };
  }

  if (type !== "announcement" && type !== "question") {
    return { success: false, error: "Type de publication invalide." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (type === "announcement") {
    if (!profile || !["admin", "organizer"].includes(profile.role)) {
      return {
        success: false,
        error: "Seuls les admins et organisateurs peuvent créer des annonces.",
      };
    }
  }

  let imageUrl: string | null = null;

  if (imageFile && imageFile.size > 0) {
    const ext = imageFile.name.split(".").pop() || "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("post-images")
      .upload(path, imageFile, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      return {
        success: false,
        error: `Erreur lors de l'upload de l'image : ${uploadError.message}`,
      };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("post-images").getPublicUrl(path);
    imageUrl = publicUrl;
  }

  const { error } = await supabase.from("posts").insert({
    author_id: user.id,
    type,
    title,
    content,
    image_url: imageUrl,
  });

  if (error) {
    return {
      success: false,
      error: error.message || "Erreur lors de la création du post.",
    };
  }

  revalidatePath("/");
  return { success: true };
}

export async function deletePost(postId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Non authentifié." };
  }

  const { data: post } = await supabase
    .from("posts")
    .select("author_id")
    .eq("id", postId)
    .single();

  if (!post) {
    return { success: false, error: "Publication introuvable." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isAuthor = post.author_id === user.id;
  const isAdmin = profile?.role === "admin";

  if (!isAuthor && !isAdmin) {
    return { success: false, error: "Vous n'avez pas le droit de supprimer cette publication." };
  }

  const { error } = await supabase.from("posts").delete().eq("id", postId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  return { success: true };
}

export async function addComment(
  postId: string,
  content: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vous devez être connecté pour commenter." };
  }

  const trimmed = content?.trim();
  if (!trimmed) {
    return { success: false, error: "Le commentaire ne peut pas être vide." };
  }

  const { error } = await supabase.from("comments").insert({
    post_id: postId,
    author_id: user.id,
    content: trimmed,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  return { success: true };
}

export async function deleteComment(
  commentId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Non authentifié." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isAdmin = profile?.role === "admin";

  let query = supabase.from("comments").delete().eq("id", commentId);
  if (!isAdmin) {
    query = query.eq("author_id", user.id);
  }

  const { error } = await query;

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  return { success: true };
}

export async function toggleReaction(
  postId: string
): Promise<{ liked: boolean; count: number; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { liked: false, count: 0, error: "Non authentifié." };
  }

  const { data: existing } = await supabase
    .from("reactions")
    .select("id")
    .eq("post_id", postId)
    .eq("author_id", user.id)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("reactions")
      .delete()
      .eq("post_id", postId)
      .eq("author_id", user.id);
  } else {
    await supabase.from("reactions").insert({
      post_id: postId,
      author_id: user.id,
      type: "like",
    });
  }

  const { count } = await supabase
    .from("reactions")
    .select("*", { count: "exact", head: true })
    .eq("post_id", postId);

  revalidatePath("/");
  return {
    liked: !existing,
    count: count ?? 0,
  };
}
