import type { NextRequest } from "next/server";
import { notFound, validIds } from "@/app/api/workspaces/[workspaceId]/uploads/ids";
import type { Generation } from "@/app/generate/actions";
import { ApiError, apiFetch } from "@/lib/api";

/**
 * GET /api/workspaces/:workspaceId/generations/:generationId/download?index=0
 * Streams one of a generation's outputs back as an attachment, so the browser
 * saves it instead of playing it. The files live on R2 or Runware's CDN, where
 * cross-origin reads are blocked and the `download` attribute is ignored, so
 * they come through here. The URL is taken from the API's own answer (which
 * also checks the caller may see the generation), never from the request.
 */
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/workspaces/[workspaceId]/generations/[generationId]/download">,
) {
  const { workspaceId, generationId } = await ctx.params;
  const index = Number(request.nextUrl.searchParams.get("index") ?? "0");
  if (!validIds(workspaceId, generationId) || !Number.isInteger(index) || index < 0) return notFound();

  let generation: Generation;
  try {
    generation = await apiFetch<Generation>(`/workspaces/${workspaceId}/generations/${generationId}`);
  } catch (err) {
    if (err instanceof ApiError) {
      return Response.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    console.error(`Download lookup failed: generation ${generationId}`, err);
    return Response.json({ error: { code: "API_UNREACHABLE", message: "The API server is unreachable." } }, { status: 502 });
  }

  const isImage = generation.mediaType === "image";
  const url = (isImage ? generation.imageUrls : generation.videoUrls)[index];
  if (!url) return notFound();

  let upstream: Response;
  try {
    upstream = await fetch(url, { cache: "no-store", signal: request.signal });
  } catch (err) {
    console.error(`Download fetch failed: generation ${generationId}`, err);
    upstream = new Response(null, { status: 502 });
  }
  if (!upstream.ok || !upstream.body) {
    return Response.json({ error: { code: "STORAGE_ERROR", message: "The file couldn't be fetched." } }, { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") ?? (isImage ? "image/png" : "video/mp4");
  const headers = new Headers({
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${fileNameOf(generation, index, url, contentType)}"`,
    "Cache-Control": "private, no-store",
  });
  const length = upstream.headers.get("content-length");
  if (length) headers.set("Content-Length", length);
  return new Response(upstream.body, { headers });
}

/** e.g. `videogeneditor-123.mp4`, or `videogeneditor-123-2.png` for the second of several results. */
function fileNameOf(g: Generation, index: number, url: string, contentType: string) {
  const fromUrl = /\.([a-z0-9]{2,5})$/i.exec(new URL(url).pathname)?.[1];
  const fromType = contentType.split(";")[0].split("/")[1]?.replace(/[^a-z0-9]/gi, "");
  const ext = (fromUrl ?? fromType ?? (g.mediaType === "image" ? "png" : "mp4")).toLowerCase();
  const count = (g.mediaType === "image" ? g.imageUrls : g.videoUrls).length;
  return `videogeneditor-${g.id}${count > 1 ? `-${index + 1}` : ""}.${ext}`;
}
