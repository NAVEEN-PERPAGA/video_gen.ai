"use client";

import styles from "./controls.module.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { EXPLORE_VIDEO_TYPES } from "@/lib/explore";
import type { UploadTarget } from "@/lib/uploads";
import { completeExploreUpload, deleteExploreVideo, importExploreVideo, startExploreUpload } from "./actions";

export const INPUT = styles.control;

/** Same limits as node_scalable's explore.schema.ts. */
export const MAX = { title: 120, description: 2000, prompt: 4000, objectKey: 1024 };

type Source = "file" | "r2";

export interface ModelOption {
  value: string;
  name: string;
  organisation: string;
}

/**
 * Adds a video to /explore, from either source:
 *   - a file: startExploreUpload registers it and returns a presigned PUT
 *     URL, the file goes straight from the browser to R2 (with progress, and
 *     cancellable), then completeExploreUpload confirms it, which publishes it.
 *     If any step fails or is cancelled, the pending video is deleted again.
 *   - an object already in R2: importExploreVideo publishes it by its key.
 */
export function ExploreUploader({ models }: { models: ModelOption[] }) {
  const [source, setSource] = useState<Source>("file");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [lengths, setLengths] = useState({ title: 0, description: 0, prompt: 0 });
  const abort = useRef<AbortController | null>(null);

  const busy = saving || progress !== null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const fields = {
      title: String(data.get("title") ?? ""),
      description: String(data.get("description") ?? ""),
      prompt: String(data.get("prompt") ?? ""),
      model: String(data.get("model") ?? ""),
    };
    setError(null);
    setDone(null);

    const published = source === "file" ? await uploadFile(fields) : await importObject(fields, data);
    if (!published) return;
    form.reset();
    setFile(null);
    setLengths({ title: 0, description: 0, prompt: 0 });
    setDone(`“${published}” is live on /explore.`);
  }

  /** Returns the published title, or null after reporting an error. */
  async function uploadFile(fields: { title: string; description: string; prompt: string; model: string }) {
    if (!file) return fail("Choose a video file.");

    const controller = new AbortController();
    abort.current = controller;
    setProgress(0);
    try {
      const started = await startExploreUpload({ ...fields, fileName: file.name, contentType: file.type, size: file.size });
      if (!started.ok) return fail(started.error);

      const { video, target } = started.value;
      try {
        await put(file, target, controller.signal, setProgress);
      } catch (err) {
        void deleteExploreVideo(video.id);
        if (err instanceof DOMException && err.name === "AbortError") return fail("Upload cancelled.");
        return fail(err instanceof Error ? err.message : "Could not send the file to storage.");
      }

      setSaving(true);
      const completed = await completeExploreUpload(video.id);
      if (!completed.ok) {
        void deleteExploreVideo(video.id);
        return fail(completed.error);
      }
      return completed.value.title;
    } finally {
      abort.current = null;
      setProgress(null);
      setSaving(false);
    }
  }

  async function importObject(fields: { title: string; description: string; prompt: string; model: string }, data: FormData) {
    setSaving(true);
    try {
      const fileName = String(data.get("fileName") ?? "").trim();
      const imported = await importExploreVideo({
        ...fields,
        objectKey: String(data.get("objectKey") ?? ""),
        ...(fileName && { fileName }),
      });
      return imported.ok ? imported.value.title : fail(imported.error);
    } finally {
      setSaving(false);
    }
  }

  function fail(message: string): null {
    setError(message);
    return null;
  }

  function pick(next: File | null) {
    setError(null);
    setDone(null);
    if (next && !EXPLORE_VIDEO_TYPES.includes(next.type)) {
      setFile(null);
      return setError(`${next.name} isn't a supported video (MP4, WebM, MOV, MKV, OGV, MPEG, AVI or 3GP).`);
    }
    setFile(next);
  }

  const count = (name: keyof typeof lengths) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setLengths((l) => ({ ...l, [name]: e.target.value.length }));

  return (
    <form
      onSubmit={onSubmit}
      className="@container/upload flex min-w-0 flex-col gap-6"
    >
      <div className="flex items-center gap-3">
        <div
          role="tablist"
          aria-label="Video source"
          className="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-2xl bg-zinc-100 p-1.5 text-sm dark:bg-zinc-950"
        >
          {(
            [
              ["file", "Upload a file", "File"],
              ["r2", "Import from R2", "R2"],
            ] as const
          ).map(([value, label, shortLabel]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={source === value}
              disabled={busy}
              onClick={() => {
                setSource(value);
                setError(null);
              }}
              className="min-h-11 rounded-xl px-2 font-semibold text-zinc-600 transition hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-400 aria-selected:bg-white aria-selected:text-indigo-700 aria-selected:shadow-sm dark:text-zinc-400 dark:aria-selected:bg-zinc-800 dark:aria-selected:text-indigo-300"
            >
              <span className="hidden @min-[25rem]/upload:inline">{label}</span>
              <span className="@min-[25rem]/upload:hidden">{shortLabel}</span>
            </button>
          ))}
        </div>
        <button
          type="submit"
          disabled={busy}
          className={`${styles.primary} ${styles.upload}`}
        >
          {busy ? <Spinner /> : <UploadIcon />}
          {saving
            ? "Publishing…"
            : progress !== null
              ? `Uploading ${Math.round(progress * 100)}%`
              : source === "file"
                ? "Upload"
                : "Add video"}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-700 dark:text-green-400">
          {done}
        </p>
      )}

      {progress !== null && !saving && (
        <div className="flex flex-col gap-1.5">
          <div className="h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-[width] duration-200"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-zinc-500">
              {Math.round(progress * 100)}% of {file ? formatBytes(file.size) : "the file"}
            </p>
            <button
              type="button"
              onClick={() => abort.current?.abort()}
              className={styles.secondary}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {source === "file" ? (
        <Dropzone file={file} disabled={busy} onPick={pick} />
      ) : (
        <div className="grid items-start gap-6 @min-[30rem]/upload:grid-cols-[2fr_1fr]">
          <Field label="Object key" hint="Path inside the uploads bucket, without a leading slash.">
            <input
              name="objectKey"
              required
              maxLength={MAX.objectKey}
              placeholder="explore/videos/neon-city.mp4"
              className={`${INPUT} font-mono`}
            />
          </Field>
          <Field label="File name" optional hint="Defaults to the key's last part.">
            <input name="fileName" placeholder="neon-city.mp4" maxLength={255} className={INPUT} />
          </Field>
        </div>
      )}

      <Field label="Title" count={[lengths.title, MAX.title]}>
        <input name="title" placeholder="Give your video a title" required maxLength={MAX.title} onChange={count("title")} className={INPUT} />
      </Field>
      <Field label="Prompt" optional count={[lengths.prompt, MAX.prompt]}>
        <textarea name="prompt" placeholder="Paste the prompt used to generate this video" rows={4} maxLength={MAX.prompt} onChange={count("prompt")} className={INPUT} />
      </Field>
      <Field label="Model" optional>
        <ModelSelect models={models} defaultValue={DEFAULT_MODEL} />
      </Field>
      <Field label="Description" optional count={[lengths.description, MAX.description]}>
        <textarea
          name="description"
          placeholder="Add a short description for Explore viewers"
          rows={3}
          maxLength={MAX.description}
          onChange={count("description")}
          className={INPUT}
        />
      </Field>
    </form>
  );
}

