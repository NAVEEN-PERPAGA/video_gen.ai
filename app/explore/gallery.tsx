"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { CopyButton } from "@/app/generate/copy-button";
import { DownloadButton } from "@/app/generate/download-button";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  InfoIcon,
  SparklesIcon,
  XIcon,
} from "@/app/generate/icons";

/** A video on /explore as the gallery shows it: its details, with the model already named on the server. */
export interface ExploreCard {
  id: number;
  title: string;
  description: string | null;
  prompt: string | null;
  url: string;
  thumbnailUrl?: string | null;
  /** The model's display name, if the admin gave one. */
  modelName: string | null;
  /** The model's /models page slug, when it has one. */
  modelSlug: string | null;
  actions?: ReactNode;
  footer?: ReactNode;
}

/** Reserve portrait preview slots before any video metadata arrives. */
export function ExploreGallery({ videos, inlinePreview = false }: { videos: ExploreCard[]; inlinePreview?: boolean }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const openIndex = videos.findIndex((v) => v.id === openId);

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] lg:gap-5">
        {videos.map((v) => (
          <li key={v.id} className="min-w-0">
            <ExploreTile video={v} onOpen={inlinePreview ? () => setOpenId(v.id) : undefined} />
            {v.footer}
          </li>
        ))}
      </ul>

      {openIndex !== -1 && (
        <ExploreViewer
          video={videos[openIndex]}
          position={`${openIndex + 1} / ${videos.length}`}
          onPrev={openIndex > 0 ? () => setOpenId(videos[openIndex - 1].id) : undefined}
          onNext={openIndex < videos.length - 1 ? () => setOpenId(videos[openIndex + 1].id) : undefined}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}

/**
 * One gallery item: the card, and over it on hover an info overlay, download,
 * copy-prompt and try-this-prompt buttons.
 */
function ExploreTile({ video: v, onOpen }: { video: ExploreCard; onOpen?: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  function stopPreview() {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = 0.1;
  }

  return (
    <div className="group/card @container/tile relative aspect-[9/16] w-full min-w-0 hover:z-10 focus-within:z-10">
      <Link
        href={`/explore/${v.id}`}
        prefetch={false}
        scroll={false}
        onNavigate={(event) => {
          stopPreview();
          if (onOpen) {
            event.preventDefault();
            onOpen();
          }
        }}
        onMouseEnter={() => videoRef.current?.play().catch(() => {})}
        onMouseLeave={stopPreview}
        aria-label={`Watch ${v.title}`}
        className="absolute inset-0 size-full cursor-pointer overflow-hidden rounded-2xl bg-black shadow-md shadow-indigo-950/10 motion-safe:transition-shadow duration-200 outline-none hover:shadow-xl hover:shadow-indigo-500/10 focus-visible:ring-2 focus-visible:ring-indigo-500/50"
      >
        <video
          ref={videoRef}
          // #t=0.1 makes Safari show the first frame when there is no poster.
          src={`${v.url}#t=0.1`}
          poster={v.thumbnailUrl || undefined}
          muted
          loop
          playsInline
          preload={v.thumbnailUrl ? "none" : "metadata"}
          className="block size-full object-contain"
        />
        <span className="sr-only">{v.title}</span>
      </Link>
      {v.actions && <div className="absolute top-2 right-2 z-20">{v.actions}</div>}
      <ExploreInfo video={v} />
      {/* The other hover buttons, left of the info icon; they wrap upward on narrow cards. */}
      <div className="pointer-events-none absolute right-12 bottom-2 left-2 z-20 flex flex-row-reverse flex-wrap-reverse items-center gap-2">
        <DownloadButton
          href={`/api/explore/${v.id}/download`}
          fallbackName={`videogeneditor-explore-${v.id}.mp4`}
          noun="video"
          className="pointer-events-auto relative"
        />
        {v.prompt && <CardCopyButton text={v.prompt} />}
        {v.prompt && (
          <Link
            href={tryHrefOf(v)}
            className={`${hoverButton} pointer-events-auto h-8 max-w-full gap-1.5 bg-indigo-500/90 px-3 text-xs font-semibold hover:bg-indigo-500`}
          >
            <SparklesIcon className="size-3.5 shrink-0" />
            <span className="truncate">Try this prompt</span>
          </Link>
        )}
      </div>
    </div>
  );
}

/** Shared look of the buttons over a card: hidden until the card is hovered or the button focused. */
const hoverButton =
  "flex shrink-0 cursor-pointer items-center justify-center rounded-full text-white opacity-0 backdrop-blur transition duration-200 outline-none group-hover/card:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60";

/** /generate with the video's model (when it has a page) and prompt filled in. */
function tryHrefOf(v: ExploreCard) {
  return `/generate?${new URLSearchParams({
    ...(v.modelSlug && { model: v.modelSlug }),
    ...(v.prompt && { prompt: v.prompt }),
  })}`;
}

/** Copies the prompt from a card, then shows a tick for a moment. */
function CardCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(text).then(
          () => setCopied(true),
          () => {}, // Clipboard blocked (insecure origin or denied permission): nothing to show.
        )
      }
      aria-label={copied ? "Prompt copied" : "Copy prompt"}
      title={copied ? "Copied" : "Copy prompt"}
      className={`${hoverButton} pointer-events-auto size-8 ${copied ? "bg-emerald-600 opacity-100" : "bg-black/60 hover:bg-black/80"}`}
    >
      {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
    </button>
  );
}

/**
 * An info icon over a card; hovering (or focusing) it lays the title, prompt and
 * model over the card. It sits outside the link so it never opens the viewer.
 */
