import styles from "@/app/_seo/public.module.css";
import Link from "next/link";
import { PlainHeader } from "@/app/_seo/article";
import { companyMetadata } from "@/app/_seo/company-page";
import { SiteFooter } from "@/app/site-footer";
import { publicApiFetchPage } from "@/lib/api";
import { EXPLORE_LIMIT, EXPLORE_REVALIDATE_SECONDS, type ExploreVideo } from "@/lib/explore";
import { SITE_NAME } from "@/lib/site";
import { isPlayable, toCard } from "./cards";
import { type ExploreCard, ExploreGallery } from "./gallery";

export const metadata = companyMetadata(
  "/explore",
  "Explore AI Videos",
  `AI videos made with ${SITE_NAME}: browse what the latest video models can do, with the prompt and model behind each clip.`,
);

/** EXPLORE_REVALIDATE_SECONDS; segment config must be a literal. */
export const revalidate = 600;

export default async function ExplorePage() {
  let videos: ExploreCard[] | null;
  try {
    const { items } = await publicApiFetchPage<ExploreVideo>("/explore/videos", {
      limit: EXPLORE_LIMIT,
      revalidate: EXPLORE_REVALIDATE_SECONDS,
    });
    videos = items.filter(isPlayable).map(toCard);
  } catch (err) {
    console.error("Could not load the explore videos", err);
    videos = null;
  }

  return (
    <>
      <PlainHeader />
      <main className={styles.page}>
        <div className="w-full px-4 pt-3 pb-20 sm:px-6 sm:pt-4 lg:px-8">
          <header className="mb-4 flex flex-col items-start justify-between gap-3 sm:mb-5 sm:flex-row sm:items-center">
            <h1 className={styles.title}>Explore <span>AI videos</span></h1>
            <Link
              href="/generate"
              className={`${styles.action} shrink-0 gap-2`}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="size-4">
                <path d="M10 1.5l1.9 4.6 4.6 1.9-4.6 1.9L10 14.5l-1.9-4.6L3.5 8l4.6-1.9L10 1.5zM16 13l.9 2.1L19 16l-2.1.9L16 19l-.9-2.1L13 16l2.1-.9L16 13z" />
              </svg>
              Make your own video
            </Link>
          </header>

          {videos === null ? (
            <p className="text-zinc-600 dark:text-zinc-400">The videos couldn&apos;t be loaded. Please try again shortly.</p>
          ) : videos.length === 0 ? (
            <p className="text-zinc-600 dark:text-zinc-400">No videos yet. Check back soon.</p>
          ) : (
            <ExploreGallery videos={videos} />
          )}
        </div>
      </main>
      <SiteFooter wide className="pb-12" />
    </>
  );
}
