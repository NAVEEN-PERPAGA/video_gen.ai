import type { Metadata } from "next";
import Link from "next/link";
import { PlainHeader } from "@/app/_seo/article";
import { type Faq, faqPageLd, JsonLd } from "@/app/_seo/json-ld";
import { modelPageHref, modelPages } from "@/app/_seo/model-pages";
import { ModelTable } from "@/app/_seo/model-table";
import { cheapestPerSecond, modelSpecs, perSecond, usd } from "@/app/_seo/models";
import { Bullets, FaqList, Paragraphs, Section } from "@/app/_seo/sections";
import { PromptBox } from "@/app/_seo/tool-page";
import { SiteFooter } from "@/app/site-footer";
import { getModel } from "@/lib/runware/models";
import { absoluteUrl, OG_IMAGE } from "@/lib/site";

const TITLE = "AI Video and Image Models – Seedance, Muse, Wan & More";
const DESCRIPTION =
  "Compare AI video models by duration, resolution, audio and price. Explore image generation with Muse Image 2 and find prompt examples for each model.";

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

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-12 pb-20">
        <header className="flex max-w-3xl flex-col gap-4">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">AI Video and Image Models</h1>
          <p className="text-lg leading-8 text-zinc-700 dark:text-zinc-300">
            Create a still with Muse Image 2 or compare video models for your next shot. Some hold a scene
            together for 30 seconds or more, some render in 4K, some build a video around your song. Here they all are,
            side by side. Open a model guide for its full specs, prices and prompt tips, or skip the reading and send the
            same prompt to a few of them at once.
          </p>
        </header>

        <div className="max-w-3xl">
          <PromptBox modes />
        </div>

        <article className="mt-6 flex flex-col gap-14">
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
              <ul className="grid gap-4 sm:grid-cols-2">
                {models.map((m) => {
                  const spec = modelSpecs.find((s) => s.id === m.id);
                  return (
                    <li key={m.slug}>
                      <Link
                        href={modelPageHref(m.id)!}
                        className="flex h-full flex-col gap-1.5 rounded-xl border border-black/10 p-5 transition hover:border-indigo-400 dark:border-white/15"
                      >
                        <span className="font-semibold">{m.name}</span>
                        <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">{m.summary}</span>
                        {spec?.fromPerSecond && (
                          <span className="text-sm text-zinc-600 dark:text-zinc-400">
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

          <Section id="choose" title="How to choose an AI video model">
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

          <Section id="faq" title="Frequently asked questions">
            <FaqList faqs={FAQS} />
          </Section>
        </article>
      </main>
      <SiteFooter className="pb-12" />
    </>
  );
}
