import styles from "@/app/_seo/public.module.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PlainHeader } from "@/app/_seo/article";
import { Bullets, Paragraphs } from "@/app/_seo/sections";
import { SiteFooter } from "@/app/site-footer";
import { OG_IMAGE } from "@/lib/site";

/** When the legal pages last changed. Bump it with every edit to their text. */
export const LEGAL_UPDATED = "2026-12-17";

export function companyMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** About, contact and legal pages: the site header, a title, the text, and the footer. */
export function CompanyPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  /** ISO date; shown as "Last updated" on legal pages. */
  updated?: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <>
      <PlainHeader />
      <main className={styles.page}>
        <div className="mx-auto w-[90%] max-w-6xl pt-12 pb-16 sm:pt-20">
          <header className="mb-10 flex max-w-3xl flex-col gap-5 sm:mb-14">
            <h1 className={styles.title}>{title}</h1>
            {updated && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Last updated{" "}
                <time dateTime={updated}>
                  {new Date(`${updated}T00:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}
                </time>
              </p>
            )}
            {intro && <Paragraphs items={[intro]} />}
          </header>
          <div className="divide-y divide-(--line) border-t border-(--line)">{children}</div>
        </div>
      </main>
      <SiteFooter wide className="pb-12" />
    </>
  );
}

/** One numbered-feeling block of a policy: a heading, paragraphs, then an optional list. */
export function Clause({
  title,
  paragraphs = [],
  bullets,
  after = [],
}: {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Paragraphs that follow the list. */
  after?: string[];
}) {
  return (
    <section className="grid items-start gap-4 py-8 md:grid-cols-[32%_minmax(0,1fr)] md:gap-[8%] md:py-11">
      <h2 className="text-xl leading-tight font-semibold tracking-[-0.03em] text-balance md:text-2xl">{title}</h2>
      <div className="space-y-4">
        <Paragraphs items={paragraphs} />
        {bullets && <Bullets items={bullets} />}
        <Paragraphs items={after} />
      </div>
    </section>
  );
}
