"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { createProject } from "@/app/edit/actions";
import {
  type ComposerSetup,
  deleteGeneration,
  type Generation,
  type GenerationsPage,
  getGeneration,
  listGenerations,
} from "@/app/generate/actions";
import {
  AlertIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  FilmIcon,
  InfoIcon,
  ScissorsIcon,
  TrashIcon,
  XIcon,
} from "@/app/generate/icons";
import {
  type ComposerHandle,
  type ComposerPreset,
  POLL_INTERVAL_MS,
  VideoComposer,
} from "@/app/generate/video-composer";
import { notifyCreditsChanged } from "@/lib/credits-events";
import { imageClip, videoClip } from "@/lib/editor/edit";
import { aspectFor, probeMedia } from "@/lib/editor/media";
import { emptyTimeline } from "@/lib/editor/timeline";
import { isGeminiExtend } from "@/lib/runware/extend";
import { getModel } from "@/lib/runware/models";

/**
 * The selected workspace's generations plus the composer that adds to them.
 * `initial` is the first page, loaded on the server; null when there is no
 * workspace. Render with `key={workspaceId}` so switching workspaces resets it.
 */
export function Studio({
  workspaceId,
  initial,
  signedIn,
  preset,
  setup,
}: {
  workspaceId: number | null;
  initial: GenerationsPage | null;
  signedIn: boolean;
  /** The composer's starting model and settings on a tool page. */
  preset?: ComposerPreset;
  /** The composer as the user left it in this workspace. */
  setup?: ComposerSetup | null;
}) {
  const firstPage = initial && initial.error === undefined ? initial : null;
  const [generations, setGenerations] = useState<Generation[]>(firstPage?.generations ?? []);
  const [nextCursor, setNextCursor] = useState(firstPage?.nextCursor ?? null);
  const [error, setError] = useState(initial?.error);
  const [loadingMore, startLoadingMore] = useTransition();
  /** The generation open in the full-window viewer. An id, so polled updates show there too. */
  const [openId, setOpenId] = useState<number | null>(null);
  const openIndex = generations.findIndex((g) => g.id === openId);
  /** Generations with a delete request in flight. */
  const [deletingIds, setDeletingIds] = useState<number[]>([]);
  const router = useRouter();
  /** A generation being opened in the video editor. */
  const [openingInEditor, setOpeningInEditor] = useState(false);
  const composerRef = useRef<ComposerHandle>(null);

  /** Closes the viewer and loads this output into the composer as the clip to extend. */
  function extend(generation: Generation, index: number) {
    const url = generation.videoUrls[index];
    if (!url) return;
    setOpenId(null);
    composerRef.current?.extend({
      generationId: generation.id,
      index,
      url,
      name: promptOf(generation)?.slice(0, 40) || `Generation ${generation.id}`,
    });
  }

  /** Adds a new generation at the top, or updates one already listed. */
  const upsert = useCallback((generation: Generation) => {
    setGenerations((list) => {
      const index = list.findIndex((g) => g.id === generation.id);
      if (index === -1) return [generation, ...list];
      // A late poll answer must not turn a finished generation back into a processing one.
      if (generation.status === "processing" && list[index].status !== "processing") return list;
      return list.map((g, i) => (i === index ? generation : g));
    });
  }, []);

  // The list endpoint reports stored statuses; polling each processing
  // generation is what asks the API to check Runware and record the result.
  const processingIds = generations
    .filter((g) => g.status === "processing")
    .map((g) => g.id)
    .join(",");
  useEffect(() => {
    if (!processingIds || workspaceId === null) return;
    let busy = false;
    const timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      const results = await Promise.all(processingIds.split(",").map((id) => getGeneration(workspaceId, Number(id))));
      busy = false;
      for (const result of results) if (result?.generation) upsert(result.generation);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [processingIds, workspaceId, upsert]);

  // A new generation holds credits and a finished one is charged (or released):
  // either changes the newest id or the processing set, so refresh the header balance.
  // Loading older pages changes neither.
  const creditKey = `${generations.reduce((max, g) => Math.max(max, g.id), 0)}|${processingIds}`;
  const lastCreditKey = useRef(creditKey);
  useEffect(() => {
    if (lastCreditKey.current === creditKey) return;
    lastCreditKey.current = creditKey;
    notifyCreditsChanged();
  }, [creditKey]);

  async function remove(generation: Generation) {
    if (workspaceId === null) return;
    if (!window.confirm("Delete this generation? This can't be undone.")) return;
    setDeletingIds((ids) => [...ids, generation.id]);
    const result = await deleteGeneration(workspaceId, generation.id);
    setDeletingIds((ids) => ids.filter((id) => id !== generation.id));
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(undefined);
    // If it was open in the viewer, show the next one along (or close the viewer).
    setOpenId((current) => {
      if (current !== generation.id) return current;
      const index = generations.findIndex((g) => g.id === generation.id);
      return (generations[index + 1] ?? generations[index - 1])?.id ?? null;
    });
    setGenerations((list) => list.filter((g) => g.id !== generation.id));
  }

  /**
   * Starts a video editor project holding this output, shaped like it, and
   * opens it. A video's length is measured here, from its metadata.
   */
  async function openInEditor(generation: Generation, index: number) {
    const url = outputsOf(generation)[index];
    if (workspaceId === null || !url) return;
    setOpeningInEditor(true);
    try {
      const isImage = generation.mediaType === "image";
      const info = await probeMedia(url, isImage ? "image" : "video");
      const media = { type: "generation" as const, id: generation.id, index };
      const clip = isImage ? imageClip(media) : videoClip(media, info.duration);
      // Project names are one line, without control characters (the API checks).
      const name = (promptOf(generation) ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || "Untitled project";
      const result = await createProject(workspaceId, name, { ...emptyTimeline(aspectFor(info)), clips: [clip] });
      if (result.error !== undefined) {
        setError(result.error);
        return;
      }
      router.push(`/edit/${result.project.id}?workspace=${workspaceId}`);
    } catch (err) {
      setError(err instanceof Error ? `Couldn't open it in the editor: ${err.message}` : "Couldn't open it in the editor.");
    } finally {
      setOpeningInEditor(false);
    }
  }

  function loadMore() {
    if (workspaceId === null || nextCursor === null) return;
    startLoadingMore(async () => {
      const page = await listGenerations(workspaceId, nextCursor);
      if (page.error !== undefined) {
        setError(page.error);
        return;
      }
      setError(undefined);
      setGenerations((list) => [...list, ...page.generations.filter((g) => !list.some((l) => l.id === g.id))]);
      setNextCursor(page.nextCursor);
    });
  }

  return (
    <>
      {workspaceId !== null && (
        // At least the viewport below the header (h-14) and main's pt-12, so the page's article starts below the fold.
        <section aria-labelledby="generations-heading" className="flex min-h-[calc(100dvh-6.5rem)] flex-col gap-4">
          {/* h2: every page that shows the studio has its own h1. Screen-reader only. */}
          <h2 id="generations-heading" className="sr-only">
            Generations
          </h2>

          {generations.length > 0 ? (
            // Justified rows: the cards in a row share one height (about --row-h) and each
            // is as wide as its media's aspect ratio needs, so portrait cards stay short.
            <ul className="flex flex-wrap gap-3 [--row-h:170px] sm:[--row-h:220px] lg:[--row-h:260px]">
              {generations.map((g) => (
                <GenerationTile
                  key={g.id}
                  generation={g}
                  onOpen={() => setOpenId(g.id)}
                  onDelete={() => remove(g)}
                  deleting={deletingIds.includes(g.id)}
                />
              ))}
              {/* Soaks up the last row's spare width, so its few cards keep the row height. */}
              <li aria-hidden="true" className="grow-[10]" />
            </ul>
          ) : (
            !error && (
              <p className="rounded-lg border border-dashed border-black/15 p-10 text-center text-sm text-zinc-600 dark:border-white/20 dark:text-zinc-400">
                Nothing in this workspace yet. Describe a shot or an image below to generate the first one.
              </p>
            )
          )}

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
              {error}
            </p>
          )}

          {nextCursor !== null && (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="self-center rounded-md border border-black/10 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:border-black/25 disabled:cursor-wait disabled:opacity-60 dark:border-white/15 dark:bg-zinc-800 dark:hover:border-white/30"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          )}
        </section>
      )}

      {openIndex !== -1 && (
        <GenerationViewer
          generation={generations[openIndex]}
          position={`${openIndex + 1} / ${generations.length}`}
          onPrev={openIndex > 0 ? () => setOpenId(generations[openIndex - 1].id) : undefined}
          onNext={openIndex < generations.length - 1 ? () => setOpenId(generations[openIndex + 1].id) : undefined}
          onClose={() => setOpenId(null)}
          onDelete={() => remove(generations[openIndex])}
          deleting={deletingIds.includes(generations[openIndex].id)}
          workspaceId={workspaceId}
          onOpenInEditor={(index) => openInEditor(generations[openIndex], index)}
          openingInEditor={openingInEditor}
          onExtend={(index) => extend(generations[openIndex], index)}
          onOpenSource={(id) => setOpenId(id)}
          hasSource={(id) => generations.some((g) => g.id === id)}
        />
      )}

      <VideoComposer
        ref={composerRef}
        workspaceId={workspaceId}
        signedIn={signedIn}
        onGeneration={upsert}
        preset={preset}
        setup={setup}
      />
    </>
  );
}

