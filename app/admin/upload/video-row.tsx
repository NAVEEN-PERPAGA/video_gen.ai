"use client";

import styles from "./controls.module.css";
import { useState, useTransition } from "react";
import type { ExploreVideo } from "@/lib/explore";
import { updateExploreVideo } from "./actions";
import { DeleteVideoButton } from "./delete-video-button";
import { Field, INPUT, MAX, ModelSelect, type ModelOption, Spinner } from "./explore-uploader";

/**
 * One video in the admin list. "Edit" swaps the summary for a form of its
 * details (title, description, model, prompt, file name); the file itself
 * can't be changed, so replacing it means delete and upload again.
 */
export function VideoRow({ video, models }: { video: ExploreVideo; models: ModelOption[] }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "");
    startTransition(async () => {
      const result = await updateExploreVideo(video.id, {
        title: text("title"),
        description: text("description"),
        prompt: text("prompt"),
        model: text("model"),
        fileName: text("fileName"),
      });
      if (!result.ok) return setError(result.error);
      setError(null);
      setEditing(false);
    });
  }

  return (
    <li className="flex flex-col gap-5 rounded-2xl border border-zinc-200 p-4 sm:p-5 dark:border-white/10">
      <div className="flex flex-wrap items-center gap-4">
        {video.url ? (
          <video
            src={`${video.url}#t=0.1`}
            preload="metadata"
            muted
            className="h-16 w-28 shrink-0 rounded bg-black object-contain"
          />
        ) : (
          <span className="flex h-16 w-28 shrink-0 items-center justify-center rounded bg-black/5 text-xs text-zinc-500 dark:bg-white/10">
            Pending
          </span>
        )}
        <div className="flex min-w-0 flex-1 basis-28 flex-col gap-1.5 text-sm">
          <p className="truncate font-medium">{video.title}</p>
          {video.description && <p className="truncate text-zinc-600 dark:text-zinc-400">{video.description}</p>}
          <p className="truncate text-zinc-500">
            {video.fileName} · {(video.sizeBytes / 1_000_000).toFixed(1)} MB
            {video.status === "pending" && " · upload never finished"}
          </p>
        </div>
        <div className="ml-auto flex shrink-0 items-start gap-3">
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={styles.secondary}
            >
              Edit
            </button>
          )}
          <DeleteVideoButton videoId={video.id} title={video.title} />
        </div>
      </div>

      {editing && (
        <form
          onSubmit={onSubmit}
          className="flex flex-col gap-6 border-t border-zinc-200 pt-5 sm:gap-7 sm:pt-6 dark:border-white/10"
        >
          <div className="grid gap-6 sm:grid-cols-[2fr_1fr]">
            <Field label="Title">
              <input name="title" required maxLength={MAX.title} defaultValue={video.title} className={INPUT} />
            </Field>
            <Field label="File name">
              <input name="fileName" required maxLength={255} defaultValue={video.fileName} className={INPUT} />
            </Field>
          </div>
          <Field label="Prompt" optional>
            <textarea name="prompt" rows={4} maxLength={MAX.prompt} defaultValue={video.prompt ?? ""} className={INPUT} />
          </Field>
          <Field label="Model" optional>
            <ModelSelect models={models} defaultValue={video.model ?? ""} />
          </Field>
          <Field label="Description" optional>
            <textarea
              name="description"
              rows={3}
              maxLength={MAX.description}
              defaultValue={video.description ?? ""}
              className={INPUT}
            />
          </Field>

          {error && (
            <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="submit"
              disabled={pending}
              className={styles.primary}
            >
              {pending && <Spinner />}
              {pending ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              className={styles.secondary}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </li>
  );
}
