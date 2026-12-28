import styles from "@/app/_seo/public.module.css";
import Link from "next/link";
import { PlainHeader } from "@/app/_seo/article";
import { companyMetadata } from "@/app/_seo/company-page";
import { modelPages } from "@/app/_seo/model-pages";
import { Paragraphs, Section } from "@/app/_seo/sections";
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
      <main className={styles.page}>
        <div className={styles.shell}>
          <header className="mb-10 flex flex-col-reverse items-start justify-between gap-6 sm:flex-row-reverse sm:items-center">
            <Link
              href="/generate"
              className={`${styles.action} shrink-0 gap-2`}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="size-4">
                <path d="M10 1.5l1.9 4.6 4.6 1.9-4.6 1.9L10 14.5l-1.9-4.6L3.5 8l4.6-1.9L10 1.5zM16 13l.9 2.1L19 16l-2.1.9L16 19l-.9-2.1L13 16l2.1-.9L16 13z" />
              </svg>
              Make your own video
            </Link>
            <h1 className={styles.title}>Explore <span>AI videos</span></h1>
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

          <div className="mt-14 border-t border-(--line) pt-10">
            <Section split title="How to adapt an AI video prompt">
              <Paragraphs items={[
                "Open a clip and look for three things in its prompt. What moves first? Where is the camera? What changes by the final frame? Keep two of those choices and change the third. A low camera following a running animal can also follow a toy train through a model town.",
                "Try your version in [text to video](/text-to-video). To use your own character design, start with [a reference image](/image-to-video) and keep the movement instructions from the example.",
              ]} />
            </Section>
          </div>
        </div>
      </main>
      <SiteFooter wide className="pb-12" />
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
