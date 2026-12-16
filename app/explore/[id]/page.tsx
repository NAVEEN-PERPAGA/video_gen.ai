import Link from "next/link";
import { notFound } from "next/navigation";
import { PlainHeader } from "@/app/_seo/article";
import { JsonLd } from "@/app/_seo/json-ld";
import { clipModel, clipSource, findClip, reuse } from "@/app/_seo/showcase";
import { SiteFooter } from "@/app/site-footer";
import { absoluteUrl } from "@/lib/site";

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
  const url = absoluteUrl(`/explore/${v.id}`);
  return <>
    <PlainHeader />
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-10">
      <nav aria-label="Breadcrumb"><Link href="/">AI video generator</Link> / <Link href="/explore">Explore</Link></nav>
      <h1 className="text-3xl font-semibold">{v.title}</h1>
      <video poster={v.thumbnailUrl || undefined} controls playsInline preload="metadata" aria-label={v.title} src={clipSource(v)}
        className="max-h-[68vh] w-full rounded-xl bg-black" />
      {v.description && <p>{v.description}</p>}
      {model && <Link className="underline" href={`/models/${model.slug}`}>Made with {model.name} · Settings and pricing</Link>}
      {v.prompt && <>
        <h2 className="text-xl font-semibold">Generation prompt</h2>
        <blockquote className="whitespace-pre-wrap break-words leading-7">{v.prompt}</blockquote>
        <Link prefetch={false} className="self-start rounded-lg bg-indigo-600 px-4 py-3 text-white" href={reuse(v)}>Try this prompt</Link>
      </>}
      <Link href="/explore">Browse more AI videos →</Link>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "VideoObject", name: v.title,
        description: v.description || v.prompt || v.title, uploadDate: v.createdAt, url,
        contentUrl: new URL(clipSource(v), url).href, encodingFormat: v.contentType,
        thumbnailUrl: v.thumbnailUrl || undefined }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: ["AI video generator","Explore",v.title].map((name,i) => ({
          "@type":"ListItem", position:i+1, name, item:[absoluteUrl("/"), absoluteUrl("/explore"), url][i]
        })) }} />
    </main>
    <SiteFooter />
  </>;
}
