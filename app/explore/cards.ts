import { modelPages } from "@/app/_seo/model-pages";
import type { ExploreVideo } from "@/lib/explore";
import { getModel } from "@/lib/runware/models";
import type { ExploreCard } from "./gallery";

export function isPlayable(video: ExploreVideo): video is ExploreVideo & { url: string } {
  return video.status === "uploaded" && !!video.url;
}

/** A video as the gallery shows it, with its model named here so the browser needn't load the model registry. */
export function toCard(video: ExploreVideo & { url: string }): ExploreCard {
  const page = video.model ? modelPages.find((p) => p.id === video.model) : undefined;
  return {
    id: video.id,
    title: video.title,
    description: video.description,
    prompt: video.prompt,
    url: video.url,
    thumbnailUrl: video.thumbnailUrl,
    modelName: page?.name ?? (video.model ? (getModel(video.model)?.name ?? video.model) : null),
    modelSlug: page?.slug ?? null,
  };
}
