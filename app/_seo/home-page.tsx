import styles from "@/app/_seo/public.module.css";
import layout from "./home-page.module.css";
import Image from "next/image";
import Link, { type LinkProps } from "next/link";
import { PlainHeader } from "@/app/_seo/article";
import { articles } from "./articles";
import { GoogleSignInButton } from "@/app/google-sign-in-button";
import { JsonLd } from "@/app/_seo/json-ld";
import { modelPageBySlug } from "@/app/_seo/model-pages";
import { modelSpecs } from "@/app/_seo/models";
import { LandingFaq, ModelComparison } from "./landing-sections";
import { ModelTable } from "@/app/_seo/model-table";
import { RichText } from "@/app/_seo/rich-text";
import { Bullets, Cards, Paragraphs, Section, Steps } from "@/app/_seo/sections";
import { type Clip, clipModel, clipSource, reuse, latest, comparison } from "@/app/_seo/showcase";
import { RelatedTools, ToolJsonLd } from "@/app/_seo/tool-page";
import { home } from "@/app/_seo/tools";
import { SiteFooter } from "@/app/site-footer";
import { LIMITS } from "@/lib/editor/timeline";
import { formatUsd, TIERS } from "@/lib/plans";
import { distinctVideoModels, imageModels, organisationLogos } from "@/lib/runware/models";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

/** Featured organisations, video makers first. */
const MAKERS = [...new Set([...distinctVideoModels, ...imageModels].map((m) => m.organisation))].filter(
  (org) => organisationLogos[org],
);

const WORKFLOW = [
  {
    title: "Generate your clips",
    body: `${distinctVideoModels.length} video models and ${imageModels.length} image models behind one prompt box. Start from text, a photo, a clip or a song, and send the same prompt to up to four models at once.`,
    href: "/generate",
    cta: "Open the studio",
  },
  {
    title: "Edit the sequence",
    body: `Bring your best takes into the [timeline editor](/edit). Trim and reorder them, add captions and your own music, in 16:9, 9:16 or 1:1, up to ${LIMITS.durationSeconds / 60} minutes long.`,
    href: "/edit",
    cta: "Open the editor",
  },
  {
    title: "Export an MP4",
    body: "Export the finished cut as an MP4, ready for YouTube, TikTok, Reels or Shorts. It renders right in your browser, so there's no render queue to wait in.",
    href: "/ai-video-editor",
    cta: "More on editing",
  },
];

/**
 * The home page: the AI video generator landing page (the studio itself is at
 * /generate). It uses the `home` copy from tools.ts like a tool page, but adds a
 * product hero, model makers, gallery, workflow and pricing around the article.
 * The public gallery refreshes independently of user sessions.
 */
export async function HomePage() {
  const clips = await latest();
  const matched = comparison(clips);
  const examples = clips.filter(c => !matched.includes(c)).slice(0, 6);
  const featured = ["seedance-2-5", "wan-3-0", "kling-video-4-0", "gemini-omni-flash-1-2", "ltx-2-5-fast", "heygen-video-1-0"];
  const models = modelSpecs.filter(m => featured.some(slug => modelPageBySlug(slug)?.id === m.id));
  return (
    <div className={layout.home}>
      <PlainHeader />
      <main className={styles.page}>
        <Hero />
        <Makers />
        <div className={`${styles.shell} ${layout.content}`}>
          {examples.length > 0 && <Showcase clips={examples} />}
          <ModelComparison>
            {matched.length > 0 && <>
              <blockquote>{matched[0].prompt}</blockquote>
              <ClipGrid clips={matched} />
            </>}
          </ModelComparison>
          <Workflow />

          {home.models && (
            <Section id="models" title={home.models.title}>
              <div className="max-w-3xl">
                <Paragraphs items={[home.models.intro]} />
              </div>
              <ModelTable models={models} />
              <ActionLink href="/models">Compare all {modelSpecs.length} video models</ActionLink>
            </Section>
          )}

          <Pricing />
          <VideoExamples />

          <Section id="how-to" title={home.howTo.title}>
            <Steps steps={home.howTo.steps} />
            <div className={layout.tips}>
              {home.sections.map((s) => (
                <div key={s.title}>
                  <h3>{s.title}</h3>
                  {s.paragraphs && <Paragraphs items={s.paragraphs} />}
                  {s.bullets && <Bullets items={s.bullets} />}
                </div>
              ))}
            </div>
          </Section>

          <LandingFaq faqs={home.faqs} />

          <Section id="guides" title="AI video guides and model reviews">
            <Cards items={articles.slice(0, 4).map(a => ({
              title: a.h1,
              body: `${a.description} [Read the guide](${a.path})`,
            }))} />
            <ActionLink href="/blog">All guides</ActionLink>
          </Section>
          <RelatedTools paths={home.related} />
        </div>
      </main>
      <SiteFooter wide className="pb-12" />

      <ToolJsonLd tool={home} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": absoluteUrl("/#organization"),
              name: SITE_NAME,
              url: absoluteUrl("/"),
              logo: absoluteUrl("/logo.png"),
            },
            {
              "@type": "WebSite",
              "@id": absoluteUrl("/#website"),
              name: SITE_NAME,
              url: absoluteUrl("/"),
              publisher: { "@id": absoluteUrl("/#organization") },
            },
          ],
        }}
      />
    </div>
  );
}

function ActionLink({ children, ...props }: Pick<LinkProps, "href" | "prefetch"> & { children: React.ReactNode }) {
  return (
    <Link {...props} className={layout.actionLink}>
      <span>{children}</span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 12h16m-7-7 7 7-7 7" />
      </svg>
    </Link>
  );
}