/** A labelled field with an optional hint and a character counter. */
export function Field({
  label,
  optional,
  hint,
  count,
  children,
}: {
  label: string;
  optional?: boolean;
  hint?: string;
  count?: [number, number];
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-2.5 text-sm">
      <span className="flex items-baseline justify-between gap-2">
        <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1 font-semibold">
          {label}
          {optional && <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">Optional</span>}
        </span>
        {count && (
          <span className={`text-xs ${count[0] >= count[1] ? "text-red-600" : "tabular-nums text-zinc-500 dark:text-zinc-400"}`}>
            {count[0]}/{count[1]}
          </span>
        )}
      </span>
      {children}
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

/** Click or drop a video; shows a preview of the chosen one. */
function Dropzone({ file, disabled, onPick }: { file: File | null; disabled: boolean; onPick: (f: File | null) => void }) {
  const [over, setOver] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  if (file && preview) {
    return (
      <div className="flex flex-col gap-5 rounded-xl border border-black/10 p-4 @min-[30rem]/upload:flex-row @min-[30rem]/upload:items-center dark:border-white/15">
        <video src={preview} muted controls playsInline className="aspect-video w-full rounded-lg bg-black object-contain @min-[30rem]/upload:w-56" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
          <p className="truncate font-medium">{file.name}</p>
          <p className="text-zinc-500">
            {formatBytes(file.size)} · {file.type.replace("video/", "").toUpperCase()}
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(null)}
            className={`${styles.secondary} mt-2 self-start`}
          >
            Choose another video
          </button>
        </div>
      </div>
    );
  }

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled) onPick(e.dataTransfer.files[0] ?? null);
      }}
      className={`flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed p-3 transition focus-within:ring-4 focus-within:ring-indigo-400/30 ${
        over
          ? "border-indigo-500 bg-indigo-500/15"
          : "border-indigo-200 bg-indigo-50/60 hover:border-indigo-400 hover:bg-indigo-100/60 dark:border-indigo-400/35 dark:bg-indigo-500/5 dark:hover:bg-indigo-500/10"
      }`}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm dark:bg-zinc-800 dark:text-indigo-400">
        <UploadIcon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm">
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">Choose a video</span> or drag it here
        </span>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">MP4, WebM, MOV, MKV, OGV, MPEG, AVI or 3GP</span>
      </span>
      <input
        type="file"
        accept={EXPLORE_VIDEO_TYPES.join(",")}
        disabled={disabled}
        onChange={(e) => {
          onPick(e.target.files?.[0] ?? null);
          // The file lives in state; clearing lets the same file be picked again after an error.
          e.target.value = "";
        }}
        className="sr-only"
      />
    </label>
  );
}

