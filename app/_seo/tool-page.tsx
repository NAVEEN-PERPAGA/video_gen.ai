import styles from "./tool-showcase.module.css";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ComposerPreset } from "@/app/generate/video-composer";
import { PlainHeader } from "@/app/_seo/article";
import { type Faq, faqPageLd, JsonLd } from "@/app/_seo/json-ld";
import { plainText, RichText } from "@/app/_seo/rich-text";
import { Section } from "./sections";
import { LandingFaq, ModelComparison } from "./landing-sections";
import { GuideSection, HowTo, UseCases } from "./tool-showcase";
import layout from "./home-page.module.css";
import shared from "./public.module.css";
import {
  CameraIcon, CompareIcon, FilmIcon, LayersIcon, PencilIcon, PlayIcon, SlidersIcon, SparklesIcon,
} from "@/app/generate/icons";
import { SiteFooter } from "@/app/site-footer";
import { formatUsd, MIN_TOP_UP_USD } from "@/lib/plans";
import { absoluteUrl, OG_IMAGE, SITE_NAME, toolLinks } from "@/lib/site";

/** The copy of one tool landing page; see app/_seo/tools.ts. */
export interface ToolContent {
  path: string;
  /** <title>, 60 characters or fewer. */
  title: string;
  /** Meta description, about 150 characters. */
  description: string;
  headline: readonly [string, string];
  submitLabel?: string;
  socialImage?: typeof OG_IMAGE;
  /** First paragraph; carries the primary keyword in its first 100 words. */
  intro: string;
  preset: ComposerPreset;
  examples?: readonly [string, string];
  comparison?: {
    headline?: readonly [string, string];
    pricingGuide?: { href: string; label: string };
    description: string;
    models?: readonly [string, string, string, string];
  };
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
    openGraph: { title: tool.title, description: tool.description, url: tool.path, type: "website", images: [tool.socialImage ?? OG_IMAGE] },
    twitter: { card: "summary_large_image", title: tool.title, description: tool.description, images: [tool.socialImage ?? OG_IMAGE] },
  };
}

/** Keep navigation and structured data consistent across tool page layouts. */
function ToolLayout({ tool, children }: { tool: ToolContent; children: ReactNode }) {
  return (
    <div className={layout.home}>
      <PlainHeader />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "AI Video Generator", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: tool.headline.join(" "), item: absoluteUrl(tool.path) }
      ] }} />
      <ToolJsonLd tool={tool} />
      {children}
      <SiteFooter wide className="pb-12" />
    </div>
  );
}

type ToolPageProps = {
  tool: ToolContent;
  preview?: ReactNode;
  showcase?: ReactNode;
  guides?: ReactNode;
  promptHint?: ReactNode;
  stepIcons?: (typeof SparklesIcon)[];
  useCaseIcons?: (typeof SparklesIcon)[];
  children?: ReactNode;
};

/** Both the standalone prompt and interactive preview use the same landing page. */
export function ToolPage({
  tool, preview, showcase, guides, promptHint, children,
  stepIcons = [PencilIcon, SlidersIcon, CompareIcon],
  useCaseIcons = [PlayIcon, LayersIcon, CameraIcon, FilmIcon],
}: ToolPageProps) {
  const slug = tool.path.slice(1);
  const heroClass = slug === "lyric-video-generator" ? styles.lyricHero : styles.hero;
  return (
    <ToolLayout tool={tool}>
      <main className={shared.page}>
        <div className={preview ? styles.previewHero : heroClass}>
          <div className={styles.intro}>
            <h1 className={styles.title}>
              {tool.headline[0]} <span>{tool.headline[1]}</span>
            </h1>
            <p><RichText text={tool.intro} /></p>
            {tool.examples && (
              <p className={styles.pricing}>
                <Link href="/pricing">Buy credits from {formatUsd(MIN_TOP_UP_USD)}</Link> with no subscription required.
              </p>
            )}
          </div>
          <div className={styles.prompt}>
            <PromptBox
              hidden={{ tool: slug }}
              placeholder={tool.preset.placeholder}
              submitLabel={tool.submitLabel}
              submitIcon={<SparklesIcon className="mr-2 size-5" />}
            />
            {promptHint}
            {tool.examples && (
              <Link
                prefetch={false}
                className={styles.example}
                href={{ pathname: "/generate", query: { tool: slug, prompt: tool.examples[0] } }}
              >
                Try an example in the studio <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
          {preview}
        </div>
        <article className={`${shared.shell} ${layout.content} ${styles.article}`}>
          {showcase}
          <HowTo tool={tool} stepIcons={stepIcons} />
          <ModelComparison tool={tool} />
          {children ?? tool.sections.map(section => (
            <GuideSection key={section.title} section={section} />
          ))}
          <UseCases tool={tool} useCaseIcons={useCaseIcons} />
          <LandingFaq faqs={tool.faqs} />
          {guides}
          <RelatedTools paths={tool.related} />
        </article>
      </main>
    </ToolLayout>
  );
}

/** The entry offer is the minimum one-time credit purchase. */
export function ToolJsonLd({ tool }: { tool: ToolContent }) {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: `${SITE_NAME}: ${tool.headline.join(" ")}`,
          description: plainText(tool.description),
          url: absoluteUrl(tool.path),
          publisher: { "@id": absoluteUrl("/#organization"), "@type": "Organization", name: SITE_NAME },
          featureList: tool.howTo.steps.map(step => step.title),
          applicationCategory: "MultimediaApplication",
          operatingSystem: "Web",
          offers: {
            "@type": "Offer",
            name: "One-time credit purchase",
            priceCurrency: "USD",
            price: MIN_TOP_UP_USD,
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
  submitLabel,
}: {
  hidden?: Record<string, string>;
  placeholder?: string;
  id?: string;
  modes?: boolean;
  media?: "video" | "image";
  submitIcon?: ReactNode;
  submitLabel?: string;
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
          <span className="group-has-[input[value=image]:checked]:hidden">{submitLabel ?? `Generate ${media}`}</span>
          <span className="hidden group-has-[input[value=image]:checked]:inline">Generate image</span>
        </button>
      </div>
    </form>
  );
}
