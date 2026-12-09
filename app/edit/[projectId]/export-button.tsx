"use client";

import { canRenderMediaOnWeb, renderMediaOnWeb } from "@remotion/web-renderer";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  completeRender,
  failRender,
  getRenderUploadTarget,
  type RenderFailReason,
  type RenderOutputType,
  reportRenderProgress,
  startRender,
} from "@/app/edit/actions";
import { DownloadIcon, XIcon } from "@/app/generate/icons";
import { COMPOSITION_ID, EditorComposition } from "@/lib/editor/composition";
import { ASPECTS, type Aspect, durationInFrames, FPS } from "@/lib/editor/timeline";
import { useDismiss } from "@/lib/use-dismiss";

/**
 * How often the export's progress is reported to the API. Each report keeps
 * the export alive: one that stops reporting for 2 minutes (the tab was
 * closed) is failed by the server.
 */
const REPORT_MS = 20_000;

/** Remotion license key for the web renderer (https://remotion.dev/license). Unset: Remotion logs a warning. */
const REMOTION_LICENSE_KEY = process.env.NEXT_PUBLIC_REMOTION_LICENSE_KEY || null;

/** Output formats, best first: H.264 MP4 plays everywhere; WebM is the fallback where H.264 can't be encoded. */
const FORMATS = [
  { container: "mp4", videoCodec: "h264", contentType: "video/mp4" },
  { container: "webm", videoCodec: "vp8", contentType: "video/webm" },
] as const satisfies readonly { container: string; videoCodec: string; contentType: RenderOutputType }[];
type Format = (typeof FORMATS)[number];

/** The first format this browser can encode at this size, or null if it can't export at all. */
async function pickFormat(width: number, height: number): Promise<Format | null> {
  for (const format of FORMATS) {
    try {
      const check = await canRenderMediaOnWeb({
        container: format.container,
        videoCodec: format.videoCodec,
        width,
        height,
      });
      if (check.canRender) return format;
    } catch {
      // Treat a failed check like an unsupported format.
    }
  }
  return null;
}

/** What the user is told for each way an export can fail here (the API stores the same reasons). */
const FAILURE_MESSAGES: Record<RenderFailReason, string> = {
  cancelled: "Export cancelled.",
  unsupported: "This browser can't export videos. Try the latest Chrome or Edge.",
  media: "Some media in this project couldn't be loaded. Replace those clips and try again.",
  error: "Exporting failed. Try again.",
};

/** A render error that looks like media failing to load (CORS, network, a broken file) rather than a bug. */
function looksLikeMediaError(err: unknown): boolean {
  const message = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return /fetch|cors|network|load|decode|media|src/i.test(message);
}

/** Why a running export was aborted here. */
type AbortReason = "cancelled" | "ended" | "unmounted";

type State =
  | { phase: "idle" }
  | { phase: "starting" }
  | { phase: "rendering"; progress: number }
  | { phase: "uploading" }
  | { phase: "saving" }
  | { phase: "done"; video?: string }
  | { phase: "failed"; message: string };

/** The export in progress: what's needed to report on it, stop it, or fail it. */
interface Running {
  renderId: number;
  abort: AbortController;
  /** Latest progress, 0 to 1, for the next report. */
  progress: number;
  /** Set once the export has ended (or the API says it has), so it isn't failed twice. */
  ended: boolean;
}

/**
 * Exports the project to video IN THE BROWSER: saves it (`flush`), starts
 * an export on the API (which returns the saved timeline and its media
 * URLs), renders it with Remotion's web renderer on this device, uploads
 * the file straight to storage and records it. The API never renders, so
 * exports cost the server nothing. The finished video is also a
 * generation, so it shows up in the studio's gallery.
 *
 * The tab must stay open until it's done: closing it stops the export (the
 * server fails it once progress reports stop).
 */
