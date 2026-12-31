import { notFound } from "next/navigation";
import { findClip, latest } from "@/app/_seo/showcase";
import { toCard } from "../../cards";
import { RoutedViewer } from "../../gallery";

export default async function VideoOverlay({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const videos = await latest();
  const index = videos.findIndex((video) => String(video.id) === id);
  // An older gallery tab may link to a clip beyond the current first page.
  const video = videos[index] ?? await findClip(id);
  if (!video) notFound();

  return (
    <RoutedViewer
      video={toCard(video)}
      position={index < 0 ? "" : `${index + 1} / ${videos.length}`}
      prev={videos[index - 1]?.id}
      next={index < 0 ? undefined : videos[index + 1]?.id}
    />
  );
}
