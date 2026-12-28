import { Article, articleMetadata } from "@/app/_seo/article";
import { bestGenerators } from "@/app/_seo/articles";
import type { Faq } from "@/app/_seo/json-ld";
import { RichText } from "@/app/_seo/rich-text";
import { Bullets, Paragraphs, Section } from "@/app/_seo/sections";

export const metadata = articleMetadata(bestGenerators);

/*
 * Plans change often. Before publishing (and at every update), check each
 * tool's pricing page and adjust the "Access" lines; bump `updated` in
 * app/_seo/articles.ts when you do.
 */
const tools: {
  name: string;
  bestFor: string;
  access: string;
  about: string[];
  watchOut: string;
}[] = [
  {
    name: "VideoGenEditor (our tool)",
    bestFor: "Comparing many top models in one place",
    access: "Pay per clip with credits",
    about: [
      "Full disclosure: this one is ours, so take our opinion with that in mind. Instead of one model, [VideoGenEditor](/) puts Seedance 2.5, Kling 4.0, Wan 3.0, LTX-2.5, MiniMax H3, Gemini Omni Flash, FLUX 3 Video and more behind one prompt box. You can send the same idea to up to four of them at once and keep whichever result you like best.",
      "It handles [text to video](/text-to-video), [image to video](/image-to-video) and audio-driven [music videos](/ai-music-video-generator), has an [AI video editor](/ai-video-editor) and a [video extender](/ai-video-extender) for footage you already have, and a [timeline editor](/edit) to cut everything together and export.",
    ],
    watchOut:
      "Each take uses credits. Check the estimate before you generate, especially when comparing several models at once.",
  },
  {
    name: "Google Veo (in Gemini and Flow)",
    bestFor: "Realistic footage with native sound",
    access: "Gemini or Flow, with limits by plan",
    about: [
      "Veo is about as realistic as AI video gets right now. It generates dialogue, sound effects and music along with the picture. You use it through the Gemini app or Flow, Google's filmmaking tool.",
    ],
    watchOut: "Check which models and generation limits your Google AI plan includes.",
  },
  {
    name: "OpenAI Sora",
    bestFor: "Creative, social-style clips with sound",
    access: "Availability varies by region",
    about: [
      "Sora makes short videos with sound from text or images, and it's built around a social app where people remix each other's clips. It handles physics well and shines with playful ideas and cameo-style videos.",
    ],
    watchOut: "Check your usage cap and whether downloads include a watermark.",
  },
  {
    name: "Kling AI",
    bestFor: "Smooth, cinematic motion and people",
    access: "Credit-based generation",
    about: [
      "Kling, from Kuaishou, is a favourite for people in motion: dancing, walking, turning to camera. It also does cinematic camera moves well, and the web app bundles text-to-video, image-to-video, lip sync and effects.",
    ],
    watchOut: "Queues can get long at busy times. Check the watermark policy before you export.",
  },
  {
    name: "Hailuo AI (MiniMax)",
    bestFor: "Expressive, dramatic shots from one image",
    access: "Account credits",
    about: [
      "Hailuo is the consumer app for MiniMax's video models. It's known for expressive faces, energetic action and a strong image-to-video mode. (You can also use MiniMax H3 models [on VideoGenEditor](/image-to-video).)",
    ],
    watchOut: "Check the maximum resolution and clip length for your plan before planning a longer shot.",
  },
  {
    name: "Runway",
    bestFor: "Professional control and editing tools",
    access: "Subscription plans with credits",
    about: [
      "Runway pairs its Gen and Aleph models with a full creative toolkit: video-to-video, camera controls, references and the kind of editing tools professional studios rely on.",
    ],
    watchOut: "Multiple takes can use up your credits quickly. Budget for revisions as well as the final render.",
  },
  {
    name: "Luma Dream Machine",
    bestFor: "Fast ideation and polished camera moves",
    access: "Generation limits by plan",
    about: [
      "Luma's Ray models make smooth, cinematic clips with good camera control and keyframes. The board-style interface is pleasant to brainstorm in.",
    ],
    watchOut: "Check the watermark and commercial use rules for your plan before starting a client project.",
  },
  {
    name: "Pika",
    bestFor: "Fun effects and social content",
    access: "Monthly credit limits",
    about: [
      "Pika leans into fun, social-first features: effects that squish, inflate or transform things, scene ingredients, and quick edits to clips you already have.",
    ],
    watchOut: "The newest models and higher resolutions are usually kept for paid plans.",
  },
  {
    name: "PixVerse",
    bestFor: "Templates and trending effects",
    access: "Daily credit limits",
    about: [
      "PixVerse is quick, and it has a big library of viral templates and effects on top of regular text- and image-to-video, on the web and on mobile.",
    ],
    watchOut: "Popular templates can make clips look alike. Customize the source image and timing to give yours a distinct look.",
  },
  {
    name: "Open-source models (Wan and LTX-Video)",
    bestFor: "Custom workflows on your own GPU",
    access: "Local installation",
    about: [
      "Alibaba (Wan) and Lightricks (LTX-Video) publish model weights you can run on your own hardware with tools like ComfyUI.",
    ],
    watchOut:
      "You'll need a powerful graphics card and an afternoon for setup. If you don't have the hardware, the hosted versions (Wan 3.0 and LTX-2.5) run [in your browser here](/text-to-video).",
  },
];

