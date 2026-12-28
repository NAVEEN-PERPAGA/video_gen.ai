import styles from "@/app/_seo/public.module.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlainHeader } from "@/app/_seo/article";
import { RichText } from "@/app/_seo/rich-text";
import { JsonLd } from "@/app/_seo/json-ld";
import { clipModel, clipSource, findClip, reuse } from "@/app/_seo/showcase";
import { SiteFooter } from "@/app/site-footer";
import { absoluteUrl } from "@/lib/site";

// Editorial notes belong to the featured prompts. Other uploads keep their own descriptions.
const promptNotes = new Map([
  ["Plants making food animation", {
    heading: "How to plan an educational animation",
    body: "Break the explanation into a sequence the viewer can follow. Start with sunlight reaching a leaf, move closer to show the leaf surface, then pause on a clean frame for your labels. Add the labels in the [timeline editor](/edit) so you can check each term before exporting.",
  }],
  ["gigantic dog on beach", {
    heading: "How to show the size of a giant animal",
    body: "Keep a familiar object in view from the first frame. A lighthouse beside the dog gives the viewer a scale reference before the ball moves. For another [cinematic shot](/cinematic-ai-video-generator), lower the camera to the sand and let the ball roll past the lens while the lighthouse stays in the distance.",
  }],
  ["Jellyfish over the city", {
    heading: "How to make a floating subject feel part of a scene",
    body: "Give the glow a surface to fall on. Try asking for a faint reflection to drift across the harbour in time with the jellyfish. Keep the skyline steady and let one tentacle pass behind a rooftop. Those details help establish distance in a [text to video scene](/text-to-video).",
  }],
  ["The Lion Who Guards the City", {
    heading: "How to add motion to a quiet wide shot",
    body: "Let the city and the lion move at different speeds. Try a slow breath that lifts the mane while traffic flows along a road below. Keep the horizon level. For a second take, use the same [opening image](/image-to-video) and change only the direction of the wind.",
  }],
  ["The Mouse Who Chased a Giant Cat 🐭", {
    heading: "How to set up a surprise ending in animation",
    body: "Decide what the viewer should notice during the chase and what to save for the final close-up. Keep the object in the mouse’s paw small while both characters are running. As they stop, move closer and hold long enough to see the gesture. Test that final pose first in the [animation generator](/ai-animation-generator).",
  }],
]);

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const v = await findClip((await params).id);
  if (!v) notFound();
  const title = v.title + " | " + (clipModel(v)?.name ?? "AI video");
  const description = (v.description || v.prompt || v.title).slice(0,160);
  const url = absoluteUrl(`/explore/${v.id}`);
  return { title, description, alternates: { canonical: url },
    openGraph: { type: "video.other" as const, title, description, url, videos: [new URL(clipSource(v), url).href] } };
}

export default async function Watch({ params }: Props) {
  const v = await findClip((await params).id);
  if (!v) notFound();
  const model = clipModel(v);
  const note = promptNotes.get(v.title.trim());
  const url = absoluteUrl(`/explore/${v.id}`);
  return <>
    <PlainHeader />
    <main className={styles.page}>
      <div className={styles.shell}>
        <nav className={styles.crumb} aria-label="Breadcrumb"><Link href="/">AI video generator</Link> / <Link href="/explore">Explore</Link></nav>
        <h1 className={`mt-5 mb-9 ${styles.title}`}>{v.title}</h1>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
          <video poster={v.thumbnailUrl || undefined} controls playsInline preload="metadata" aria-label={v.title} src={clipSource(v)}
            className="max-h-[72dvh] w-full rounded-2xl bg-black shadow-xl shadow-indigo-950/10 lg:sticky lg:top-24" />
          <div className="flex min-w-0 flex-col items-start gap-5">
            {v.description && <p className={styles.intro}>{v.description}</p>}
            {model && <Link className="font-medium text-(--accent) underline-offset-4 hover:underline" href={`/models/${model.slug}`}>Made with {model.name} · Settings and pricing</Link>}
            {v.prompt && <>
              <h2 className="text-xl font-semibold tracking-tight">Generation prompt</h2>
              <blockquote className="whitespace-pre-wrap break-words leading-7">{v.prompt}</blockquote>
              <Link prefetch={false} className={styles.action} href={reuse(v)}>Try this prompt</Link>
              {note && (
                <section className="space-y-3 border-t border-(--line) pt-5">
                  <h2 className="text-xl font-semibold tracking-tight">{note.heading}</h2>
                  <p className="leading-7 text-(--muted)"><RichText text={note.body} /></p>
                </section>
              )}
            </>}
            <Link href="/explore" className="font-medium text-(--accent) underline-offset-4 hover:underline">Browse more AI videos →</Link>
          </div>
        </div>
      </div>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "VideoObject", name: v.title,
        description: v.description || v.prompt || v.title, uploadDate: v.createdAt, url,
        contentUrl: new URL(clipSource(v), url).href, encodingFormat: v.contentType,
        thumbnailUrl: v.thumbnailUrl || undefined }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: ["AI video generator","Explore",v.title].map((name,i) => ({
          "@type":"ListItem", position:i+1, name, item:[absoluteUrl("/"), absoluteUrl("/explore"), url][i]
        })) }} />
    </main>
    <SiteFooter wide />
  </>;
}
