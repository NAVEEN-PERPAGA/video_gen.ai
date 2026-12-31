"use client";

import styles from "./controls.module.css";
import { useEffect, useRef, useState, useTransition } from "react";
import { PencilIcon } from "@/app/generate/icons";
import type { ExploreVideo } from "@/lib/explore";
import { updateExploreVideo } from "./actions";
import { DeleteVideoButton } from "./delete-video-button";
import { Field, INPUT, MAX, ModelSelect, type ModelOption, Spinner } from "./explore-uploader";

export function VideoControls({ video, models }: { video: ExploreVideo; models: ModelOption[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editing) dialog.current?.showModal();
  }, [editing]);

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
      dialog.current?.close();
    });
  }

  return (
    <>
      <div className="relative flex shrink-0 gap-1.5 opacity-0 transition-opacity group-hover/card:opacity-100 group-focus-within/card:opacity-100 [@media(hover:none)]:opacity-100 @max-[11rem]/tile:flex-col">
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit ${video.title}`}
          title="Edit video"
          aria-haspopup="dialog"
          className={`${styles.secondary} ${styles.iconButton}`}
        >
          <PencilIcon className="size-5" />
        </button>
        <DeleteVideoButton videoId={video.id} title={video.title} />
      </div>

      {editing && (
        <dialog
          ref={dialog}
          aria-labelledby={`edit-title-${video.id}`}
          onCancel={(event) => { if (pending) event.preventDefault(); }}
          onClose={() => {
            setEditing(false);
            setError(null);
          }}
          className="m-auto max-h-[90dvh] w-[min(40rem,92vw)] overflow-y-auto overscroll-contain rounded-2xl bg-background p-5 text-foreground shadow-xl backdrop:bg-black/60 sm:p-7"
        >
          <h2 id={`edit-title-${video.id}`} className="mb-5 text-xl font-semibold">Edit video</h2>
          <form
            onSubmit={onSubmit}
            className="flex flex-col gap-5"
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
                onClick={() => dialog.current?.close()}
                className={styles.secondary}
              >
                Cancel
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
