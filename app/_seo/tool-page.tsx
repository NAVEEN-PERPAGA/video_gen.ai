import styles from "./tool-showcase.module.css";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ComposerPreset } from "@/app/generate/video-composer";
import { PlainHeader } from "@/app/_seo/article";
import { type Faq, faqPageLd, JsonLd } from "@/app/_seo/json-ld";
import { plainText, RichText } from "@/app/_seo/rich-text";
import { ModelTable } from "@/app/_seo/model-table";
import { Bullets, Cards, FaqList, Paragraphs, Section, Steps } from "@/app/_seo/sections";
import { SiteFooter } from "@/app/site-footer";
import { TIERS } from "@/lib/plans";
import { absoluteUrl, OG_IMAGE, SITE_NAME, toolLinks } from "@/lib/site";

/** The copy of one tool landing page; see app/_seo/tools.ts. */
export interface ToolContent {
  path: string;
  /** <title>, 60 characters or fewer. */
  title: string;
  /** Meta description, about 150 characters. */
  description: string;
  h1: string;
  /** First paragraph; carries the primary keyword in its first 100 words. */
  intro: string;
  preset: ComposerPreset;
  examplePrompt?: string;
  howTo: { title: string; steps: { title: string; body: string }[] };
  sections: { title: string; paragraphs?: string[]; bullets?: string[] }[];
  /** A comparison table of every video model, built from the model files. */
  models?: { title: string; intro: string };
  useCases: { title: string; items: { title: string; body: string }[] };
  faqs: Faq[];
  /** Other tool pages to point to, by path. */
  related: string[];
}

export function toolMetadata(tool: ToolContent): Metadata {
  return {
    title: { absolute: tool.title },
    description: tool.description,
    alternates: { canonical: tool.path },
    openGraph: { title: tool.title, description: tool.description, url: tool.path, type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: tool.title, description: tool.description },
  };
}

/** Keep navigation and structured data consistent across tool page layouts. */
export function ToolLayout({ tool, children }: { tool: ToolContent; children: ReactNode }) {
  return (
    <>
      <PlainHeader />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "AI Video Generator", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: tool.h1, item: absoluteUrl(tool.path) }
      ] }} />
      <ToolJsonLd tool={tool} />
      {children}
      <SiteFooter wide className="pb-12" />
    </>
  );
}

/** The default static tool landing page. */
export function ToolPage({ tool }: { tool: ToolContent }) {
  const { h1, path, examplePrompt } = tool;
  const split = h1.includes(":") ? h1.indexOf(":") + 1 : h1.indexOf(" Generator");

  return (
    <ToolLayout tool={tool}>
      <main className={styles.page}>
        <header className={styles.hero}>
          <div className="mx-auto grid max-w-7xl items-center gap-7 px-5 py-10 max-lg:max-w-[46rem] sm:px-8 sm:py-14 lg:w-[90%] lg:grid-cols-[1.12fr_1fr] lg:gap-[7%] lg:px-0 lg:py-[clamp(4rem,6vw,6rem)]">
            <div className="flex flex-col gap-5">
              <h1 className={styles.title}>
                {split > 0 ? <><span>{h1.slice(0, split)}</span>{h1.slice(split)}</> : h1}
              </h1>
              <p className="leading-[1.75] text-pretty text-zinc-600 dark:text-zinc-300">
                <RichText text={tool.intro} />
              </p>
            </div>
            <div className={styles.prompt}>
              <PromptBox hidden={{ tool: path.slice(1) }} placeholder={tool.preset.placeholder} />
              {examplePrompt && (
                <Link
                  prefetch={false}
                  className="mt-4 inline-flex text-sm font-medium text-indigo-700 underline-offset-4 hover:underline dark:text-indigo-300"
                  href={{ pathname: "/generate", query: { tool: path.slice(1), prompt: examplePrompt } }}
                >
                  Use the example prompt in the studio
                </Link>
              )}
            </div>
          </div>
        </header>

        <article className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 lg:w-[90%] lg:px-0">
          <section aria-labelledby="how-to" className="py-14 sm:py-20">
            <h2 id="how-to" className="mb-9 text-center">{tool.howTo.title}</h2>
            <Steps steps={tool.howTo.steps} />
          </section>

          {tool.sections.map((s) => (
            <section key={s.title} className={styles.row}>
              <h2>{s.title}</h2>
              <div className="space-y-4">
                {s.paragraphs && <Paragraphs items={s.paragraphs} />}
                {s.bullets && <Bullets items={s.bullets} />}
              </div>
            </section>
          ))}

          {tool.models && (
            <Section id="models" title={tool.models.title}>
              <Paragraphs items={[tool.models.intro]} />
              <ModelTable />
            </Section>
          )}

          <section aria-labelledby="use-cases" className="border-t border-zinc-200 py-12 dark:border-zinc-800">
            <h2 id="use-cases" className="mb-6">{tool.useCases.title}</h2>
            <Cards items={tool.useCases.items} />
          </section>

          <section className={styles.row} aria-labelledby="faq">
            <h2 id="faq">Frequently asked questions</h2>
            <FaqList faqs={tool.faqs} />
          </section>
          <RelatedTools paths={tool.related} />
        </article>
      </main>
    </ToolLayout>
  );
}

