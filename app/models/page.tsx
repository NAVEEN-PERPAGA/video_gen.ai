import styles from "@/app/_seo/public.module.css";
import type { Metadata } from "next";
import Link from "next/link";
import { PlainHeader } from "@/app/_seo/article";
import { type Faq, faqPageLd, JsonLd } from "@/app/_seo/json-ld";
import { modelPageHref, modelPages } from "@/app/_seo/model-pages";
import { ModelTable } from "@/app/_seo/model-table";
import { cheapestPerSecond, modelSpecs, perSecond, usd } from "@/app/_seo/models";
import { Bullets, FaqList, Paragraphs, Section } from "@/app/_seo/sections";
import { SiteFooter } from "@/app/site-footer";
import { getModel } from "@/lib/runware/models";
import { absoluteUrl, OG_IMAGE } from "@/lib/site";

const TITLE = "AI Video and Image Models – Seedance, Muse, Wan & More";
const DESCRIPTION =
  "Compare AI image and video models from Google, OpenAI, Meta, Black Forest Labs and more. Explore pricing, reference limits, output sizes and example prompts.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/models" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/models", type: "website", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const longest = [...modelSpecs].sort((a, b) => (b.maxSeconds ?? 0) - (a.maxSeconds ?? 0))[0];
const cheapest = modelSpecs.find((s) => s.fromPerSecond === cheapestPerSecond)!;

/** Makers in the order they first appear in the page list, each with its models. */
const groups = Array.from(
  Map.groupBy(modelPages, (page) => `${page.maker} ${getModel(page.id)!.type} models`),
);

const FAQS: Faq[] = [
  {
    q: "Which AI video model is best?",
    a: "There isn't one winner. [Seedance 2.5](/models/seedance-2-5) is the pick for long, consistent scenes, [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2) for cheap tests and 4K finals, [MiniMax H3](/models/minimax-h3) for cinematic character work and [LTX-2.3 Fast](/models/ltx-2-3-fast) for audio-driven video. The practical answer is to run your prompt on two or three and keep the best take.",
  },
  {
    q: "Which AI video model is cheapest?",
    a: `${cheapest.name} starts at ${usd(cheapestPerSecond)} a second at its lowest resolution. For HD, [LTX-2.3 Fast](/models/ltx-2-3-fast) and [Grok Imagine Video 1.5 Lite](/models/grok-imagine-video-1-5-lite) both cost ${usd(perSecond("lightricks:ltx@2.3-fast", "720p"))} a second at 720p. The composer shows each clip's price before you generate.`,
  },
  {
    q: "Which AI video model makes the longest clips?",
    a: `${longest.name}, at up to ${longest.maxSeconds} seconds in a single generation. Any clip can be made longer with the [AI video extender](/ai-video-extender).`,
  },
  {
    q: "Can I switch models without starting over?",
    a: "Yes. In the studio your prompt and attachments carry over when you change models. Better still, you can add up to three more models to a generation and they all run the same prompt, so you compare the results side by side.",
  },
];

export default function ModelsIndex() {
  return (
    <>
      <PlainHeader />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "AI video and image models",
          itemListElement: modelPages.map((m, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: m.name,
            url: absoluteUrl(`/models/${m.slug}`),
          })),
        }}
      />
      <JsonLd data={faqPageLd(FAQS)} />

      <main className={styles.page}>
        <div className={styles.shell}>
          <header className="mb-12 flex max-w-4xl flex-col gap-5">
            <h1 className={styles.title}>AI Video and <span>Image Models</span></h1>
            <p className={styles.intro}>
              Explore image models for photo edits, illustrations and opening frames, or compare video models
              by clip length, resolution and sound. Each guide includes prices, input limits and a prompt to try.
            </p>
          </header>

          <article className={styles.stack}>
            <Section id="compare" title="Video models at a glance">
              <Paragraphs
                items={[
                  "The longest clip each model makes in one generation, its top resolution, its lowest price per second, whether it generates sound, and what you can start from. Higher resolutions cost more; each model's page lists every tier.",
                ]}
              />
              <ModelTable />
            </Section>

            {groups.map(([title, models]) => (
              <Section key={title} title={title}>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {models.map((m) => {
                    const spec = modelSpecs.find((s) => s.id === m.id);
                    return (
                      <li key={m.slug}>
                        <Link
                          href={modelPageHref(m.id)!}
                          className={styles.collection}
                        >
                          <span className="text-lg font-semibold tracking-tight">{m.name}</span>
                          <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">{m.summary}</span>
                          {spec?.fromPerSecond && (
                            <span className="mt-auto pt-2 text-sm font-medium text-(--accent)">
                              From {usd(spec.fromPerSecond)}/s · up to {spec.maxResolution}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            ))}

            <Section split id="choose" title="How to choose an AI video model">
              <Bullets
                items={[
                  "Testing an idea? Start cheap: a 360p run on [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2), or [LTX-2.5 Fast](/models/ltx-2-5-fast).",
                  "Need a long, consistent scene or an ad? [Seedance 2.5](/models/seedance-2-5) or [Wan 3.0](/models/wan-3-0).",
                  "Animating a photo? [MiniMax H3 Max](/models/minimax-h3-max) or [Grok Imagine Video 1.5](/models/grok-imagine-video-1-5). See [AI image to video](/image-to-video).",
                  "Making a music video? [LTX-2.3 Fast](/models/ltx-2-3-fast) builds the video around your track.",
                  "Need 4K? [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2), [LTX-2.5 Fast](/models/ltx-2-5-fast) or [FLUX 3.1 Video](/models/flux-3-1-video).",
                  "Need one long take? [PixVerse V7](/models/pixverse-v7) runs up to 60 seconds in a single generation.",
                  "Need every clip at 1080p for one flat rate? [Magi-2](/models/magi-2) charges the same per second whatever you attach.",
                  "Building a scene from many references? [Muse Video 2](/models/muse-video-2) takes up to 20 images and 5 voice or music clips, and can edit or extend the result.",
                  "Need someone to talk on camera? [HeyGen Video 1.0](/models/heygen-video-1-0) generates the dialogue and lip sync with the picture.",
                  "Need text on screen? [FLUX 3 Video](/models/flux-3-video) renders titles cleanly.",
                ]}
              />
            </Section>

            <Section split title="When to use an image model before a video model">
              <Paragraphs items={[
                "If you need a particular setting, settle the composition in a still first. For a café scene, use [FLUX 3 Image](/models/flux-3-image) to place the cup on the right with space for a headline. Check the handle, the window reflection and the crop before adding movement.",
                "Bring the chosen frame into [image to video](/image-to-video) and ask for steam rising from the cup. If the movement itself is the experiment, such as a camera diving through clouds, go straight to [text to video](/text-to-video) and test the path before refining the scenery.",
              ]} />
            </Section>

            <Section split id="faq" title="Frequently asked questions">
              <FaqList faqs={FAQS} />
            </Section>
          </article>
        </div>
      </main>
      <SiteFooter wide className="pb-12" />
    </>
  );
}