const faqs: Faq[] = [
  {
    q: "Should I run a video model locally or use a hosted tool?",
    a: "A hosted tool lets you generate in a browser. Running Wan or LTX-Video locally gives you control over the workflow, but you need a compatible GPU and time to set it up.",
  },
  {
    q: "How can I export a video without a watermark?",
    a: "Check the export settings and plan details before rendering. Download a short test clip to confirm the result.",
  },
  {
    q: "How do I generate my first AI video?",
    a: "Describe one scene, including the subject, the action and how the camera moves. Start with a short take. Our guide on [how to make an AI video](/blog/how-to-make-ai-video) covers the next steps.",
  },
  {
    q: "What is the best AI video tool overall?",
    a: "There isn't one. The top spot changes hands every few months, and each model is good at different things. That's why trying several side by side, which is what [VideoGenEditor](/) is built for, usually beats committing to one.",
  },
  {
    q: "Can I use AI videos commercially?",
    a: "It depends on the tool and the plan. Some plans are for personal use only, so read the terms before you put a clip in an ad or a client project.",
  },
];

export default function BestAiVideoGenerators() {
  return (
    <Article article={bestGenerators} faqs={faqs}>
      <Section title="The short answer">
        <Paragraphs
          items={[
            "Choose a generator based on the shot you need. For realistic footage with sound, start with Google Veo. For a portrait that needs a subtle change of expression, try Hailuo. To compare several models with the same prompt, use [our AI video generator](/).",
            "Check each tool's pricing page for current limits before you commit.",
          ]}
        />
      </Section>

      <Section title="Quick comparison">
        <div className="overflow-x-auto rounded-xl border border-black/10 dark:border-white/15">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-black/[0.03] dark:bg-white/[0.05]">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Tool</th>
                <th scope="col" className="px-4 py-3 font-semibold">Best for</th>
                <th scope="col" className="px-4 py-3 font-semibold">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10 dark:divide-white/15">
              {tools.map((t) => (
                <tr key={t.name}>
                  <th scope="row" className="px-4 py-3 font-medium">{t.name}</th>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{t.bestFor}</td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{t.access}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="What we looked at">
        <Bullets
          items={[
            "Cost: how many takes can you make within your budget at the resolution you need?",
            "Quality: how real it looks, how it moves, and how closely it follows the prompt.",
            "Control: image-to-video, reference images, camera moves, editing and extending.",
            "The catches: watermarks, resolution caps, queues and limits on commercial use.",
          ]}
        />
      </Section>

      <Section title="The 10 best AI video generators">
        <ol className="flex flex-col gap-10">
          {tools.map((t, i) => (
            <li key={t.name} className="flex flex-col gap-3">
              <h3 className="text-xl font-semibold">
                {i + 1}. {t.name}
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                <span className="font-medium text-foreground">Best for:</span> {t.bestFor} ·{" "}
                <span className="font-medium text-foreground">Access:</span> {t.access}
              </p>
              <Paragraphs items={t.about} />
              <p className="rounded-lg bg-amber-500/10 px-4 py-3 leading-7 text-zinc-800 dark:text-zinc-200">
                <span className="font-medium">Watch out: </span>
                <RichText text={t.watchOut} />
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Honourable mentions: AI video makers for editing">
        <Paragraphs
          items={[
            "CapCut and Canva aren't really video generators, but both add AI features (captions, background removal, text-to-video templates) to easy editors. They're a handy place to stitch your AI clips into a finished video with music and subtitles.",
          ]}
        />
      </Section>

      <Section title="How to choose">
        <Bullets
          items={[
            "Testing an idea? Try a short draft before committing to a longer render.",
            "Need realism and sound? Try Veo or Sora, or Seedance 2.5 and Wan 3.0 with native audio [on VideoGenEditor](/text-to-video).",
            "Animating photos? Pick a strong [image to video](/image-to-video) model.",
            "Making ads? Look for reference images, which keep your product accurate. Our [AI UGC video generator](/ai-ugc-video-generator) is set up for this.",
            "Want to customize your workflow? Run an open-source model on your own machine.",
          ]}
        />
      </Section>

      <Section title="A quick comparison you can run with your own footage">
        <Paragraphs
          items={[
            "Choose one shot you expect to make often. A shop might use a close-up of a hand picking up a jar. A travel channel might use a pan from a hotel window to a busy street. Write down the detail that would make you reject the clip, such as a changed logo or a horizon that tilts.",
            "Make two drafts with each shortlisted generator using the same brief. Record how many takes preserve that detail, how long you waited and how much you spent. If both tools pass, check the exported files at the size you plan to publish. The [cost per usable second](/blog/ai-video-generation-cost) can settle a close choice.",
          ]}
        />
      </Section>
    </Article>
  );
}