function Hero() {
  return (
    <section className={layout.hero}>
      <h1 className={layout.heroTitle}>
        {home.headline[0]} <span>{home.headline[1]}</span>
      </h1>
      <p className={styles.intro}>
        <RichText text={home.intro} />
      </p>
      <GoogleSignInButton next="/generate" label="Continue with Google" />
    </section>
  );
}

function Makers() {
  return (
    <section aria-labelledby="makers" className={layout.makers}>
      <h2 id="makers">
        {distinctVideoModels.length} video models and {imageModels.length} image models in one studio
      </h2>
      <ul>
        {MAKERS.map((org) => {
          const logo = organisationLogos[org];
          return (
            <li key={org}>
              <span className={logo.tile === "dark" ? "bg-zinc-900" : "bg-white"}>
                <Image src={logo.src} alt="" width={20} height={20} className={logo.invert ? "invert" : undefined} />
              </span>
              {org}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Showcase({ clips }: { clips: Clip[] }) {
  return <section aria-labelledby="showcase" className="flex min-w-0 flex-col gap-5">
    <div className={layout.galleryHeading}>
      <h2 id="showcase">Made with {SITE_NAME}</h2>
      <ActionLink href="/explore">Explore videos and prompts</ActionLink>
    </div>
    <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${clips.length <= 4 ? "lg:grid-cols-4" : clips.length === 5 ? "lg:grid-cols-5" : "xl:grid-cols-6"}`}>
      {clips.map(c => (
        <video
          key={c.id}
          autoPlay
          muted
          loop
          playsInline
          {...{ loading: "lazy" }}
          poster={c.thumbnailUrl || undefined}
          aria-label={c.title}
          src={clipSource(c)}
          className="aspect-[9/16] w-full rounded-xl bg-black object-cover"
        />
      ))}
    </div>
  </section>;
}

function ClipGrid({ clips }: { clips: Clip[] }) {
  return <div className={`grid gap-4 sm:grid-cols-2 ${clips.length > 4 ? "lg:grid-cols-3" : ""}`}>
    {clips.map(c => {
      const model = clipModel(c);
      return <figure key={c.id} className="overflow-hidden rounded-xl border border-black/10 dark:border-white/15">
        {/* React's current video typings omit the native loading attribute. */}
        <video controls playsInline {...{ loading: "lazy" }} preload={c.thumbnailUrl ? "none" : "metadata"} poster={c.thumbnailUrl || undefined}
          aria-label={c.title} src={clipSource(c)} className="aspect-video w-full bg-black object-contain" />
        <figcaption className="flex flex-col gap-2 p-4 text-sm">
          <Link href={`/explore/${c.id}`} prefetch={false} className="font-semibold hover:underline">{c.title}</Link>
          {model && <Link href={`/models/${model.slug}`} className="self-start font-medium text-(--accent) underline-offset-4 hover:underline">{model.name}</Link>}
          {c.prompt && <>
            <p className="line-clamp-3 leading-6">{c.prompt}</p>
            <ActionLink prefetch={false} href={reuse(c)}>Try this prompt</ActionLink>
          </>}
        </figcaption>
      </figure>;
    })}
  </div>;
}

function Workflow() {
  return (
    <Section id="workflow" title="From prompt to finished video">
      <ol className="grid gap-4 md:grid-cols-3">
        {WORKFLOW.map((w, i) => (
          <li key={w.title} className="flex flex-col gap-3 rounded-2xl bg-(--tint) p-6">
            <span className="mb-1 grid size-10 place-items-center rounded-xl bg-indigo-500/10 font-mono text-base font-semibold text-(--accent)">
              {i + 1}
            </span>
            <h3>{w.title}</h3>
            <p className="flex-1 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
              <RichText text={w.body} />
            </p>
            <ActionLink href={w.href}>{w.cta}</ActionLink>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function VideoExamples() {
  const items = [
    {
      title: "Animate a photo",
      body: "Upload a picture and tell it how to move. The [image to video](/image-to-video) models animate it and keep it looking like your photo.",
    },
    {
      title: "Restyle or extend a clip",
      body: "Change the setting, light or style of footage you already have with the [AI video editor](/ai-video-editor), or keep it going with the [video extender](/ai-video-extender).",
    },
  ];
  return (
    <Section id="use-cases" title={home.useCases.title}>
      <Cards items={[...items, ...home.useCases.items]} />
    </Section>
  );
}

function Pricing() {
  return (
    <Section id="pricing" title="Buy credits once or subscribe monthly">
      <p className="max-w-3xl leading-7 text-zinc-700 dark:text-zinc-300">
        Choose a one-time amount from $5 or a monthly plan below. Every dollar buys one credit.
        Credits work across all models and never expire.
      </p>
      <ul className="grid gap-5 md:grid-cols-3">
        {TIERS.map((t) => (
          <li
            key={t.id}
            className="flex flex-col gap-3 rounded-2xl border"
            data-highlight={t.highlight}
          >
            <h3 className="flex items-center justify-between">
              {t.name}
              {t.highlight && (
                <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  Popular
                </span>
              )}
            </h3>
            <p>
              <span className="text-3xl font-semibold tracking-tight">{formatUsd(t.price.month)}</span>
              <span className="text-sm text-zinc-500"> / month</span>
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{formatUsd(t.monthlyCredits)} in credits each month</p>
            <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">{t.tagline}</p>
          </li>
        ))}
      </ul>
      <ActionLink href="/pricing">Compare plans</ActionLink>
    </Section>
  );
}
