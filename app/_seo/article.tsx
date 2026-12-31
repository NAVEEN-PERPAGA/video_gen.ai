import styles from "@/app/_seo/public.module.css";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import metaLogo from "@/assets/icons/meta.svg";
import sandLogo from "@/assets/icons/sand-ai.svg";
import { modelPageHref, modelPages } from "./model-pages";
import { ModelsHover } from "./models-hover";
import { getModel, imageModels, organisationLogos } from "@/lib/runware/models";
import type { ReactNode } from "react";
import type { ArticleInfo } from "@/app/_seo/articles";
import { type Faq, faqPageLd, JsonLd } from "@/app/_seo/json-ld";
import { FaqList, Section } from "@/app/_seo/sections";
import { SiteFooter } from "@/app/site-footer";
import { SiteLogo } from "@/app/site-logo";
import { absoluteUrl, OG_IMAGE, SITE_NAME } from "@/lib/site";

export function articleMetadata(article: ArticleInfo): Metadata {
  return {
    title: { absolute: article.title },
    description: article.description,
    alternates: { canonical: article.path },
    openGraph: {
      title: article.title,
      description: article.description,
      url: article.path,
      type: "article",
      publishedTime: article.published,
      modifiedTime: article.updated,
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.description },
  };
}

const navLinks = [
  { href: "/explore", label: "Explore" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Guides" },
];

const modelLogos: typeof organisationLogos = {
  ...organisationLogos,
  Meta: { src: metaLogo, tile: "light" },
  "Sand AI": { src: sandLogo, tile: "light" },
};

const videos = modelPages.flatMap(({ id, slug, name }) => {
  const model = getModel(id);
  if (model?.type !== "video") return [];
  const logo = modelLogos[model.organisation];
  return [{ href: `/models/${slug}`, name, logo }];
}).sort((a, b) => a.name.localeCompare(b.name));

const images = imageModels.map(model => ({
  name: model.name,
  logo: modelLogos[model.organisation],
  href: modelPageHref(model.value) ?? `/generate?mode=image&model=${encodeURIComponent(model.value)}`,
})).sort((a, b) => a.name.localeCompare(b.name));

function ModelsMenu({ type }: { type: "video" | "image" }) {
  const items = type === "video" ? videos : images;
  const label = type === "video" ? "Video models" : "Image models";
  const id = `${type}-models`;
  return (
    <ModelsHover>
      <button type="button" popoverTarget={id}
        className="flex h-9 cursor-pointer items-center gap-1 rounded-lg px-1 text-xs font-medium transition-colors hover:bg-indigo-500/10 sm:px-3 sm:text-sm [&:has(+_:popover-open)]:bg-indigo-500/10 [&:has(+_:popover-open)>svg]:rotate-180">
        {label}
        <svg aria-hidden="true" className="motion-safe:transition-transform" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      <div id={id} popover="auto"
        className="fixed inset-auto top-16 right-2 m-0 max-h-[min(80dvh,calc(100dvh-5rem))] w-[min(56rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white text-foreground shadow-[0_16px_56px_-12px_rgba(15,23,42,0.25)] lg:right-[4%] dark:border-white/10 dark:bg-zinc-950 dark:shadow-black/60">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-zinc-200/80 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-5 dark:border-white/10 dark:bg-zinc-950/95">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            {label}
            <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">{items.length}</span>
          </h2>
          <Link href={type === "video" ? "/models" : "/generate?mode=image"} prefetch={false} className="text-xs font-medium text-indigo-700 hover:underline sm:text-sm dark:text-indigo-300">
            {type === "video" ? "Compare models" : "Generate images"} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <ul className="grid gap-x-2 gap-y-0.5 p-2 sm:grid-cols-2 sm:p-3 min-[880px]:grid-cols-3">
          {items.map(({ href, name, logo }) => (
            <li key={href}>
              <Link href={href} prefetch={false}
                className="group flex h-full items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium text-zinc-700 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:bg-indigo-50 focus-visible:text-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-zinc-200 dark:hover:bg-indigo-400/15 dark:hover:text-indigo-200 dark:focus-visible:bg-indigo-400/15 dark:focus-visible:text-indigo-200">
                {logo && <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg p-1.5 shadow-sm ring-1 ring-zinc-500/15 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-focus-visible:-translate-y-0.5 ${logo.tile === "dark" ? "bg-zinc-900" : "bg-white"}`}>
                  <Image src={logo.src} alt="" width={20} height={20} className={`size-full object-contain ${logo.invert ? "invert" : ""}`} />
                </span>}
                {name}
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
                  className="ml-auto size-4 shrink-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:-translate-x-1 motion-safe:transition motion-safe:group-hover:translate-x-0 motion-safe:group-focus-visible:translate-x-0">
                  <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </ModelsHover>
  );
}

export function PlainHeader() {
  return (
    <header className="site-header sticky top-0 z-30">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-1 px-2 sm:h-16 sm:px-5 lg:w-[90%] lg:px-0">
        <SiteLogo className="text-[0px] min-[480px]:text-sm font-semibold tracking-tight lg:text-base" />
        <nav aria-label="Site" className="relative flex items-center gap-1 sm:gap-2">
          <ModelsMenu type="video" />
          <ModelsMenu type="image" />
          <details className="lg:hidden">
            <summary className="cursor-pointer px-0.5 text-xs font-medium sm:px-2 sm:text-sm">Menu</summary>
            <div className="absolute right-0 top-9 max-h-[70vh] w-60 overflow-auto rounded-xl border border-zinc-500/30 bg-background p-2 shadow-lg">
              {[...navLinks, { href: "/login", label: "Log in" }].map(l => (
                <Link key={l.href} prefetch={false} href={l.href}
                  className="block rounded-md px-3 py-2 text-sm hover:bg-indigo-500/10">
                  {l.label}
                </Link>
              ))}
            </div>
          </details>
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="hidden h-9 items-center rounded-lg px-3 text-sm font-medium text-zinc-600 transition-colors hover:bg-indigo-500/10 hover:text-indigo-700 lg:flex dark:text-zinc-300 dark:hover:text-indigo-200"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="hidden h-9 items-center rounded-full bg-zinc-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 sm:flex dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-indigo-200"
          >
            Log in
          </Link>
        </nav>
      </div>
    </header>
  );
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
}

/** A blog post: breadcrumb, H1 and dates, the body, an FAQ, and a call to action, with BlogPosting and FAQPage JSON-LD. */
export function Article({ article, faqs, children, lyricGuide = false }: { article: ArticleInfo; faqs: Faq[]; children: ReactNode; lyricGuide?: boolean }) {
  return (
    <>
      <PlainHeader />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: article.h1,
          description: article.description,
          datePublished: article.published,
          dateModified: article.updated,
          mainEntityOfPage: absoluteUrl(article.path),
          author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
          publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
        }}
      />
      <JsonLd data={{ "@context":"https://schema.org", "@type":"BreadcrumbList", itemListElement:[
        { "@type":"ListItem", position:1, name:"Guides", item:absoluteUrl("/blog") },
        { "@type":"ListItem", position:2, name:article.h1, item:absoluteUrl(article.path) }
      ] }} />
      <JsonLd data={faqPageLd(faqs)} />

      <main className={styles.page}>
        <article className="mx-auto flex w-[90%] max-w-[52rem] flex-col gap-12 pt-10 pb-20 sm:gap-14 sm:pt-16">
          <header className="flex flex-col gap-5 border-b border-(--line) pb-9">
            <nav aria-label="Breadcrumb" className={styles.crumb}>
              <Link href="/blog">Guides</Link>
            </nav>
            <h1 className={styles.title}>{article.h1}</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              By the {SITE_NAME} team · Updated <time dateTime={article.updated}>{formatDate(article.updated)}</time>
            </p>
          </header>

          {children}

          <Section id="faq" title="Frequently asked questions">
            <FaqList faqs={faqs} />
          </Section>

          <aside className="flex flex-col items-start gap-4 rounded-3xl bg-linear-to-br from-indigo-700 to-violet-800 p-6 text-white sm:p-10">
            <p className="text-2xl font-semibold tracking-tight">{lyricGuide ? "Make a lyric video for your song" : "Make your first AI video"}</p>
            <p className="text-indigo-100">
              {lyricGuide
                ? "Preview six styles, compare background costs and choose a prompt for your first verse."
                : "Try Seedance, Wan, LTX, MiniMax and Gemini models in one place, and see what each clip costs before you generate it."}
            </p>
            <Link
              href={lyricGuide ? "/lyric-video-generator" : "/generate"}
              className="mt-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus-visible:outline-white"
            >
              {lyricGuide ? "Open the AI lyric video generator" : "Open the AI video generator"}
            </Link>
          </aside>
        </article>
      </main>
      <SiteFooter wide className="pb-12" />
    </>
  );
}
