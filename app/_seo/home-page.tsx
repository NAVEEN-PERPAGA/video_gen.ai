import styles from "@/app/_seo/public.module.css";
import Image from "next/image";
import Link from "next/link";
import { PlainHeader } from "@/app/_seo/article";
import { articles } from "./articles";
import { GoogleSignInButton } from "@/app/google-sign-in-button";
import { HoverVideo } from "@/app/_seo/hover-video";
import { JsonLd } from "@/app/_seo/json-ld";
import { modelPageBySlug } from "@/app/_seo/model-pages";
import { modelSpecs } from "@/app/_seo/models";
import { ModelTable } from "@/app/_seo/model-table";
import { RichText } from "@/app/_seo/rich-text";
import { Bullets, Cards, FaqList, Paragraphs, Section, Steps } from "@/app/_seo/sections";
import { type Clip, clipModel, clipSource, reuse, latest, comparison } from "@/app/_seo/showcase";
import { RelatedTools, ToolJsonLd } from "@/app/_seo/tool-page";
import { home } from "@/app/_seo/tools";
import { SiteFooter } from "@/app/site-footer";
import imageToVideoArt from "@/assets/images/image-to-video-2-3.png";
import videoToVideoArt from "@/assets/images/video-to-video-2-3.png";
import { LIMITS } from "@/lib/editor/timeline";
import { formatUsd, TIERS } from "@/lib/plans";
import { distinctVideoModels, imageModels, organisationLogos } from "@/lib/runware/models";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

const comparisonPrompt = {
  prompt: "A cyclist rides through a puddle on a wet city street at dusk, low tracking shot, neon reflections",
  model: "seedance-2-5",
};

/** Every organisation with a model in the studio and a logo to show, video makers first. */
const MAKERS = [...new Set([...distinctVideoModels, ...imageModels].map((m) => m.organisation))].filter(
  (org) => organisationLogos[org],
);

const WORKFLOW = [
  {
    title: "Generate",
    body: `${distinctVideoModels.length} video models and ${imageModels.length} image models behind one prompt box. Start from text, a photo, a clip or a song, and send the same prompt to up to four models at once.`,
    href: "/generate",
    cta: "Open the studio",
  },
  {
    title: "Edit on a timeline",
    body: `Bring your best takes into the [timeline editor](/edit). Trim and reorder them, add captions and your own music, in 16:9, 9:16 or 1:1, up to ${LIMITS.durationSeconds / 60} minutes long.`,
    href: "/edit",
    cta: "Open the editor",
  },
  {
    title: "Export and post",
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
    <>
      <PlainHeader />
      <main className={styles.page}>
        <Hero />
        <div className={`${styles.shell} ${styles.stack}`}>
          {examples.length > 0 && <Showcase clips={examples} />}
          <Section id="compare" title="One prompt, different AI video models">
            {matched.length ? <>
              <blockquote className="max-w-3xl leading-7">{matched[0].prompt}</blockquote>
              <ClipGrid clips={matched} />
            </> : <>
              <p>Try this camera test in the studio. Choose Compare and add Seedance, Kling, Wan and Gemini. Match the duration and resolution where possible.</p>
              <blockquote className="rounded-xl bg-indigo-500/10 p-5 leading-7">{comparisonPrompt.prompt}</blockquote>
              <Link prefetch={false} className="self-start font-medium text-(--accent) underline-offset-4 hover:underline" href={{pathname:"/generate", query:{prompt:comparisonPrompt.prompt,model:comparisonPrompt.model}}}>Start with Seedance →</Link>
            </>}
            <p>Watch the same moment in each take. Does the subject keep its shape? Does the camera follow the requested path? Replay with sound to check timing.</p>
            <Link className="self-start font-medium text-(--accent) underline-offset-4 hover:underline" href="/blog/seedance-vs-kling">Compare Seedance and Kling settings and costs →</Link>
          </Section>
          <Makers />
          <Workflow />
          <Illustrations />

          <article className="grid gap-12 lg:grid-cols-2 lg:gap-x-16">
            <div className="lg:col-span-2">
              <Section id="how-to" title={home.howTo.title}>
                <Steps steps={home.howTo.steps} />
              </Section>
            </div>
            {home.sections.map((s) => (
              <Section key={s.title} title={s.title}>
                {s.paragraphs && <Paragraphs items={s.paragraphs} />}
                {s.bullets && <Bullets items={s.bullets} />}
              </Section>
            ))}
          </article>

          {home.models && (
            <Section id="models" title={home.models.title}>
              <div className="max-w-3xl">
                <Paragraphs items={[home.models.intro]} />
              </div>
              <ModelTable models={models} />
              <Link className="self-start font-medium text-(--accent) underline-offset-4 hover:underline" href="/models">Compare all {modelSpecs.length} video models →</Link>
            </Section>
          )}

          <Pricing />

          <article className="grid gap-12 xl:grid-cols-2 xl:gap-14">
            <Section id="use-cases" title={home.useCases.title}>
              <Cards items={home.useCases.items} />
            </Section>
            <Section id="faq" title="Frequently asked questions">
              <FaqList faqs={home.faqs} />
            </Section>
          </article>

          <Section id="guides" title="Video generation guides">
            <Cards items={articles.slice(0, 4).map(a => ({
              title: a.h1,
              body: `${a.description} [Read the guide](${a.path})`,
            }))} />
            <Link className="self-start font-medium text-(--accent) underline-offset-4 hover:underline" href="/blog">All guides</Link>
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
    </>
  );
}

