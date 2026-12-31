import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PlainHeader } from "@/app/_seo/article";
import styles from "@/app/_seo/public.module.css";
import { isPlayable, toCard } from "@/app/explore/cards";
import { ExploreGallery } from "@/app/explore/gallery";
import { ApiError, apiFetchPage } from "@/lib/api";
import type { ExploreVideo } from "@/lib/explore";
import { ExploreUploader } from "./explore-uploader";
import { uploadModels as models } from "./model-options";
import { VideoControls } from "./video-controls";

export const metadata: Metadata = {
  title: "Upload videos",
  robots: { index: false },
};

/**
 * Where site admins upload, edit and remove the /explore videos. Who's an admin is
 * decided by the API (ADMIN_EMAILS in node_scalable): everyone else gets a
 * 404 here, and a 403 from the API if they call it directly.
 */
export default async function AdminUploadPage() {
  const videos = await loadVideos();
  const published = videos.filter(isPlayable).map((video) => ({
    ...toCard(video),
    actions: <VideoControls video={video} models={models} />,
    footer: <VideoCaption video={video} />,
  }));
  const unfinished = videos.filter((video) => !isPlayable(video));

  return (
    <>
      <PlainHeader />
      <main className={`${styles.page} w-full px-4 pt-3 pb-20 sm:px-6 sm:pt-4 lg:px-8`}>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[clamp(24rem,34%,32rem)_minmax(0,1fr)]">
          <aside aria-label="Upload video" className="min-w-0">
            <ExploreUploader models={models} />
          </aside>
          <section className="min-w-0">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">Uploaded ({published.length})</h2>
            {published.length > 0 ? (
              <ExploreGallery videos={published} inlinePreview />
            ) : (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">No published videos yet.</p>
            )}
            {unfinished.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-4 text-xl font-semibold tracking-tight">Unfinished uploads ({unfinished.length})</h2>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {unfinished.map((video) => (
                    <li key={video.id} className="group/card flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-(--line) px-4 pb-3">
                      <VideoCaption video={video} />
                      <VideoControls video={video} models={models} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </section>
        </div>
      </main>
    </>
  );
}

/** Every video, pending ones included (the API's page cap, newest first). Signed out → login; not an admin → 404. */
async function loadVideos(): Promise<ExploreVideo[]> {
  try {
    return (await apiFetchPage<ExploreVideo>("/admin/explore-videos", { limit: 100 })).items;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) redirect("/login?next=/admin/upload");
    if (err instanceof ApiError && err.status === 403) notFound();
    throw err;
  }
}

function VideoCaption({ video }: { video: ExploreVideo }) {
  return (
    <div className="mt-3 min-w-0 text-sm">
      <p className="truncate font-semibold" title={video.title}>{video.title}</p>
      <p className="mt-0.5 flex gap-1 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="truncate" title={video.fileName}>{video.fileName}</span>
        <span className="shrink-0">&middot; {(video.sizeBytes / 1_000_000).toFixed(1)} MB</span>
      </p>
    </div>
  );
}