function ExploreInfo({ video: v }: { video: ExploreCard }) {
  return (
    <>
      <button
        type="button"
        aria-label="Video details"
        aria-describedby={`explore-info-${v.id}`}
        className="peer absolute right-2 bottom-2 z-20 flex size-8 cursor-default items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition duration-200 outline-none group-hover/card:opacity-100 hover:bg-black/80 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <InfoIcon className="size-4" />
      </button>
      <div
        id={`explore-info-${v.id}`}
        role="tooltip"
        className="pointer-events-none invisible absolute inset-0 z-10 flex flex-col justify-end gap-1.5 overflow-hidden rounded-2xl bg-zinc-950/85 p-3 pb-12 text-sm text-zinc-100 opacity-0 backdrop-blur-sm transition duration-200 peer-hover:visible peer-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100"
      >
        <h2 className="line-clamp-2 text-sm font-medium">{v.title}</h2>
        {v.prompt && <p className="line-clamp-4 text-xs leading-4 break-words text-zinc-300">{v.prompt}</p>}
        {v.modelName && <p className="text-xs font-medium text-zinc-400">{v.modelName}</p>}
      </div>
    </>
  );
}

const viewerButton =
  "flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white outline-none transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/50";

/** Keep a single history entry for the viewer so Back always returns to the grid. */
export function RoutedViewer({ video, position, prev, next }: {
  video: ExploreCard;
  position: string;
  prev?: number;
  next?: number;
}) {
  const router = useRouter();
  const show = (id: number) => router.replace(`/explore/${id}`, { scroll: false });
  return (
    <ExploreViewer
      video={video}
      position={position}
      onPrev={prev === undefined ? undefined : () => show(prev)}
      onNext={next === undefined ? undefined : () => show(next)}
      onClose={() => router.back()}
    />
  );
}

/**
 * A video filling the window, with its title, prompt and model. A modal <dialog>,
 * so Escape closes it and focus stays inside; the arrow keys move between videos.
 */
function ExploreViewer({
  video: v,
  position,
  onPrev,
  onNext,
  onClose,
}: {
  video: ExploreCard;
  position: string;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tryHref = tryHrefOf(v);

  useEffect(() => {
    dialogRef.current?.showModal();
    // Lock scrolling without giving the grid the scrollbar's width.
    const root = document.documentElement;
    const { scrollbarGutter } = root.style;
    if (root.clientWidth < window.innerWidth) root.style.scrollbarGutter = "stable";
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      root.style.scrollbarGutter = scrollbarGutter;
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
      aria-label={v.title}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none bg-zinc-950 p-0 text-zinc-100 backdrop:bg-black/80"
    >
      <div className="flex size-full flex-col lg:flex-row">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center gap-1.5 p-2 sm:gap-3 sm:p-3">
            <span className="mr-auto text-xs whitespace-nowrap text-zinc-400 tabular-nums max-[380px]:sr-only sm:text-sm">
              {position}
            </span>
            <Link
              href={tryHref}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-indigo-500 px-2 text-xs font-semibold text-white transition hover:bg-indigo-400 min-[380px]:px-3"
            >
              <SparklesIcon className="size-4 shrink-0" />
              {v.prompt ? "Try this prompt" : "Make your own video"}
            </Link>
            {v.prompt && (
              <div className="[&>button]:min-h-10 [&>button]:rounded-full [&>button]:bg-white/10 [&>button]:text-white [&>button:hover]:bg-white/20 min-[380px]:[&>button]:px-2.5">
                <CopyButton text={v.prompt} label="Copy prompt" />
              </div>
            )}
            <a
              href={v.url}
              target="_blank"
              rel="noreferrer"
              aria-label="Open video in new tab"
              title="Open video in new tab"
              className="ml-auto flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium transition hover:bg-white/20 min-[380px]:ml-0"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 4h6v6M20 4 10 14M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4" />
              </svg>
              <span className="hidden sm:inline">Open video in new tab</span>
            </a>
            <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close" className={viewerButton}>
              <XIcon className="size-5" />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-3 sm:px-16">
            <video
              key={v.url}
              src={v.url}
              controls
              autoPlay
              loop
              playsInline
              className="max-h-full max-w-full rounded-lg bg-black"
            />
            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous video"
                className={`${viewerButton} absolute top-1/2 left-3 -translate-y-1/2`}
              >
                <ChevronLeftIcon className="size-5" />
              </button>
            )}
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                aria-label="Next video"
                className={`${viewerButton} absolute top-1/2 right-3 -translate-y-1/2`}
              >
                <ChevronRightIcon className="size-5" />
              </button>
            )}
          </div>
        </div>

        <aside className="flex max-h-[40%] shrink-0 flex-col gap-5 overflow-y-auto border-t border-white/10 bg-zinc-900 p-6 text-sm lg:max-h-none lg:w-[24rem] lg:border-t-0 lg:border-l">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-xl font-semibold tracking-tight">{v.title}</h2>
            {v.description && <p className="leading-relaxed text-zinc-300">{v.description}</p>}
          </div>
          {v.prompt && (
            <div>
              <h3 className="mb-1 text-xs font-medium tracking-wide text-zinc-500 uppercase">Prompt</h3>
              <p className="leading-relaxed whitespace-pre-wrap text-zinc-100">{v.prompt}</p>
            </div>
          )}
          {v.modelName && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
              <dt className="text-zinc-500">Model</dt>
              <dd>
                {v.modelSlug ? (
                  <Link href={`/models/${v.modelSlug}`} className="text-indigo-300 underline-offset-2 hover:underline">
                    {v.modelName}
                  </Link>
                ) : (
                  v.modelName
                )}
              </dd>
            </dl>
          )}
        </aside>
      </div>
    </dialog>
  );
}
