"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RoleBadge } from "@/components/role-badge";
import {
  deletePost,
  addComment,
  deleteComment,
  toggleReaction,
} from "@/app/(app)/posts/actions";
import type { Post, UserRole } from "@/lib/types";

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffM = Math.floor(diffMs / 60000);
  const diffH = Math.floor(diffMs / 3600000);
  const diffD = Math.floor(diffMs / 86400000);

  if (diffM < 1) return "à l'instant";
  if (diffM < 60) return `il y a ${diffM}m`;
  if (diffH < 24) return `il y a ${diffH}h`;
  if (diffD < 7) return `il y a ${diffD}j`;
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

interface PostCardProps {
  post: Post;
  currentUserId: string;
  currentUserRole: UserRole;
  currentUserFullName?: string;
}

export function PostCard({
  post,
  currentUserId,
  currentUserRole,
  currentUserFullName = "",
}: PostCardProps) {
  const router = useRouter();
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [deleteConfirming, setDeleteConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [optimisticLiked, setOptimisticLiked] = useState<boolean | null>(null);
  const [optimisticCount, setOptimisticCount] = useState<number | null>(null);
  const comments = post.comments ?? [];
  const reactionCount = post.reactions?.length ?? 0;
  const userLiked =
    optimisticLiked !== null
      ? optimisticLiked
      : post.reactions?.some((r) => r.author_id === currentUserId) ?? false;
  const displayCount = optimisticCount !== null ? optimisticCount : reactionCount;

  const canDeletePost =
    currentUserId === post.author_id || currentUserRole === "admin";

  async function handleLike() {
    const prevLiked = userLiked;
    const prevCount = displayCount;
    setOptimisticLiked(!prevLiked);
    setOptimisticCount(prevLiked ? prevCount - 1 : prevCount + 1);

    const result = await toggleReaction(post.id);
    if (result.error) {
      setOptimisticLiked(prevLiked);
      setOptimisticCount(prevCount);
    } else {
      setOptimisticLiked(null);
      setOptimisticCount(null);
      router.refresh();
    }
  }

  async function handleSubmitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || commentSubmitting) return;
    setCommentSubmitting(true);
    const content = newComment.trim();
    setNewComment("");

    const result = await addComment(post.id, content);
    if (result.success) {
      router.refresh();
    }
    setCommentSubmitting(false);
  }

  async function handleDeleteComment(commentId: string) {
    const result = await deleteComment(commentId);
    if (result.success) router.refresh();
  }

  async function handleDeletePost() {
    if (!deleteConfirming) {
      setDeleteConfirming(true);
      return;
    }
    setDeleting(true);
    const result = await deletePost(post.id);
    setDeleting(false);
    setDeleteConfirming(false);
    if (result.success) router.refresh();
  }

  const author = post.author;
  const authorName = author?.full_name || "Utilisateur";
  const authorInitials = authorName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <article className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {author?.avatar_url ? (
            <img
              src={author.avatar_url}
              alt=""
              className="h-10 w-10 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
              {authorInitials}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-gray-900 truncate">
                {authorName}
              </span>
              {author && <RoleBadge role={author.role} />}
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  post.type === "announcement"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-green-100 text-green-800"
                }`}
              >
                {post.type === "announcement" ? "Annonce" : "Question"}
              </span>
            </div>
            <p className="text-xs text-gray-500">
              {formatRelativeTime(post.created_at)}
            </p>
          </div>
        </div>
        {canDeletePost && (
          <button
            type="button"
            onClick={handleDeletePost}
            disabled={deleting}
            className="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
            aria-label="Supprimer"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        )}
      </div>

      {canDeletePost && deleteConfirming && (
        <div className="mt-3 text-sm text-gray-600">
          <span>Êtes-vous sûr ? </span>
          <button
            type="button"
            onClick={handleDeletePost}
            className="text-red-600 font-medium hover:underline"
          >
            Confirmer
          </button>
          <span className="mx-1">·</span>
          <button
            type="button"
            onClick={() => setDeleteConfirming(false)}
            className="text-gray-500 hover:underline"
          >
            Annuler
          </button>
        </div>
      )}

      {/* Body */}
      <div className="mt-4 flex flex-col gap-3">
        <h2 className="font-bold text-gray-900">{post.title}</h2>
        <p className="text-gray-600 whitespace-pre-wrap">{post.content}</p>
        {post.image_url && (
          <div className="overflow-hidden rounded-xl border border-gray-200/80">
            <img
              src={post.image_url}
              alt=""
              className="w-full aspect-video object-cover"
            />
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center gap-6 border-t border-gray-100 pt-4">
        <button
          type="button"
          onClick={handleLike}
          className="flex items-center gap-1.5 text-gray-600 hover:text-red-500 transition-colors"
        >
          {userLiked ? (
            <svg
              className="h-5 w-5 text-red-500"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
            </svg>
          ) : (
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          )}
          <span className="text-sm font-medium">{displayCount}</span>
        </button>
        <button
          type="button"
          onClick={() => setCommentsExpanded(!commentsExpanded)}
          className="flex items-center gap-1.5 text-gray-600 hover:text-primary-600 transition-colors"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          <span className="text-sm font-medium">{comments.length}</span>
        </button>
      </div>

      {/* Expandable comments */}
      {commentsExpanded && (
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-4">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="flex items-start justify-between gap-2 rounded-lg bg-gray-50/80 p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900">
                  {comment.author?.full_name || "Utilisateur"}
                </p>
                <p className="text-xs text-gray-500">
                  {formatRelativeTime(comment.created_at)}
                </p>
                <p className="mt-1 text-sm text-gray-700">{comment.content}</p>
              </div>
              {(comment.author_id === currentUserId || currentUserRole === "admin") && (
                <button
                  type="button"
                  onClick={() => handleDeleteComment(comment.id)}
                  className="shrink-0 rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                  aria-label="Supprimer le commentaire"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              )}
            </div>
          ))}
          <form onSubmit={handleSubmitComment} className="flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Ajouter un commentaire..."
              className="flex-1 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              disabled={commentSubmitting}
            />
            <button
              type="submit"
              disabled={!newComment.trim() || commentSubmitting}
              className="rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Envoyer
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