function promptOf(g: Generation) {
  const { request, project } = g.videoMetadata ?? {};
  return request?.positivePrompt ?? (project ? `Edited video: ${project.name}` : undefined);
}

/** The generated files: videos or images, depending on the generation. */
function outputsOf(g: Generation) {
  return g.mediaType === "image" ? g.imageUrls : g.videoUrls;
}

function modelNameOf(g: Generation) {
  return g.model ? (getModel(g.model)?.name ?? g.model) : null;
}

/** Copies `text` to the clipboard, then shows "Copied" for a moment. */
function CopyButton({ text, label }: { text: string; label: string }) {
  // Which text was copied, so moving to another generation drops the old "Copied".
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copied = copiedText === text;

  useEffect(() => {
    if (copiedText === null) return;
    const t = setTimeout(() => setCopiedText(null), 2000);
    return () => clearTimeout(t);
  }, [copiedText]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
    } catch {
      // Clipboard blocked (insecure origin or denied permission): nothing to show.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : label}
      title={label}
      className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-zinc-400 transition hover:bg-white/10 hover:text-white"
    >
      {copied ? <CheckIcon className="size-3.5 text-emerald-400" /> : <CopyIcon className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

/** Formatted in the viewer's locale and time zone, which the server can't know. */
function CreatedAt({ generation: g }: { generation: Generation }) {
  return (
    <time dateTime={g.createdAt} suppressHydrationWarning>
      {new Date(g.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
    </time>
  );
}

/** The requested output's width / height, when the task set an exact size. */
function requestedRatioOf(g: Generation) {
  const { width, height } = (g.videoMetadata?.request ?? {}) as { width?: unknown; height?: unknown };
  return typeof width === "number" && typeof height === "number" && width > 0 && height > 0
    ? width / height
    : undefined;
}

/**
 * One gallery item in a justified row: the card, its info icon and its delete button.
 * Its flex basis and grow are proportional to the media's aspect ratio, so every card
 * in a row ends up the same height (a little over --row-h) at its own width.
 */
function GenerationTile({
  generation: g,
  onOpen,
  onDelete,
  deleting,
}: {
  generation: Generation;
  onOpen: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  // The media's real width / height once it loads; until then the requested size, else 16:9.
  const [loadedRatio, setLoadedRatio] = useState<number>();
  const ratio = loadedRatio ?? requestedRatioOf(g) ?? 16 / 9;

  return (
    <li
      className="group/card relative min-w-0 hover:z-10 focus-within:z-10"
      style={{ flex: `${ratio} 1 calc(var(--row-h) * ${ratio})` }}
    >
      <GenerationCard generation={g} ratio={ratio} onRatio={setLoadedRatio} onOpen={onOpen} />
      <GenerationInfo generation={g} />
      <GenerationDownload generation={g} />
      {/* A sibling of the card, since a button can't sit inside another button. */}
      <button
        type="button"
        onClick={onDelete}
        disabled={deleting}
        aria-label="Delete generation"
        title="Delete"
        className="absolute top-2 left-2 z-20 flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition duration-200 outline-none group-hover/card:-translate-y-1 group-hover/card:opacity-100 hover:bg-red-600 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-wait disabled:opacity-100"
      >
        {deleting ? (
          <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        ) : (
          <TrashIcon className="size-4" />
        )}
      </button>
    </li>
  );
}

/**
 * A gallery card: just the media, at its own aspect ratio. Hovering previews a
 * (muted) video; clicking opens the viewer. The details live in {@link GenerationInfo}.
 */
function GenerationCard({
  generation: g,
  ratio,
  onRatio,
  onOpen,
}: {
  generation: Generation;
  /** Width / height of the media box. */
  ratio: number;
  /** Reports the media's real width / height once it loads. */
  onRatio: (ratio: number) => void;
  onOpen: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const prompt = promptOf(g);
  const outputs = outputsOf(g);
  const [firstUrl] = outputs;
  const isImage = g.mediaType === "image";

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => videoRef.current?.play().catch(() => {})}
      onMouseLeave={() => {
        const video = videoRef.current;
        if (!video) return;
        video.pause();
        video.currentTime = 0;
      }}
      aria-label={prompt ? `Open "${prompt}"` : "Open generation"}
      className="group block w-full cursor-pointer overflow-hidden rounded-xl bg-white text-left shadow-sm transition duration-200 outline-none group-hover/card:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10 focus-visible:ring-2 focus-visible:ring-indigo-500/50 active:translate-y-0 dark:bg-zinc-800"
    >
      <div className="relative w-full overflow-hidden bg-black" style={{ aspectRatio: ratio }}>
        {firstUrl ? (
          <>
            {isImage ? (
              // eslint-disable-next-line @next/next/no-img-element -- generated image on Runware's CDN
              <img
                src={firstUrl}
                alt=""
                loading="lazy"
                onLoad={(e) => {
                  const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                  if (w && h) onRatio(w / h);
                }}
                className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <video
                ref={videoRef}
                src={firstUrl}
                muted
                loop
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  const { videoWidth: w, videoHeight: h } = e.currentTarget;
                  if (w && h) onRatio(w / h);
                }}
                className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
              />
            )}
            {outputs.length > 1 && (
              <span className="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                {outputs.length} {isImage ? "images" : "videos"}
              </span>
            )}
          </>
        ) : g.status === "processing" ? (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400">
            <span className="size-5 animate-spin rounded-full border-2 border-indigo-400/30 border-t-indigo-500" />
            Generating…
          </div>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-red-50 p-4 text-center text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
            <AlertIcon className="size-5" />
            <span className="line-clamp-3">{g.error ?? "Generation failed"}</span>
          </div>
        )}
      </div>
    </button>
  );
}

/**
 * An info icon over a gallery card; hovering (or focusing) it lays the prompt, model,
 * creation time and cost over the card. Inside the card's bounds, so it fits narrow
 * portrait cards at the screen's edge. A sibling of the card, since the card is a button.
 */
function GenerationInfo({ generation: g }: { generation: Generation }) {
  const prompt = promptOf(g);
  const modelName = modelNameOf(g);
  const partialError = g.error && outputsOf(g).length > 0 ? g.error : null;

  return (
    <>
      <button
        type="button"
        aria-label="Generation details"
        aria-describedby={`generation-info-${g.id}`}
        className="peer absolute right-2 bottom-2 z-20 flex size-8 cursor-default items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition duration-200 outline-none group-hover/card:-translate-y-1 group-hover/card:opacity-100 hover:bg-black/80 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <InfoIcon className="size-4" />
      </button>
      <div
        id={`generation-info-${g.id}`}
        role="tooltip"
        className="pointer-events-none invisible absolute inset-0 z-10 flex flex-col justify-end gap-1.5 overflow-hidden rounded-xl bg-zinc-950/85 p-3 pb-12 text-sm text-zinc-100 opacity-0 backdrop-blur-sm transition duration-200 group-hover/card:-translate-y-1 peer-hover:visible peer-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100"
      >
        {prompt && <p className="line-clamp-5 text-xs leading-4 break-words">{prompt}</p>}
        {/* A partial failure: some of several results succeeded. */}
        {partialError && <p className="line-clamp-3 text-xs text-amber-300">{partialError}</p>}
        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-zinc-400">
          {modelName && <span className="font-medium text-zinc-300">{modelName}</span>}
          {modelName && <span aria-hidden="true">·</span>}
          <CreatedAt generation={g} />
          {g.cost !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span>${g.cost.toFixed(4)}</span>
            </>
          )}
        </p>
      </div>
    </>
  );
}

/** Where a card's download is at: null when idle, else the share received (null while the size is unknown). */
type DownloadState = null | { progress: number | null } | "failed";

/** The file name the download route chose (Content-Disposition), else one from the id. */
function downloadNameOf(res: Response, g: Generation) {
  const fromHeader = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1];
  return fromHeader ?? `videogeneditor-${g.id}.${g.mediaType === "image" ? "png" : "mp4"}`;
}

/**
 * Fetches a generation's first output from our download route, reporting the share
 * received as it streams in, then saves it. The route serves the file from our own
 * origin as an attachment, since the files live where cross-origin reads are blocked.
 */
async function downloadOutput(g: Generation, signal: AbortSignal, onProgress: (progress: number | null) => void) {
  const res = await fetch(`/api/workspaces/${g.workspaceId}/generations/${g.id}/download?index=0`, { signal });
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
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = downloadNameOf(res, g);
  a.click();
  // Give the browser a moment to start the save before freeing the blob.
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

/**
 * A download button over a gallery card, next to its info icon, for its first output.
 * While the file streams in, a ring around it fills with the progress (a spinner when
 * the size is unknown) and it stays visible; a failure shows briefly. A sibling of
 * the card, since the card is a button.
 */
function GenerationDownload({ generation: g }: { generation: Generation }) {
  const [state, setState] = useState<DownloadState>(null);
  const abortRef = useRef<AbortController>(null);
  // Stop a running download if the card goes away (deleted, workspace switched).
  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (state !== "failed") return;
    const timer = setTimeout(() => setState(null), 3000);
    return () => clearTimeout(timer);
  }, [state]);

  if (outputsOf(g).length === 0) return null;
  const busy = state !== null && state !== "failed";
  const progress = busy ? state.progress : null;
  const noun = g.mediaType === "image" ? "image" : "video";

  async function start() {
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ progress: 0 });
    try {
      await downloadOutput(g, controller.signal, (p) => setState({ progress: p }));
      setState(null);
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error(`Download failed: generation ${g.id}`, err);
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
      className={`absolute right-12 bottom-2 z-20 flex size-8 cursor-pointer items-center justify-center rounded-full text-white backdrop-blur transition duration-200 outline-none group-hover/card:-translate-y-1 group-hover/card:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-wait ${
        state === "failed" ? "bg-red-600 opacity-100" : busy ? "bg-black/70 opacity-100" : "bg-black/60 opacity-0 hover:bg-black/80"
      }`}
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

const viewerButton =
  "flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white outline-none transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/50";

/**
 * A generation filling the window: the video with controls (or the image), and its details.
 * A modal <dialog>, so Escape closes it and focus stays inside; the arrow keys
 * move between generations.
 */
function GenerationViewer({
  generation: g,
  position,
  onPrev,
  onNext,
  onClose,
  onDelete,
  deleting,
  workspaceId,
  onOpenInEditor,
  openingInEditor,
  onExtend,
  onOpenSource,
  hasSource,
}: {
  generation: Generation;
  position: string;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onDelete: () => void;
  deleting: boolean;
  workspaceId: number | null;
  /** Opens the shown output (by index) in the video editor. */
  onOpenInEditor: (index: number) => void;
  openingInEditor: boolean;
  /** Loads the shown video (by index) into the composer to extend it. */
  onExtend: (index: number) => void;
  /** Shows another generation in the viewer: the one this was made from. */
  onOpenSource: (generationId: number) => void;
  /** Whether a generation is loaded in the gallery (so it can be shown). */
  hasSource: (generationId: number) => boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [videoIndex, setVideoIndex] = useState(0);
  // Back to the first video when moving to another generation.
  const [shownId, setShownId] = useState(g.id);
  if (shownId !== g.id) {
    setShownId(g.id);
    setVideoIndex(0);
  }
  const outputs = outputsOf(g);
  const isImage = g.mediaType === "image";
  const noun = isImage ? "image" : "video";
  const url = outputs[videoIndex] ?? outputs[0];
  const prompt = promptOf(g);
  const modelName = modelNameOf(g);
  const { source, request } = g.videoMetadata ?? {};
  // Seedance says so; Gemini extends (rather than edits) when given a duration.
  const extended =
    request?.settings?.operation === "extend" ||
    (isGeminiExtend(g.model) && request?.duration !== undefined);

  useEffect(() => {
    dialogRef.current?.showModal();
    // The page behind shouldn't scroll while the viewer is open.
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // A focused video uses the arrow keys to seek.
      if (e.target instanceof HTMLVideoElement) return;
      if (e.key === "ArrowLeft") onPrev?.();
      if (e.key === "ArrowRight") onNext?.();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onPrev, onNext]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={prompt ?? "Generation"}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none bg-zinc-950 p-0 text-zinc-100 backdrop:bg-black/80"
    >
      <div className="flex size-full flex-col lg:flex-row">
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-3 p-3">
            <span className="text-sm text-zinc-400 tabular-nums">{position}</span>
            <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close" className={viewerButton}>
              <XIcon className="size-5" />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-3 sm:px-16">
            {url && isImage ? (
              // eslint-disable-next-line @next/next/no-img-element -- generated image on Runware's CDN
              <img key={url} src={url} alt={prompt ?? ""} className="max-h-full max-w-full rounded-lg bg-black object-contain" />
            ) : url ? (
              <video
                key={url}
                src={url}
                controls
                autoPlay
                loop
                playsInline
                className="max-h-full max-w-full rounded-lg bg-black"
              />
            ) : g.status === "processing" ? (
              <div className="flex flex-col items-center gap-3 text-sm text-zinc-400">
                <span className="size-8 animate-spin rounded-full border-2 border-indigo-400/30 border-t-indigo-400" />
                Generating…
              </div>
            ) : (
              <div className="flex max-w-md flex-col items-center gap-3 text-center text-sm text-red-300">
                <AlertIcon className="size-8" />
                {g.error ?? "Generation failed"}
              </div>
            )}

            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous generation"
                className={`${viewerButton} absolute top-1/2 left-3 -translate-y-1/2`}
              >
                <ChevronLeftIcon className="size-5" />
              </button>
            )}
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                aria-label="Next generation"
                className={`${viewerButton} absolute top-1/2 right-3 -translate-y-1/2`}
              >
                <ChevronRightIcon className="size-5" />
              </button>
            )}
          </div>

          {outputs.length > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto px-3 pb-3">
              {outputs.map((u, i) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setVideoIndex(i)}
                  aria-label={`${isImage ? "Image" : "Video"} ${i + 1}`}
                  aria-current={u === url}
                  className={`h-14 shrink-0 cursor-pointer overflow-hidden rounded-md ring-2 transition ${
                    u === url ? "ring-indigo-400" : "opacity-60 ring-transparent hover:opacity-100"
                  }`}
                >
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element -- generated image on Runware's CDN
                    <img src={u} alt="" className="h-full bg-black" />
                  ) : (
                    <video src={u} muted preload="metadata" className="h-full bg-black" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="flex max-h-[40%] shrink-0 flex-col gap-4 overflow-y-auto border-t border-white/10 p-5 text-sm lg:max-h-none lg:w-80 lg:border-t-0 lg:border-l">
          {prompt && (
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <h2 className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Prompt</h2>
                <CopyButton text={prompt} label="Copy prompt" />
              </div>
              <p className="leading-relaxed whitespace-pre-wrap text-zinc-100">{prompt}</p>
            </div>
          )}
          {g.error && outputs.length > 0 && <p className="text-xs text-amber-300">{g.error}</p>}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
            {modelName && (
              <>
                <dt className="text-zinc-500">Model</dt>
                <dd>{modelName}</dd>
              </>
            )}
            <dt className="text-zinc-500">Status</dt>
            <dd className="capitalize">{g.status}</dd>
            <dt className="text-zinc-500">Created</dt>
            <dd>
              <CreatedAt generation={g} />
            </dd>
            {g.cost !== null && (
              <>
                <dt className="text-zinc-500">Cost</dt>
                <dd>${g.cost.toFixed(4)}</dd>
              </>
            )}
            {source && (
              <>
                <dt className="text-zinc-500">{extended ? "Extended from" : "Made from"}</dt>
                <dd>
                  {hasSource(source.generationId) ? (
                    <button
                      type="button"
                      onClick={() => onOpenSource(source.generationId)}
                      className="cursor-pointer text-indigo-300 underline-offset-2 hover:underline"
                    >
                      Generation #{source.generationId}
                    </button>
                  ) : (
                    `Generation #${source.generationId}`
                  )}
                </dd>
              </>
            )}
          </dl>
          <div className="mt-auto flex flex-col gap-2">
            {!isImage && url && g.status === "completed" && (
              <button
                type="button"
                onClick={() => onExtend(outputs.indexOf(url))}
                title="Continue this clip past its last frame"
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-white/10 px-3 py-2 text-xs font-semibold transition hover:bg-white/20"
              >
                <FilmIcon className="size-3.5" />
                Extend video
              </button>
            )}
            {/* An editor export goes back to its project; anything else starts a new one. */}
            {g.videoMetadata?.project && workspaceId !== null ? (
              <Link
                href={`/edit/${g.videoMetadata.project.id}?workspace=${workspaceId}`}
                className="flex items-center justify-center gap-1.5 rounded-md bg-indigo-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
              >
                <ScissorsIcon className="size-3.5" />
                Edit the project
              </Link>
            ) : (
              url && (
                <button
                  type="button"
                  onClick={() => onOpenInEditor(outputs.indexOf(url))}
                  disabled={openingInEditor}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-indigo-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-wait disabled:opacity-60"
                >
                  <ScissorsIcon className="size-3.5" />
                  {openingInEditor ? "Opening…" : "Open in editor"}
                </button>
              )
            )}
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="rounded-md bg-white/10 px-3 py-2 text-center text-xs font-medium transition hover:bg-white/20"
              >
                Open {noun} in new tab
              </a>
            )}
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-red-500/15 px-3 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/25 disabled:cursor-wait disabled:opacity-60"
            >
              <TrashIcon className="size-3.5" />
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </div>
        </aside>
      </div>
    </dialog>
  );
}
