import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ArticleInfo } from "@/app/_seo/articles";
import { type Faq, faqPageLd, JsonLd } from "@/app/_seo/json-ld";
import { FaqList, Section } from "@/app/_seo/sections";
import { SiteFooter } from "@/app/site-footer";
import { SiteLogo } from "@/app/site-logo";
import { absoluteUrl, OG_IMAGE, SITE_NAME, toolLinks } from "@/lib/site";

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

/** Site header for pages without the studio: the brand and a way into the generator. */
const navLinks = [
  { href: "/explore", label: "Explore" },
  { href: "/models", label: "Models" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Guides" },
];

export function PlainHeader({ wide = false, showGenerator = true, showTools = true }: { wide?: boolean; showGenerator?: boolean; showTools?: boolean } = {}) {
  return (
    <header className="sticky top-0 z-10 border-b border-black/10 bg-background dark:border-white/15">
      <div className={`mx-auto flex h-14 w-full items-center justify-between gap-1 px-2 sm:px-4 ${wide ? "lg:px-[4%]" : "max-w-5xl"}`}>
        <SiteLogo className="text-sm font-semibold tracking-tight" />
        <nav aria-label="Site" className="flex items-center gap-1 sm:gap-2">
          <details className={showTools ? "relative" : "relative lg:hidden"}>
            <summary className="cursor-pointer px-2 text-sm font-medium">{showTools && <span className="hidden lg:inline">AI tools</span>}<span className="lg:hidden">Menu</span></summary>
            <div className={`absolute top-9 max-h-[70vh] w-60 overflow-auto rounded-xl border border-zinc-500/30 bg-background p-2 shadow-lg ${showTools ? "-right-24 sm:right-0 lg:left-0" : "right-0 min-[390px]:-right-16"}`}>
              {[...navLinks, ...(showTools ? toolLinks : []), { href: "/login", label: "Log in" }].map(l => (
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
              className="hidden h-9 items-center rounded-md px-3 text-sm font-medium text-zinc-600 transition hover:text-foreground lg:flex dark:text-zinc-400"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="hidden min-[390px]:flex h-9 items-center rounded-md px-3 text-sm font-medium text-zinc-600 transition hover:text-foreground dark:text-zinc-400"
          >
            Log in
          </Link>
          {showGenerator && (
            <Link
              href="/generate"
              className="flex h-9 items-center rounded-md bg-indigo-600 px-3 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
            >
              <span className="sm:hidden">Try it</span>
              <span className="hidden sm:inline">Try the AI video generator</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
}

/** A blog post: breadcrumb, H1 and dates, the body, an FAQ, and a call to action, with BlogPosting and FAQPage JSON-LD. */
export function Article({ article, faqs, children }: { article: ArticleInfo; faqs: Faq[]; children: ReactNode }) {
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

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-10 pb-20">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-zinc-600 dark:text-zinc-400">
          <Link href="/blog" className="hover:underline">
            Guides
          </Link>
        </nav>
        <article className="flex flex-col gap-12">
          <header className="flex flex-col gap-3">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{article.h1}</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              By the {SITE_NAME} team · Updated <time dateTime={article.updated}>{formatDate(article.updated)}</time>
            </p>
          </header>

          {children}

          <Section id="faq" title="Frequently asked questions">
            <FaqList faqs={faqs} />
          </Section>

          <aside className="flex flex-col items-start gap-4 rounded-2xl bg-indigo-600 p-8 text-white">
            <p className="text-xl font-semibold">Make your first AI video</p>
            <p className="text-indigo-100">
              Try Seedance, Wan, LTX, MiniMax and Gemini models in one place, and see what each clip costs before you
              generate it.
            </p>
            <Link
              href="/generate"
              className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
            >
              Open the AI video generator
            </Link>
          </aside>
        </article>
      </main>
      <SiteFooter className="pb-12" />
    </>
  );
}
