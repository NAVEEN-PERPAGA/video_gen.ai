"use client";

import styles from "./controls.module.css";
import { useState, useTransition } from "react";
import { TrashIcon } from "@/app/generate/icons";
import { deleteExploreVideo } from "./actions";
import { Spinner } from "./explore-uploader";

/** Removes one video from /explore, after a confirmation. */
export function DeleteVideoButton({ videoId, title }: { videoId: number; title: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        aria-label={pending ? `Deleting ${title}` : `Delete ${title}`}
        title={pending ? "Deleting video…" : "Delete video"}
        aria-busy={pending}
        disabled={pending}
        onClick={() => {
          if (!confirm(`Delete “${title}” from Explore? This also deletes the file.`)) return;
          startTransition(async () => {
            const result = await deleteExploreVideo(videoId);
            setError(result.ok ? null : result.error);
          });
        }}
        className={`${styles.danger} ${styles.iconButton}`}
      >
        {pending ? <Spinner /> : <TrashIcon className="size-5" />}
      </button>
      {error && <p role="alert" className="absolute top-full right-0 z-30 mt-1 w-32 rounded-lg bg-red-950 p-2 text-xs text-white">{error}</p>}
    </>
  );
}