function Hero() {
  const split = home.h1.indexOf(" with ");
  return (
    <section className="border-b border-(--line)">
      <div className="mx-auto flex w-[90%] flex-col items-center gap-6 py-12 text-center sm:py-16 lg:py-20">
        <p className="rounded-full border border-indigo-500/15 bg-indigo-500/5 px-3.5 py-1.5 text-xs font-medium text-indigo-700 sm:text-sm dark:text-indigo-300">
          {distinctVideoModels.length} video models · {imageModels.length} image models · one prompt box
        </p>
        <h1 className="max-w-5xl text-[clamp(2.5rem,6vw,5.25rem)] leading-[1.03] font-semibold tracking-[-0.055em] text-balance">
          {split < 0 ? home.h1 : (
            <>{home.h1.slice(0, split)}<span className="block text-(--accent)">{home.h1.slice(split)}</span></>
          )}
        </h1>
        <p className={styles.intro}>
          <RichText text={home.intro} />
        </p>

        <div className="mt-1 [&_button]:h-12 [&_button]:rounded-full [&_button]:px-6 [&_button]:shadow-md [&_button]:shadow-indigo-500/10">
          <GoogleSignInButton next="/generate" label="Continue with Google" />
        </div>
      </div>
    </section>
  );
}

function Makers() {
  return (
    <section aria-labelledby="makers" className="flex flex-col items-center gap-6 border-y border-(--line) py-10 text-center">
      <h2 id="makers" className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
        Models from the labs behind the best AI video and images
      </h2>
      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-3">
        {MAKERS.map((org) => {
          const logo = organisationLogos[org];
          const tile = logo.tile === "dark" ? "bg-zinc-900 ring-white/10" : "bg-white ring-black/10";
          return (
            <li key={org} className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              <span className={`flex size-7 items-center justify-center rounded-md p-1 ring-1 ${tile}`}>
                <Image src={logo.src} alt="" className={`size-full object-contain ${logo.invert ? "invert" : ""}`} />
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
  return <Section id="showcase" title="AI video generator examples">
    <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${clips.length <= 4 ? "lg:grid-cols-4" : clips.length === 5 ? "lg:grid-cols-5" : "xl:grid-cols-6"}`}>
      {clips.map(c => (
        <HoverVideo
          key={c.id}
          poster={c.thumbnailUrl || undefined}
          label={c.title}
          src={clipSource(c)}
        />
      ))}
    </div>
    <Link href="/explore" className="self-start font-medium text-(--accent) underline-offset-4 hover:underline">Explore more videos and prompts →</Link>
  </Section>;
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
            <Link prefetch={false} className="font-medium text-indigo-700 dark:text-indigo-300" href={reuse(c)}>Try this prompt →</Link>
          </>}
        </figcaption>
      </figure>;
    })}
  </div>;
}

function Workflow() {
  return (
    <Section id="workflow" title="From first idea to finished video, all in one tab">
      <ol className="grid gap-4 md:grid-cols-3">
        {WORKFLOW.map((w, i) => (
          <li key={w.title} className="flex flex-col gap-3 rounded-2xl bg-(--tint) p-6">
            <span className="mb-1 grid size-10 place-items-center rounded-xl bg-indigo-500/10 font-mono text-base font-semibold text-(--accent)">
              {i + 1}
            </span>
            <h3 className="text-lg font-semibold">{w.title}</h3>
            <p className="flex-1 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
              <RichText text={w.body} />
            </p>
            <Link href={w.href} className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              {w.cta} →
            </Link>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Illustrations() {
  const items = [
    {
      art: imageToVideoArt,
      alt: "A photo of a hiker at a mountain lake turned into a video of her raising her arms at sunset",
      title: "Bring a photo to life",
      body: "Upload a picture and tell it how to move. The [image to video](/image-to-video) models animate it and keep it looking like your photo.",
    },
    {
      art: videoToVideoArt,
      alt: "A skateboarding clip restyled from a plain sky to a sunset skatepark with palm trees",
      title: "Give a clip a new look",
      body: "Change the setting, light or style of footage you already have with the [AI video editor](/ai-video-editor), or keep it going with the [video extender](/ai-video-extender).",
    },
  ];
  return (
    <section aria-label="Examples" className="grid gap-6 sm:grid-cols-2">
      {items.map((it) => (
        <figure key={it.title} className="flex flex-col overflow-hidden rounded-3xl border border-(--line) bg-(--surface) xl:grid xl:grid-cols-2 xl:items-center">
          <Image
            src={it.art}
            alt={it.alt}
            sizes="(min-width: 1024px) 480px, (min-width: 640px) 50vw, 100vw"
            className="aspect-[4/5] h-auto w-full object-cover object-top xl:aspect-[2/3] xl:h-full"
          />
          <figcaption className="flex flex-col gap-3 p-6 sm:p-7">
            <span className="text-2xl font-semibold tracking-tight">{it.title}</span>
            <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
              <RichText text={it.body} />
            </span>
          </figcaption>
        </figure>
      ))}
    </section>
  );
}

function Pricing() {
  return (
    <Section id="pricing" title="Simple pricing, paid in credits">
      <p className="max-w-3xl leading-7 text-zinc-700 dark:text-zinc-300">
        Every plan unlocks every model. It adds its price in credits to your wallet each month, and one credit buys
        one dollar of generation. Rather not subscribe? Buy a one-time top-up instead. Either way, credits never expire.
      </p>
      <ul className="grid gap-5 md:grid-cols-3">
        {TIERS.map((t) => (
          <li
            key={t.id}
            className={`flex flex-col gap-3 rounded-2xl border p-6 ${t.highlight ? "border-indigo-400 bg-indigo-500/5 ring-1 ring-indigo-400" : "border-(--line) bg-(--surface)"}`}
          >
            <p className="flex items-center justify-between font-semibold">
              {t.name}
              {t.highlight && (
                <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  Popular
                </span>
              )}
            </p>
            <p>
              <span className="text-3xl font-semibold tracking-tight">{formatUsd(t.price.month)}</span>
              <span className="text-sm text-zinc-500"> / month</span>
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{formatUsd(t.monthlyCredits)} in credits each month</p>
            <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">{t.tagline}</p>
          </li>
        ))}
      </ul>
      <Link href="/pricing" className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
        Compare plans →
      </Link>
    </Section>
  );
}
