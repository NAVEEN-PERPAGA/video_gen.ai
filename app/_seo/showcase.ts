import { cache } from "react";
import { publicApiFetchPage, type Cursor } from "@/lib/api";
import { EXPLORE_LIMIT, EXPLORE_REVALIDATE_SECONDS, type ExploreVideo } from "@/lib/explore";
import { modelPages } from "./model-pages";

export type Clip = ExploreVideo & { url: string };

export function playable(v: ExploreVideo): v is Clip {
  return v.status === "uploaded" && !!v.url && /^https?:\/\//.test(v.url);
}

export function clipModel(v: Clip) {
  return modelPages.find(m => m.id === v.model);
}

export function clipSource(v: Clip) {
  return v.urlExpiresAt ? `/explore/${v.id}/video` : v.url;
}

export function reuse(v: Clip) {
  const model = clipModel(v);
  return { pathname: "/generate", query: { prompt: v.prompt ?? "", model: model?.slug } };
}

async function page(cursor: Cursor) {
  return publicApiFetchPage<ExploreVideo>("/explore/videos", {
    cursor, limit: EXPLORE_LIMIT, revalidate: EXPLORE_REVALIDATE_SECONDS,
  });
}

export async function latest() {
  try {
    return (await page(null)).items.filter(playable);
  } catch {
    console.warn("Public gallery unavailable. Showing the prompt comparison instead.");
    return [];
  }
}

// Follow older pages for persistent watch links after a clip leaves the newest 100.
export async function* published() {
  let cursor: Cursor = null;
  const seen = new Set<Cursor>();
  while (!seen.has(cursor)) {
    seen.add(cursor);
    const result = await page(cursor);
    yield* result.items.filter(playable);
    cursor = result.nextCursor;
    if (cursor == null) return;
  }
}

export const findClip = cache(async (id: string) => {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return;
  for await (const v of published()) if (String(v.id) === id) return v;
});

// Only compare matching prompts with distinct, identified models.
export function comparison(clips: Clip[]) {
  const groups = new Map<string, Map<string, Clip>>();
  for (const v of clips) {
    const key = v.prompt?.trim();
    const model = clipModel(v);
    if (!key || !model) continue;
    const group = groups.get(key) ?? new Map<string, Clip>();
    if (!group.has(model.id)) group.set(model.id, v);
    groups.set(key, group);
  }
  const best = [...groups.values()].sort((a,b) => b.size - a.size)[0];
  return best && best.size >= 2 ? [...best.values()].slice(0,4) : [];
}
