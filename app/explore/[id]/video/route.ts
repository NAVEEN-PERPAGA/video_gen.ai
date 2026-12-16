import { findClip } from "@/app/_seo/showcase";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const clip = await findClip((await params).id);
  if (!clip) return new Response(null, { status: 404 });
  return new Response(null, { status: 307, headers: { Location: clip.url, "Cache-Control": "no-store" } });
}