export function ExportButton({
  workspaceId,
  projectId,
  aspect,
  disabled,
  flush,
}: {
  workspaceId: number;
  projectId: number;
  /** The project's aspect, to check this browser can encode that size before starting. */
  aspect: Aspect;
  disabled: boolean;
  /** Saves pending changes; false if that failed. */
  flush: () => Promise<boolean>;
}) {
  const [state, setState] = useState<State>({ phase: "idle" });
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const runningRef = useRef<Running | null>(null);
  useDismiss(rootRef, open, useCallback(() => setOpen(false), []));

  const busy =
    state.phase === "starting" || state.phase === "rendering" || state.phase === "uploading" || state.phase === "saving";

  /** Ends the running export on the API as failed (once), unless it already ended. */
  const giveUp = useCallback(
    async (running: Running, reason: RenderFailReason) => {
      if (running.ended) return;
      running.ended = true;
      await failRender(workspaceId, running.renderId, reason);
    },
    [workspaceId],
  );

  // While exporting: report progress regularly (it keeps the export alive),
  // and warn before the tab is closed.
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(async () => {
      const running = runningRef.current;
      if (!running || running.ended) return;
      const result = await reportRenderProgress(workspaceId, running.renderId, running.progress);
      // The server ended it (e.g. it went quiet too long): stop rendering.
      if (result.error !== undefined && result.ended) {
        running.ended = true;
        running.abort.abort("ended" satisfies AbortReason);
      }
    }, REPORT_MS);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(timer);
      window.removeEventListener("beforeunload", warn);
    };
  }, [busy, workspaceId]);

  // Leaving the editor stops the export: nothing would finish it.
  useEffect(
    () => () => {
      const running = runningRef.current;
      if (!running || running.ended) return;
      running.abort.abort("unmounted" satisfies AbortReason);
      void giveUp(running, "cancelled");
    },
    [giveUp],
  );

  const fail = useCallback((message: string) => {
    runningRef.current = null;
    setState({ phase: "failed", message });
    setOpen(true);
  }, []);

  async function start() {
    setOpen(true);
    setState({ phase: "starting" });

    const { width, height } = ASPECTS[aspect];
    const format = await pickFormat(width, height);
    if (!format) return fail(FAILURE_MESSAGES.unsupported);

    if (!(await flush())) {
      return fail("The project couldn't be saved, so it wasn't exported. Try again.");
    }
    const started = await startRender(workspaceId, projectId);
    if (started.error !== undefined) return fail(started.error);
    const { render, timeline, sources } = started.job;

    const running: Running = { renderId: render.id, abort: new AbortController(), progress: 0, ended: false };
    runningRef.current = running;
    const { signal } = running.abort;
    const abortMessage = () =>
      (signal.reason as AbortReason) === "ended"
        ? "The export stopped because progress couldn't be reported. Try again."
        : FAILURE_MESSAGES.cancelled;
    setState({ phase: "rendering", progress: 0 });

    // 1. Render on this device.
    let blob: Blob;
    try {
      const size = ASPECTS[timeline.aspect];
      let shownPercent = -1;
      const result = await renderMediaOnWeb({
        composition: {
          component: EditorComposition,
          id: COMPOSITION_ID,
          width: size.width,
          height: size.height,
          fps: FPS,
          durationInFrames: durationInFrames(timeline),
          defaultProps: { timeline, sources },
        },
        inputProps: { timeline, sources },
        container: format.container,
        videoCodec: format.videoCodec,
        signal,
        licenseKey: REMOTION_LICENSE_KEY,
        onProgress: ({ progress }) => {
          running.progress = Math.min(Math.max(progress, 0), 1);
          // Re-render the button only when the shown percentage changes.
          const percent = Math.floor(running.progress * 100);
          if (percent !== shownPercent) {
            shownPercent = percent;
            setState({ phase: "rendering", progress: running.progress });
          }
        },
      });
      blob = await result.getBlob();
    } catch (err) {
      if (signal.aborted) {
        await giveUp(running, "cancelled");
        return fail(abortMessage());
      }
      console.error("Export render failed", err);
      const reason = looksLikeMediaError(err) ? "media" : "error";
      await giveUp(running, reason);
      return fail(FAILURE_MESSAGES[reason]);
    }

    // 2. Upload straight to storage.
    setState({ phase: "uploading" });
    const upload = await getRenderUploadTarget(workspaceId, render.id, format.contentType, blob.size);
    if (upload.error !== undefined) {
      if (upload.ended) running.ended = true;
      await giveUp(running, "error");
      return fail(upload.error);
    }
    try {
      const res = await fetch(upload.target.url, {
        method: upload.target.method,
        headers: upload.target.headers,
        body: blob,
        signal,
      });
      if (!res.ok) throw new Error(`Storage answered ${res.status}`);
    } catch (err) {
      if (signal.aborted) {
        await giveUp(running, "cancelled");
        return fail(abortMessage());
      }
      console.error("Export upload failed", err);
      await giveUp(running, "error");
      return fail("The video couldn't be uploaded. Check your connection and try again.");
    }

    // 3. Record it.
    setState({ phase: "saving" });
    const completed = await completeRender(workspaceId, render.id);
    if (completed.error !== undefined) {
      if (completed.ended) running.ended = true;
      await giveUp(running, "error");
      return fail(completed.error);
    }
    running.ended = true;
    runningRef.current = null;
    setState({ phase: "done", video: completed.video });
    setOpen(true);
  }

  function cancel() {
    runningRef.current?.abort.abort("cancelled" satisfies AbortReason);
  }

  const progress = state.phase === "rendering" ? state.progress : 0;
  const label =
    state.phase === "starting"
      ? "Starting…"
      : state.phase === "rendering"
        ? `Exporting ${Math.round(progress * 100)}%`
        : state.phase === "uploading"
          ? "Uploading…"
          : state.phase === "saving"
            ? "Saving…"
            : "Export";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={busy || state.phase === "done" || state.phase === "failed" ? () => setOpen((o) => !o) : start}
        disabled={disabled && !busy && state.phase === "idle"}
        className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-indigo-500 px-3 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <DownloadIcon className="size-4" />
        {label}
      </button>

      {open && state.phase !== "idle" && (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-lg border border-white/10 bg-zinc-900 p-4 text-sm shadow-xl">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="absolute top-2 right-2 flex size-6 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-white/10"
          >
            <XIcon className="size-4" />
          </button>
          {busy && (
            <>
              <p className="font-medium">
                {state.phase === "rendering"
                  ? "Rendering your video"
                  : state.phase === "uploading"
                    ? "Uploading your video"
                    : state.phase === "saving"
                      ? "Saving your video"
                      : "Getting ready"}
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded bg-white/10">
                <div
                  className="h-full bg-indigo-400 transition-[width] duration-500"
                  style={{
                    width: `${state.phase === "uploading" || state.phase === "saving" ? 100 : Math.round(progress * 100)}%`,
                  }}
                />
              </div>
              <p className="mt-3 text-xs text-zinc-400">
                Your video is being made on this device. Keep this tab open until it&apos;s done. You can keep editing,
                but changes made now aren&apos;t in this export.
              </p>
              {(state.phase === "rendering" || state.phase === "uploading") && (
                <button
                  type="button"
                  onClick={cancel}
                  className="mt-3 w-full cursor-pointer rounded-md px-3 py-2 text-xs text-zinc-400 hover:bg-white/5 hover:text-white"
                >
                  Cancel export
                </button>
              )}
            </>
          )}
          {state.phase === "done" && (
            <>
              <p className="font-medium">Your video is ready</p>
              <div className="mt-3 flex flex-col gap-2">
                {state.video && (
                  <a
                    href={state.video}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md bg-indigo-500 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-indigo-400"
                  >
                    Open the video
                  </a>
                )}
                <Link
                  href={{ pathname: "/generate", query: { workspace: workspaceId } }}
                  className="rounded-md bg-white/10 px-3 py-2 text-center text-xs font-medium hover:bg-white/15"
                >
                  See it in the studio
                </Link>
                <button
                  type="button"
                  onClick={start}
                  className="cursor-pointer rounded-md px-3 py-2 text-xs text-zinc-400 hover:bg-white/5 hover:text-white"
                >
                  Export again
                </button>
              </div>
            </>
          )}
          {state.phase === "failed" && (
            <>
              <p className="font-medium text-red-300">Export failed</p>
              <p className="mt-2 text-xs text-zinc-300">{state.message}</p>
              <button
                type="button"
                onClick={start}
                disabled={disabled}
                className="mt-3 w-full cursor-pointer rounded-md bg-white/10 px-3 py-2 text-xs font-medium hover:bg-white/15 disabled:opacity-40"
              >
                Try again
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