/** The model the upload form starts on (Gemini Omni Flash 1.2). */
const DEFAULT_MODEL = "google:gemini@omni-flash-1.2";

/** The model picker, grouped by organisation. Keeps an unknown saved value selectable. */
export function ModelSelect({ models, defaultValue = "" }: { models: ModelOption[]; defaultValue?: string }) {
  const known = !defaultValue || models.some((m) => m.value === defaultValue);
  return (
    <span className="relative block">
      <select name="model" defaultValue={defaultValue} className={INPUT}>
        <option value="">None</option>
        {!known && <option value={defaultValue}>{defaultValue}</option>}
        {groupByOrganisation(models).map(([org, list]) => (
          <optgroup key={org} label={org}>
            {list.map((m) => (
              <option key={m.value} value={m.value}>
                {m.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400">
        <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Spinner() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="size-4 animate-spin">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={3} className="opacity-25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}

function UploadIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m17 8-5-5-5 5" />
      <path d="M12 3v12" />
    </svg>
  );
}

function groupByOrganisation(models: ModelOption[]): [string, ModelOption[]][] {
  const groups = new Map<string, ModelOption[]>();
  for (const m of models) groups.set(m.organisation, [...(groups.get(m.organisation) ?? []), m]);
  return [...groups];
}

function formatBytes(bytes: number) {
  return bytes >= 1_000_000_000 ? `${(bytes / 1_000_000_000).toFixed(2)} GB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** XMLHttpRequest rather than fetch(): it's the only way to see upload progress. */
function put(file: File, target: UploadTarget, signal: AbortSignal, onProgress: (share: number) => void) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Upload cancelled", "AbortError"));
    const xhr = new XMLHttpRequest();
    xhr.open(target.method, target.url);
    // Exactly the signed headers; the browser adds Content-Length itself.
    for (const [name, value] of Object.entries(target.headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Storage rejected the upload (HTTP ${xhr.status}).`));
    xhr.onerror = () =>
      reject(new Error("Could not send the file to storage. Check your connection, or the bucket's CORS settings."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}
