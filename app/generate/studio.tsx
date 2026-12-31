"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { createProject } from "@/app/edit/actions";
import {
  checkImages,
  type ComposerSetup,
  deleteGeneration,
  type Generation,
  type GenerationsPage,
  getGeneration,
  listGenerations,
} from "@/app/generate/actions";
import { type CardRun, type ComposerPreview, ComposerPreviewCards } from "@/app/generate/composer-preview";
import { CopyButton } from "@/app/generate/copy-button";
import { DownloadButton, SaveVideoButton } from "@/app/generate/download-button";
import {
  AlertIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FilmIcon,
  InfoIcon,
  ScissorsIcon,
  TrashIcon,
  UpscaleIcon,
  XIcon,
} from "@/app/generate/icons";
import {
  type BatchRun,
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
import { onLoadMoreGenerations, onOpenGeneration, publishGenerations } from "@/lib/studio-events";

/**
 * The selected workspace's generations plus the composer that adds to them.
 * `initial` is the first page, loaded on the server; null when there is no
 * workspace. Render with `key={workspaceId}` so switching workspaces resets it.
 * `openGenerationId` (the page's ?open=) opens that generation in the viewer on arrival.
 */
export function Studio({
  workspaceId,
  initial,
  signedIn,
  userId,
  preset,
  setup,
  openGenerationId,
}: {
  workspaceId: number | null;
  initial: GenerationsPage | null;
  signedIn: boolean;
  /** The signed-in user's id: editor projects are theirs alone, so only their own exports link back to one. */
  userId: string | null;
  /** The composer's starting model and settings on a tool page. */
  preset?: ComposerPreset;
  /** The composer as the user left it in this workspace. */
  setup?: ComposerSetup | null;
  openGenerationId?: number | null;
}) {
  const firstPage = initial && initial.error === undefined ? initial : null;
  const [generations, setGenerations] = useState<Generation[]>(firstPage?.generations ?? []);
  const [nextCursor, setNextCursor] = useState(firstPage?.nextCursor ?? null);
  const [error, setError] = useState(initial?.error);
  const [loadingMore, startLoadingMore] = useTransition();
  /** The generation open in the full-window viewer. An id, so polled updates show there too. */
  const [openId, setOpenId] = useState<number | null>(null);
  /** Which of the open generation's outputs the viewer starts on (the image clicked in its card). */
  const [openOutput, setOpenOutput] = useState(0);
  const openIndex = generations.findIndex((g) => g.id === openId);
  /** Generations with a delete request in flight. */
  const [deletingIds, setDeletingIds] = useState<number[]>([]);
  const router = useRouter();
  /** A generation being opened in the video editor. */
  const [openingInEditor, setOpeningInEditor] = useState(false);
  const composerRef = useRef<ComposerHandle>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);

  // The fixed composer can grow with the prompt, attachments and settings.
  useEffect(() => {
    const dock = dockRef.current;
    const section = workspaceRef.current;
    if (!dock || !section) return;
    const observer = new ResizeObserver(([entry]) => {
      section.style.setProperty("--dock-h", `${entry.borderBoxSize[0].blockSize}px`);
    });
    observer.observe(dock);
    return () => observer.disconnect();
  }, []);

  /** What the composer is set to, for the preview card. Null until the composer reports it. */
  const [preview, setPreview] = useState<ComposerPreview | null>(null);
  /**
   * The last send, which the preview cards stand in for: its runs, when it went
   * out (ms), and the preview as it was then. Once every run has settled, a
   * change to the composer's setup puts the cards back.
   */
  const [batch, setBatch] = useState<{ runs: BatchRun[]; since: number; previewKey: string } | null>(null);

  function onBatch(runs: BatchRun[]) {
    const starting = runs.every((r) => r.generationId === undefined && r.error === undefined);
    setBatch((current) =>
      starting
        ? { runs, since: Date.now(), previewKey: JSON.stringify(preview) }
        : current && { ...current, runs },
    );
  }

  /** Each card's run, by model id, from the last send and the generations as last polled. */
  const cardRuns: Record<string, CardRun> = {};
  if (batch) {
    let settled = true;
    for (const run of batch.runs) {
      if (run.error !== undefined) {
        cardRuns[run.modelId] = { state: "failed", error: run.error };
        continue;
      }
      if (run.generationId === undefined) {
        settled = false;
        cardRuns[run.modelId] = { state: "starting", since: batch.since };
        continue;
      }
      // Deleted meanwhile: the card goes back to normal.
      const generation = generations.find((g) => g.id === run.generationId);
      if (!generation) continue;
      const urls = outputsOf(generation);
      if (generation.status === "processing") {
        settled = false;
        cardRuns[run.modelId] = {
          state: "generating", since: batch.since,
          warning: generation.mediaType === "image" ? generation.error : null,
        };
      } else if (urls.length > 0) {
        cardRuns[run.modelId] = { state: "done", media: generation.mediaType, urls };
      } else {
        cardRuns[run.modelId] = { state: "failed", error: generation.error ?? "Generation failed" };
      }
    }
    // All done and the user has moved on (another model, a setting): the results
    // were temporary, and the gallery and sidebar still have them.
    if (settled && JSON.stringify(preview) !== batch.previewKey) {
      for (const id of Object.keys(cardRuns)) delete cardRuns[id];
      setBatch(null);
    }
  }

  /** Puts one card back to its settings. */
  function dismissRun(modelId: string) {
    setBatch((current) => current && { ...current, runs: current.runs.filter((r) => r.modelId !== modelId) });
  }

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

  /** Closes the viewer (if open) and loads this output into the composer's upscaler. */
  function upscale(generation: Generation, index: number) {
    const url = generation.videoUrls[index];
    if (!url) return;
    setOpenId(null);
    composerRef.current?.upscale({
      generationId: generation.id,
      index,
      url,
      name: promptOf(generation)?.slice(0, 40) || `Generation ${generation.id}`,
    });
  }

  /** The list as last rendered, for showGeneration (below), which outlives renders. */
  const generationsRef = useRef(generations);
  /**
   * Opens a generation of this workspace in the viewer (the sidebar's lists link here).
   * One not loaded yet (past the pages shown) is fetched and slotted in by id, which
   * is the gallery's newest-first order.
   */
  const showGeneration = useCallback(
    async (id: number) => {
      if (workspaceId === null) return;
      if (!generationsRef.current.some((g) => g.id === id)) {
        const result = await getGeneration(workspaceId, id);
        const generation = result?.generation;
        if (!generation) {
          setError(result?.errors?.join(" ") ?? "Could not open the generation.");
          return;
        }
        setGenerations((list) =>
          list.some((g) => g.id === id) ? list : [...list, generation].sort((a, b) => b.id - a.id),
        );
      }
      setOpenOutput(0);
      setOpenId(id);
    },
    [workspaceId],
  );
  useEffect(() => {
    generationsRef.current = generations;
    // The sidebar's list for this workspace follows the gallery.
    if (workspaceId !== null) publishGenerations({ workspaceId, generations, hasMore: nextCursor !== null });
  }, [generations, workspaceId, nextCursor]);

  useEffect(
    () => onOpenGeneration((request) => request.workspaceId === workspaceId && showGeneration(request.generationId)),
    [workspaceId, showGeneration],
  );

  // ?open=<id>: a sidebar link from another workspace. Open it once, then drop the
  // parameter (without a navigation) so a reload doesn't reopen it.
  const openedFromUrl = useRef(false);
  useEffect(() => {
    if (openedFromUrl.current || !openGenerationId) return;
    openedFromUrl.current = true;
    const url = new URL(window.location.href);
    url.searchParams.delete("open");
    window.history.replaceState(null, "", url);
    void showGeneration(openGenerationId);
  }, [openGenerationId, showGeneration]);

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
    .filter((g) => g.status === "processing" && g.mediaType !== "image")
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

  // A single poll feeds the preview, sidebar and composer for each image.
  // Reschedule even if the Server Action rejects, without overlapping checks.
  const imageIds = generations
    .filter((g) => g.mediaType === "image" && g.status === "processing")
    .map((g) => g.id).join(",");
  useEffect(() => {
    if (!imageIds || workspaceId === null) return;
    const ids = imageIds.split(",").map(Number);
    let stopped = false;
    const poll = async () => {
      for (let i = 0; i < ids.length && !stopped; i += 4) {
        const batch = ids.slice(i, i + 4);
        const results = await checkImages(workspaceId, batch).catch(() => []);
        if (stopped) return;
        batch.forEach((id, index) => {
          const state = results[index];
          if (state?.generation) {
            upsert(state.generation);
            return;
          }
          const warning = `${state?.errors?.[0] ?? "Image status unavailable."} Retrying automatically.`;
          setGenerations((list) => list.map((g) =>
            g.id === id && g.status === "processing" ? { ...g, error: warning } : g,
          ));
        });
      }
      if (!stopped) timer = setTimeout(poll, POLL_INTERVAL_MS);
    };
    let timer = setTimeout(poll, POLL_INTERVAL_MS);
    return () => { stopped = true; clearTimeout(timer); };
  }, [imageIds, workspaceId, upsert]);

  // A new generation holds credits and a finished one is charged (or released):
  // either changes the newest id or the processing set, so refresh the header balance.
  // Loading older pages changes neither.
  const creditKey = `${generations.reduce((max, g) => Math.max(max, g.id), 0)}|${processingIds}|${imageIds}`;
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
      const result = await createProject(name, { ...emptyTimeline(aspectFor(info)), clips: [clip] });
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

  const loadMore = useCallback(() => {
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
  }, [workspaceId, nextCursor]);

  // The sidebar's "Show more" for this workspace, past what's loaded.
  useEffect(
    () => onLoadMoreGenerations((request) => request.workspaceId === workspaceId && !loadingMore && loadMore()),
    [workspaceId, loadingMore, loadMore],
  );

  return (
    <>
      {workspaceId !== null && (
        // Reserve the header (h-11), main's pt-4 and the full composer, including its fade.
        <section
          ref={workspaceRef}
          aria-labelledby="generations-heading"
          className="flex min-h-[var(--studio-h)] flex-col gap-4 pb-[var(--dock-h)] [--studio-h:calc(100dvh-3.75rem)] [--dock-h:12rem] sm:[--dock-h:14rem]"
        >
          {/* h2: every page that shows the studio has its own h1. Screen-reader only. */}
          <h2 id="generations-heading" className="sr-only">
            Generations
          </h2>

          {!SHOW_GALLERY ? null : generations.length > 0 ? (
            // Justified rows: the cards in a row share one height (about --row-h) and each
            // is as wide as its media's aspect ratio needs, so portrait cards stay short.
            <ul className="flex flex-wrap gap-2 [--row-h:96px] sm:[--row-h:128px]">
              {generations.map((g) => (
                <GenerationTile
                  key={g.id}
                  generation={g}
                  onOpen={(index) => {
                    setOpenOutput(index);
                    setOpenId(g.id);
                  }}
                  onDelete={() => remove(g)}
                  onUpscale={() => upscale(g, 0)}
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

          {SHOW_GALLERY && nextCursor !== null && (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="self-center rounded-md border border-black/10 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:border-black/25 disabled:cursor-wait disabled:opacity-60 dark:border-white/15 dark:bg-zinc-800 dark:hover:border-white/30"
            >
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          )}

          {/* After the gallery, just above the composer it describes. */}
          {preview && (
            <ComposerPreviewCards
              preview={preview}
              runs={cardRuns}
              onOpenRun={(modelId) => {
                const id = batch?.runs.find((r) => r.modelId === modelId)?.generationId;
                if (id !== undefined) void showGeneration(id);
              }}
              onDismissRun={dismissRun}
              onChange={(control, value) => composerRef.current?.setControl(control, value)}
              onModelChange={(id) => composerRef.current?.selectModel(id)}
              onMediaTypeChange={(type) => composerRef.current?.setMediaType(type)}
              onAttach={(files, slot) => composerRef.current?.attachFiles(files, slot)}
              onCompareChange={(ids) => composerRef.current?.setCompareModels(ids)}
              onCompareSettingChange={(id, control, value) => composerRef.current?.setCompareControl(id, control, value)}
            />
          )}
        </section>
      )}

      {openIndex !== -1 && (
        <GenerationViewer
          generation={generations[openIndex]}
          initialIndex={openOutput}
          position={`${openIndex + 1} / ${generations.length}`}
          onPrev={openIndex > 0 ? () => setOpenId(generations[openIndex - 1].id) : undefined}
          onNext={openIndex < generations.length - 1 ? () => setOpenId(generations[openIndex + 1].id) : undefined}
          onClose={() => setOpenId(null)}
          onDelete={() => remove(generations[openIndex])}
          deleting={deletingIds.includes(generations[openIndex].id)}
          workspaceId={workspaceId}
          userId={userId}
          onOpenInEditor={(index) => openInEditor(generations[openIndex], index)}
          openingInEditor={openingInEditor}
          onExtend={(index) => extend(generations[openIndex], index)}
          onUpscale={(index) => upscale(generations[openIndex], index)}
          onOpenSource={(id) => setOpenId(id)}
          hasSource={(id) => generations.some((g) => g.id === id)}
        />
      )}

      <VideoComposer
        ref={composerRef}
        dockRef={dockRef}
        workspaceId={workspaceId}
        signedIn={signedIn}
        onGeneration={upsert}
        trackedGenerations={generations}
        preset={preset}
        setup={setup}
        onPreview={setPreview}
        onBatch={onBatch}
      />
    </>
  );
}

/**
 * Whether the studio shows its gallery of generation cards (with its empty
 * state and "Load more"). Off for now: generations are reached from the
 * workspace sidebar, which opens them in the same viewer. Errors and the
 * composer preview still show.
 */
const SHOW_GALLERY = false;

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

/** Most images a card shows; the last cell says how many more there are. */
const CARD_MAX_CELLS = 4;

/**
 * How many images a card holds: the results, or while it's still generating,
 * as many as were asked for (they all arrive when the task finishes).
 */
function imageCountOf(g: Generation) {
  const done = g.imageUrls.length;
  if (g.status !== "processing") return done;
  const asked = (g.videoMetadata?.request as { numberResults?: unknown } | undefined)?.numberResults;
  return Math.max(done, typeof asked === "number" ? asked : 1);
}

/**
 * How a card lays out `count` images: the columns × rows (each cell at the
 * images' own ratio) whose overall shape is closest to 4:3, so two landscape
 * images stack while two portrait ones sit side by side.
 */
function cardGrid(count: number, ratio: number) {
  const cells = Math.min(count, CARD_MAX_CELLS);
  if (cells <= 1) return { count, cells: 1, cols: 1, rows: 1 };
  const layouts: [number, number][] = cells === 4 ? [[2, 2], [4, 1], [1, 4]] : [[cells, 1], [1, cells]];
  const offShape = ([cols, rows]: [number, number]) => Math.abs(Math.log((ratio * cols) / rows / (4 / 3)));
  const [cols, rows] = layouts.reduce((best, l) => (offShape(l) < offShape(best) ? l : best));
  return { count, cells, cols, rows };
}

type CardGrid = ReturnType<typeof cardGrid>;

/**
 * One gallery item in a justified row: the card, its info icon and its delete button.
 * Its flex basis and grow are proportional to the media's aspect ratio, so every card
 * in a row ends up the same height (a little over --row-h) at its own width.
 */
function GenerationTile({
  generation: g,
  onOpen,
  onDelete,
  onUpscale,
  deleting,
}: {
  generation: Generation;
  /** Opens the viewer on an output, by index. */
  onOpen: (index: number) => void;
  onDelete: () => void;
  /** Loads its (first) video into the composer's upscaler. */
  onUpscale: () => void;
  deleting: boolean;
}) {
  // The media's real width / height once it loads; until then the requested size, else 16:9.
  const [loadedRatio, setLoadedRatio] = useState<number>();
  const ratio = loadedRatio ?? requestedRatioOf(g) ?? 16 / 9;
  // Several images share the card; the card's shape is their grid's.
  const grid = cardGrid(g.mediaType === "image" ? imageCountOf(g) : 1, ratio);
  const cardRatio = (ratio * grid.cols) / grid.rows;

  return (
    <li
      className="group/card relative min-w-0 hover:z-10 focus-within:z-10"
      style={{ flex: `${cardRatio} 1 calc(var(--row-h) * ${cardRatio})` }}
    >
      <GenerationCard generation={g} ratio={cardRatio} grid={grid} onRatio={setLoadedRatio} onOpen={onOpen} />
      <GenerationInfo generation={g} />
      <GenerationDownload generation={g} />
      <GenerationUpscale generation={g} onUpscale={onUpscale} />
      {/* A sibling of the card, since a button can't sit inside another button. */}
      <button
        type="button"
        onClick={onDelete}
        disabled={deleting}
        aria-label="Delete generation"
        title="Delete"
        className="absolute top-1.5 left-1.5 z-20 flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition duration-200 outline-none group-hover/card:-translate-y-1 group-hover/card:opacity-100 hover:bg-red-600 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-wait disabled:opacity-100"
      >
        {deleting ? (
          <span className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        ) : (
          <TrashIcon className="size-3.5" />
        )}
      </button>
    </li>
  );
}

/**
 * A gallery card: just the media, at its own aspect ratio. Several images show
 * together in a grid (see {@link cardGrid}). Hovering previews a (muted) video;
 * clicking opens the viewer, on the image clicked. The details live in {@link GenerationInfo}.
 */
function GenerationCard({
  generation: g,
  ratio,
  grid,
  onRatio,
  onOpen,
}: {
  generation: Generation;
  /** Width / height of the media box. */
  ratio: number;
  /** How several images are laid out. */
  grid: CardGrid;
  /** Reports the media's (first image's) real width / height once it loads. */
  onRatio: (ratio: number) => void;
  /** Opens the viewer on an output, by index. */
  onOpen: (index: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const prompt = promptOf(g);
  const outputs = outputsOf(g);
  const [firstUrl] = outputs;
  const isImage = g.mediaType === "image";
  const processing = g.status === "processing";
  // Images go in the grid, which also holds a loading cell per image still generating.
  const showGrid = isImage && (outputs.length > 0 || (processing && grid.cells > 1));

  return (
    <button
      type="button"
      onClick={() => onOpen(0)}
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
        {showGrid ? (
          <div
            className="grid size-full gap-0.5"
            style={{
              gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: grid.cells }, (_, i) => {
              const url = outputs[i];
              const more = i === grid.cells - 1 ? grid.count - grid.cells : 0;
              return (
                <div
                  key={url ?? `pending-${i}`}
                  className="relative min-h-0 overflow-hidden"
                  // The card's button opens the first image; a click on another opens that one.
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(i);
                  }}
                >
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- generated image on Runware's CDN
                    <img
                      src={url}
                      alt=""
                      loading="lazy"
                      onLoad={
                        i === 0
                          ? (e) => {
                              const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                              if (w && h) onRatio(w / h);
                            }
                          : undefined
                      }
                      className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    // An image still generating.
                    <div className="flex size-full items-center justify-center bg-zinc-100 dark:bg-zinc-700">
                      <span className="size-5 animate-spin rounded-full border-2 border-indigo-400/30 border-t-indigo-500" />
                    </div>
                  )}
                  {more > 0 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-semibold text-white">
                      +{more}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : firstUrl ? (
          <>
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
            {/* Images all show in the card (above); several videos are only counted. */}
            {outputs.length > 1 && (
              <span className="absolute top-1.5 right-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                {outputs.length} videos
              </span>
            )}
          </>
        ) : processing ? (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400">
            <span className="size-5 animate-spin rounded-full border-2 border-indigo-400/30 border-t-indigo-500" />
            Generating…
          </div>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-red-50 p-2.5 text-center text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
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
        className="peer absolute right-1.5 bottom-1.5 z-20 flex size-7 cursor-default items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition duration-200 outline-none group-hover/card:-translate-y-1 group-hover/card:opacity-100 hover:bg-black/80 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <InfoIcon className="size-3.5" />
      </button>
      <div
        id={`generation-info-${g.id}`}
        role="tooltip"
        className="pointer-events-none invisible absolute inset-0 z-10 flex flex-col justify-end gap-1.5 overflow-hidden rounded-xl bg-zinc-950/85 p-2.5 pb-10 text-sm text-zinc-100 opacity-0 backdrop-blur-sm transition duration-200 group-hover/card:-translate-y-1 peer-hover:visible peer-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100"
      >
        {prompt && <p className="line-clamp-3 text-xs leading-4 break-words">{prompt}</p>}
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

/**
 * A download button over a gallery card, next to its info icon, for its first output.
 * Our download route serves it, since the files live where cross-origin reads are blocked.
 */
function GenerationDownload({ generation: g }: { generation: Generation }) {
  if (outputsOf(g).length === 0) return null;
  const isImage = g.mediaType === "image";
  return (
    <DownloadButton
      href={`/api/workspaces/${g.workspaceId}/generations/${g.id}/download?index=0`}
      fallbackName={`videogeneditor-${g.id}.${isImage ? "png" : "mp4"}`}
      noun={isImage ? "image" : "video"}
      size="size-7"
      className="absolute right-10 bottom-1.5 z-20 group-hover/card:-translate-y-1"
    />
  );
}

/** An Upscale button over a finished video's card, left of its download button. */
function GenerationUpscale({ generation: g, onUpscale }: { generation: Generation; onUpscale: () => void }) {
  if (g.mediaType !== "video" || g.status !== "completed" || g.videoUrls.length === 0) return null;
  return (
    <button
      type="button"
      onClick={onUpscale}
      aria-label="Upscale video"
      title="Upscale"
      className="absolute right-[4.5rem] bottom-1.5 z-20 flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition duration-200 outline-none group-hover/card:-translate-y-1 group-hover/card:opacity-100 hover:bg-black/80 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <UpscaleIcon className="size-3.5" />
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
  initialIndex,
  position,
  onPrev,
  onNext,
  onClose,
  onDelete,
  deleting,
  workspaceId,
  userId,
  onOpenInEditor,
  openingInEditor,
  onExtend,
  onUpscale,
  onOpenSource,
  hasSource,
}: {
  generation: Generation;
  /** The output shown first (the one clicked in the card). */
  initialIndex: number;
  position: string;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onDelete: () => void;
  deleting: boolean;
  workspaceId: number | null;
  userId: string | null;
  /** Opens the shown output (by index) in the video editor. */
  onOpenInEditor: (index: number) => void;
  openingInEditor: boolean;
  /** Loads the shown video (by index) into the composer to extend it. */
  onExtend: (index: number) => void;
  /** Loads the shown video (by index) into the composer's upscaler. */
  onUpscale: (index: number) => void;
  /** Shows another generation in the viewer: the one this was made from. */
  onOpenSource: (generationId: number) => void;
  /** Whether a generation is loaded in the gallery (so it can be shown). */
  hasSource: (generationId: number) => boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [videoIndex, setVideoIndex] = useState(initialIndex);
  // Back to the first video when moving to another generation.
  const [shownId, setShownId] = useState(g.id);
  if (shownId !== g.id) {
    setShownId(g.id);
    setVideoIndex(0);
  }
  const outputs = outputsOf(g);
  const isImage = g.mediaType === "image";
  const noun = isImage ? "image" : "video";
  const outputIndex = outputs[videoIndex] ? videoIndex : 0;
  const url = outputs[outputIndex];
  const prompt = promptOf(g);
  const modelName = modelNameOf(g);
  const { source, request } = g.videoMetadata ?? {};
  // Seedance and HappyWan say so; Gemini extends (rather than edits) when given a duration.
  const extended =
    request?.settings?.operation === "extend" ||
    (isGeminiExtend(g.model) && request?.duration !== undefined);
  const sourceLabel = g.videoMetadata?.taskType === "upscale" ? "Upscaled from" : extended ? "Extended from" : "Made from";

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

  const actions = (
    <div className="flex flex-wrap gap-2 max-lg:*:grow lg:flex-col lg:flex-nowrap">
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
      {!isImage && url && g.status === "completed" && (
        <button
          type="button"
          onClick={() => onUpscale(outputs.indexOf(url))}
          title="Sharpen and enlarge this video, up to 8K"
          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-white/10 px-3 py-2 text-xs font-semibold transition hover:bg-white/20"
        >
          <UpscaleIcon className="size-3.5" />
          Upscale video
        </button>
      )}
      {/* Your own editor export goes back to its project (projects are private); anything else starts a new one. */}
      {g.videoMetadata?.project && workspaceId !== null && g.createdBy !== null && g.createdBy === userId ? (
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
  );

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
            <span className="mr-auto text-sm text-zinc-400 tabular-nums">{position}</span>
            {url && !isImage && (
              <SaveVideoButton
                key={`${g.id}-${outputIndex}`}
                href={`/api/workspaces/${g.workspaceId}/generations/${g.id}/download?index=${outputIndex}`}
                name={`videogeneditor-${g.id}${outputs.length > 1 ? `-${outputIndex + 1}` : ""}`}
                url={url}
              />
            )}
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
                {g.mediaType === "image" && g.error ? g.error : "Generating…"}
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

        <aside key={g.id} className="flex max-h-[40%] shrink-0 flex-col gap-4 overflow-y-auto border-t border-white/10 p-5 text-sm lg:max-h-none lg:w-80 lg:border-t-0 lg:border-l">
          {actions}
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
                <dt className="text-zinc-500">{sourceLabel}</dt>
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
          {prompt && (
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <h2 className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Prompt</h2>
                <CopyButton text={prompt} label="Copy prompt" />
              </div>
              <p className="leading-relaxed whitespace-pre-wrap wrap-anywhere text-zinc-100">{prompt}</p>
            </div>
          )}
        </aside>
      </div>
    </dialog>
  );
}
