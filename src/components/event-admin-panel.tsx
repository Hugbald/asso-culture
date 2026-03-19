"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteEvent } from "@/app/(app)/evenements/actions";

interface Props {
  eventId: string;
  eventTitle: string;
}

export function EventAdminPanel({ eventId, eventTitle }: Props) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    const result = await deleteEvent(eventId);
    if (result.success) {
      router.push("/evenements");
    } else {
      alert(result.error);
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <section className="rounded-2xl border border-red-100 bg-red-50/30 p-6 shadow-sm space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">
        Administration
      </h2>

      {!confirmDelete ? (
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="rounded-xl border border-red-300 px-5 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
        >
          Supprimer cet événement
        </button>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-red-700">
            Supprimer <strong>&ldquo;{eventTitle}&rdquo;</strong> ? Toutes les
            inscriptions seront perdues. Cette action est irréversible.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {deleting ? "Suppression…" : "Confirmer la suppression"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={deleting}
              className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
