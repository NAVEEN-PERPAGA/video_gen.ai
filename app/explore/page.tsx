import Link from "next/link";
import { PlainHeader } from "@/app/_seo/article";
import { companyMetadata } from "@/app/_seo/company-page";
import { modelPages } from "@/app/_seo/model-pages";
import { SiteFooter } from "@/app/site-footer";
import { publicApiFetchPage } from "@/lib/api";
import { EXPLORE_LIMIT, EXPLORE_REVALIDATE_SECONDS, type ExploreVideo } from "@/lib/explore";
import { getModel } from "@/lib/runware/models";
import { SITE_NAME } from "@/lib/site";
import { ExploreAdminProvider } from "./admin-controls";
import { type ExploreCard, ExploreGallery } from "./gallery";

export const metadata = companyMetadata(
  "/explore",
  "Explore AI Videos",
  `AI videos made with ${SITE_NAME}: browse what the latest video models can do, with the prompt and model behind each clip.`,
);

/** EXPLORE_REVALIDATE_SECONDS; segment config must be a literal. */
export const revalidate = 600;

/** The public gallery of videos uploaded by site admins (managed at /admin/upload). */
export default async function ExplorePage() {
  let videos: ExploreVideo[] | null;
  try {
    videos = (await publicApiFetchPage<ExploreVideo>("/explore/videos", { limit: EXPLORE_LIMIT, revalidate: EXPLORE_REVALIDATE_SECONDS })).items;
  } catch (err) {
    console.error("Could not load the explore videos", err);
    videos = null;
  }

  return (
    <>
      <PlainHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 pt-12 pb-20">
        <header className="flex flex-col items-start gap-5">
          <Link
            href="/generate"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:from-indigo-500 hover:to-violet-500 hover:shadow-indigo-600/35 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:focus-visible:ring-offset-zinc-950"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="size-4">
              <path d="M10 1.5l1.9 4.6 4.6 1.9-4.6 1.9L10 14.5l-1.9-4.6L3.5 8l4.6-1.9L10 1.5zM16 13l.9 2.1L19 16l-2.1.9L16 19l-.9-2.1L13 16l2.1-.9L16 13z" />
            </svg>
            Make your own video
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Explore AI videos</h1>
        </header>

        {videos === null ? (
          <p className="text-zinc-600 dark:text-zinc-400">The videos couldn&apos;t be loaded. Please try again shortly.</p>
        ) : videos.length === 0 ? (
          <p className="text-zinc-600 dark:text-zinc-400">No videos yet. Check back soon.</p>
        ) : (
          <ExploreAdminProvider>
            <ExploreGallery
              videos={videos.filter((v): v is ExploreVideo & { url: string } => v.url !== null).map(toCard)}
            />
          </ExploreAdminProvider>
        )}
      </main>
      <SiteFooter className="pb-12" />
    </>
  );
}

/** A video as the gallery shows it, with its model named here so the browser needn't load the model registry. */
function toCard(video: ExploreVideo & { url: string }): ExploreCard {
  const page = video.model ? modelPages.find((p) => p.id === video.model) : undefined;
  return {
    id: video.id,
    title: video.title,
    description: video.description,
    prompt: video.prompt,
    url: video.url,
    modelName: page?.name ?? (video.model ? (getModel(video.model)?.name ?? video.model) : null),
    modelSlug: page?.slug ?? null,
  };
}