/** The page's SoftwareApplication (with plan prices) and FAQPage structured data. */
export function ToolJsonLd({ tool }: { tool: ToolContent }) {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: `${SITE_NAME}: ${tool.h1}`,
          description: plainText(tool.description),
          url: absoluteUrl(tool.path),
          publisher: { "@id": absoluteUrl("/#organization"), "@type": "Organization", name: SITE_NAME },
          featureList: tool.howTo.steps.map(step => step.title),
          applicationCategory: "MultimediaApplication",
          operatingSystem: "Web",
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "USD",
            lowPrice: Math.min(...TIERS.map((t) => t.price.month)),
            highPrice: Math.max(...TIERS.map((t) => t.price.month)),
            offerCount: TIERS.length,
            url: absoluteUrl("/pricing"),
          },
        }}
      />
      <JsonLd data={faqPageLd(tool.faqs)} />
    </>
  );
}

/** Pill links to other tool pages, by path. */
export function RelatedTools({ paths }: { paths: string[] }) {
  const related = paths.map((href) => toolLinks.find((l) => l.href === href)).filter((l) => l !== undefined);
  if (related.length === 0) return null;
  return (
    <Section id="related" title="More AI video tools">
      <ul className="flex flex-wrap gap-2.5">
        {related.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="inline-flex min-h-11 items-center rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium transition-colors hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 dark:border-white/15 dark:bg-zinc-900 dark:hover:text-indigo-300"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/**
 * A plain GET form (no client JavaScript): submitting opens the studio with
 * the typed prompt filled in. `hidden` picks the preset, e.g. { tool } or { model }.
 * `id` must be unique on the page when there's more than one box. `modes` adds
 * a Video/Image switch (sent as ?mode=); the button label follows it in CSS.
 */
export function PromptBox({
  hidden = {},
  placeholder,
  id = "prompt",
  modes = false,
  media = "video",
  submitIcon,
}: {
  hidden?: Record<string, string>;
  placeholder?: string;
  id?: string;
  modes?: boolean;
  media?: "video" | "image";
  submitIcon?: ReactNode;
}) {
  return (
    <form
      action="/generate"
      method="get"
      className="group flex w-full flex-col gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-sm focus-within:border-indigo-400 dark:border-white/15 dark:bg-zinc-900"
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {modes && (
        <fieldset className="flex gap-1 self-start rounded-lg bg-black/[0.04] p-1 text-sm font-medium dark:bg-white/[0.06]">
          <legend className="sr-only">What to make</legend>
          {(["video", "image"] as const).map((mode) => (
            <label
              key={mode}
              className="cursor-pointer rounded-md px-3 py-1 text-zinc-600 capitalize transition has-[:checked]:bg-white has-[:checked]:text-foreground has-[:checked]:shadow-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-400 dark:text-zinc-400 dark:has-[:checked]:bg-zinc-700"
            >
              <input type="radio" name="mode" value={mode} defaultChecked={mode === "video"} className="sr-only" />
              {mode}
            </label>
          ))}
        </fieldset>
      )}
      <label htmlFor={id} className="sr-only">
        Describe your {media}
      </label>
      <textarea
        id={id}
        name="prompt"
        rows={3}
        maxLength={2000}
        placeholder={placeholder ?? "Describe the video you want to make…"}
        className="w-full resize-none bg-transparent px-2 py-1 text-base outline-none placeholder:text-zinc-500"
      />
      <div className="flex items-center justify-between gap-3">
        <p className="px-2 text-sm text-zinc-600 dark:text-zinc-400">See the cost before you generate</p>
        <button
          type="submit"
          className="flex h-10 shrink-0 cursor-pointer items-center rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
        >
          {submitIcon}
          <span className="group-has-[input[value=image]:checked]:hidden">Generate {media}</span>
          <span className="hidden group-has-[input[value=image]:checked]:inline">Generate image</span>
        </button>
      </div>
    </form>
  );
}
