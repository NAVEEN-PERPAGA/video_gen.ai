import type { NextRequest } from "next/server";
import { notFound, validIds } from "@/app/api/workspaces/[workspaceId]/uploads/ids";
import { publicApiFetchPage } from "@/lib/api";
import { EXPLORE_LIMIT, EXPLORE_REVALIDATE_SECONDS, type ExploreVideo } from "@/lib/explore";

/**
 * GET /api/explore/:videoId/download
 * Streams an /explore video back as an attachment, so the browser saves it
 * instead of playing it (the files live on R2, where cross-origin reads are
 * blocked and the `download` attribute is ignored). Public, like the gallery.
 * The video is looked up in the same cached list the page shows, so this costs
 * no extra API call, and its URL comes from the API, never from the request.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/explore/[videoId]/download">) {
  const { videoId } = await ctx.params;
  if (!validIds(videoId)) return notFound();

  let video: ExploreVideo | undefined;
  try {
    const { items } = await publicApiFetchPage<ExploreVideo>("/explore/videos", {
      limit: EXPLORE_LIMIT,
      revalidate: EXPLORE_REVALIDATE_SECONDS,
    });
    video = items.find((v) => v.id === Number(videoId));
  } catch (err) {
    console.error(`Explore download lookup failed: video ${videoId}`, err);
    return Response.json({ error: { code: "API_UNREACHABLE", message: "The API server is unreachable." } }, { status: 502 });
  }
  if (!video?.url) return notFound();

  let upstream: Response;
  try {
    upstream = await fetch(video.url, { cache: "no-store", signal: request.signal });
  } catch (err) {
    console.error(`Explore download fetch failed: video ${videoId}`, err);
    upstream = new Response(null, { status: 502 });
  }
  if (!upstream.ok || !upstream.body) {
    return Response.json({ error: { code: "STORAGE_ERROR", message: "The file couldn't be fetched." } }, { status: 502 });
  }

  const name = fileNameOf(video);
  const headers = new Headers({
    "Content-Type": upstream.headers.get("content-type") ?? video.contentType,
    // An ASCII name for every browser, plus the original (UTF-8) for those that read filename*.
    "Content-Disposition": `attachment; filename="${name.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    "Cache-Control": "private, no-store",
  });
  const length = upstream.headers.get("content-length");
  if (length) headers.set("Content-Length", length);
  return new Response(upstream.body, { headers });
}

/** The admin's file name without quotes, slashes or control characters, else one from the id. */
function fileNameOf(video: ExploreVideo) {
  const clean = video.fileName.replace(/["\/\x00-\x1f\x7f]/g, "").trim();
  return clean || `videogeneditor-explore-${video.id}.mp4`;
}
