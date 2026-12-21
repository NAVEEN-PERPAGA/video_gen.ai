"use client";

import { useEffect, useRef, useState } from "react";
import { AlertIcon, DownloadIcon } from "@/app/generate/icons";

type SavePickerWindow = Window & {
  showSaveFilePicker?: (options: { id: string; suggestedName: string }) => Promise<FileSystemFileHandle>;
};

/** Mounted when the user opens a video in the workspace viewer. */
export function SaveVideoButton({ href, name, url }: { href: string; name: string; url: string }) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const picker = typeof window !== "undefined" && (window as SavePickerWindow).showSaveFilePicker;
  const style = "inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full bg-white/10 px-3 text-xs font-medium text-white transition hover:bg-white/20 disabled:cursor-wait";

  useEffect(() => {
    if (state !== "saved" && state !== "failed") return;
    const timer = setTimeout(() => setState("idle"), 3500);
    return () => clearTimeout(timer);
  }, [state]);

  if (!picker) {
    return (
      <a href={href} download className={style}>
        <DownloadIcon className="size-4" />
        Download video
      </a>
    );
  }

  async function save() {
    if (!picker) return;
    const ext = /\.(mp4|webm|mov|m4v|avi|mkv|ogv)$/i.exec(url.split(/[?#]/)[0])?.[1] ?? "mp4";
    setState("saving");
    let file: FileSystemFileHandle | undefined;
    try {
      // Open during the click gesture. A stable ID lets the browser recall the last folder.
      file = await picker.call(window, { id: "workspace-videos", suggestedName: `${name}.${ext}` });
      const response = await fetch(href);
      if (!response.ok || !response.body) throw new Error(`Download failed with status ${response.status}`);
      await response.body.pipeTo(await file.createWritable());
      setState("saved");
    } catch (error) {
      if (!file && error instanceof DOMException && error.name === "AbortError") {
        setState("idle");
        return;
      }
      console.error("Video save failed", error);
      setState("failed");
    }
  }

  return (
    <button type="button" className={style} onClick={save} disabled={state === "saving"} aria-live="polite">
      {state === "failed" ? <AlertIcon className="size-4 text-red-300" /> : <DownloadIcon className="size-4" />}
      {{ idle: "Download to folder", saving: "Saving…", saved: "Video saved", failed: "Save failed · Retry" }[state]}
    </button>
  );
}

/** Where a download is at: null when idle, else the share received (null while the size is unknown). */
type DownloadState = null | { progress: number | null } | "failed";

/**
 * Fetches `href` (one of our download routes, which serve the file from our own
 * origin as an attachment, since the files live where cross-origin reads are
 * blocked), reporting the share received as it streams in, then saves it.
 */
async function download(
  href: string,
  fallbackName: string,
  signal: AbortSignal,
  onProgress: (progress: number | null) => void,
) {
  const res = await fetch(href, { signal });
  if (!res.ok || !res.body) throw new Error(`Download failed with status ${res.status}`);
  const total = Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(total ? Math.min(received / total, 1) : null);
  }
  const blob = new Blob(chunks, { type: res.headers.get("content-type") ?? "" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  // The name the route chose (Content-Disposition), else the fallback.
  a.download = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? fallbackName;
  a.click();
  // Give the browser a moment to start the save before freeing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * A round download button over a gallery card (inside a `group/card`), shown on hover.
 * While the file streams in, a ring around it fills with the progress (a spinner when
 * the size is unknown) and it stays visible; a failure shows briefly.
 * `className` places it and must set a position (e.g. `absolute right-12 bottom-2`, or `relative`) for the ring.
 * `size` is its size class (the ring scales with it); smaller cards pass `size-7`.
 */
export function DownloadButton({
  href,
  fallbackName,
  noun,
  size = "size-8",
  className = "",
}: {
  href: string;
  /** The file name to save as when the route doesn't name one. */
  fallbackName: string;
  /** "video" or "image", for the labels. */
  noun: string;
  /** Tailwind size class, e.g. "size-7". */
  size?: string;
  className?: string;
}) {
  const [state, setState] = useState<DownloadState>(null);
  const abortRef = useRef<AbortController>(null);
  // Stop a running download if the card goes away (deleted, workspace switched).
  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (state !== "failed") return;
    const timer = setTimeout(() => setState(null), 3000);
    return () => clearTimeout(timer);
  }, [state]);

  const busy = state !== null && state !== "failed";
  const progress = busy ? state.progress : null;

  async function start() {
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ progress: 0 });
    try {
      await download(href, fallbackName, controller.signal, (p) => setState({ progress: p }));
      setState(null);
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error(`Download failed: ${href}`, err);
      setState("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={start}
      disabled={busy}
      aria-label={
        busy
          ? `Downloading ${noun}${progress !== null ? `, ${Math.round(progress * 100)}%` : ""}`
          : state === "failed"
            ? `Download failed, try again`
            : `Download ${noun}`
      }
      title={busy ? "Downloading…" : state === "failed" ? "Download failed. Try again." : "Download"}
      className={`flex ${size} shrink-0 cursor-pointer items-center justify-center rounded-full text-white backdrop-blur transition duration-200 outline-none group-hover/card:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-wait ${
        state === "failed" ? "bg-red-600 opacity-100" : busy ? "bg-black/70 opacity-100" : "bg-black/60 opacity-0 hover:bg-black/80"
      } ${className}`}
    >
      {busy ? (
        progress === null ? (
          <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        ) : (
          <>
            {/* The ring fills clockwise from the top as the file arrives. */}
            <svg viewBox="0 0 32 32" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
              <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
              <circle
                cx="16"
                cy="16"
                r="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${progress * 100} 100`}
                className="transition-[stroke-dasharray] duration-200"
              />
            </svg>
            <span className="text-[9px] font-semibold tabular-nums">{Math.round(progress * 100)}</span>
          </>
        )
      ) : state === "failed" ? (
        <AlertIcon className="size-4" />
      ) : (
        <DownloadIcon className="size-4" />
      )}
    </button>
  );
}
