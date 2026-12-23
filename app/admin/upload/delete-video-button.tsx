"use client";

import styles from "./controls.module.css";
import { useState, useTransition } from "react";
import { deleteExploreVideo } from "./actions";

/** Removes one video from /explore, after a confirmation. */
export function DeleteVideoButton({ videoId, title }: { videoId: number; title: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Delete “${title}” from Explore? This also deletes the file.`)) return;
          startTransition(async () => {
            const result = await deleteExploreVideo(videoId);
            setError(result.ok ? null : result.error);
          });
        }}
        className={styles.danger}
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
