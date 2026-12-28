import type { Faq } from "@/app/_seo/json-ld";
import { imageModelPages } from "./image-model-pages";
import { perSecond, usd, videoModel } from "@/app/_seo/models";

/**
 * Copy for the model pages (/models/<slug>). Specs and prices on the page are
 * read from the model registries. This file holds what the data can't say:
 * what each model is good at, its limits, and how to prompt it.
 *
 * Write it in our own words. The model files' descriptions are copied from
 * Runware's docs, so reusing them would be duplicate content.
 * Keep every claim true to the model file (inputs, lengths, sizes, settings).
 */

export interface ModelPage {
  /** The model's AIR id. */
  id: string;
  slug: string;
  /** When this page's copy last changed; its sitemap lastModified. Bump it only when you edit this entry. */
  updated: string;
  /** How the copy names it (the model files say "Wan3.0"). */
  name: string;
  maker: string;
  /** <title>, 60 characters or fewer. */
  title: string;
  /** Meta description, about 150 characters. */
  description: string;
  h1: string;
  /** One line for the /models index. */
  summary: string;
  intro: string;
  /** Generates sound with the picture. */
  audio: boolean;
  strengths: string[];
  bestFor: { title: string; body: string }[];
  limits: string[];
  prompt: { text: string; note: string };
  faqs: Faq[];
  /** Other model pages to suggest, by slug, with why. */
  alternatives: { slug: string; why: string }[];
  /** Tool pages this model suits, by path. */
  tools: string[];
}

const SEEDANCE = "bytedance:seedance@2.5";
const SEEDANCE_FLASH = "bytedance:seedance@2.5-flash";
const SEEDANCE_MINI = "bytedance:seedance@2.0-mini";
const WAN = "alibaba:wan@3.0";
const WAN_PRIME = "alibaba:wan@3.0-prime";
const GEMINI = "google:gemini@omni-flash-1.2";
const LTX_25 = "lightricks:ltx@2.5-fast";
const LTX_23 = "lightricks:ltx@2.3-fast";
const H3 = "minimax:h3@0";
const H3_MAX = "minimax:h3@max";
const H3_TURBO = "minimax:h3@max-turbo";
const H3_FAST = "minimax:h3@fast";
const H3_HIGHSPEED = "minimax:h3@highspeed";
const H3_LITE = "minimax:h3@lite";
const FLUX = "bfl:flux@3-video";
const FLUX_31 = "bfl:flux@3.1-video";
const HEYGEN = "heygen:video@1.0";
const HAPPYHORSE = "alibaba:happyhorse@1.1";
const HAPPYWAN = "alibaba:happywan@0";
const HAPPYWAN_PRIME = "alibaba:happywan@prime";
const GROK = "xai:grok-imagine@video-1.5";
const GROK_LITE = "xai:grok-imagine@video-1.5-lite";
const KLING = "klingai:kling-video@4.0";
const KLING_FLASH = "klingai:kling-video@4.0-flash";
const KLING_45 = "klingai:kling-video@4.5-preview";
const PIXVERSE = "pixverse:pixverse@7";
const MAGI = "sand-ai:magi@2";
const MUSE = "meta:muse-video@2";

/** "$0.10" for a model's rate at a tier, per second. */
const rate = (id: string, tier: string) => usd(perSecond(id, tier));
/** "$1.20" for a clip of `seconds` at a tier. */
const clip = (id: string, tier: string, seconds: number) => usd(perSecond(id, tier) * seconds);
/** A model's pricing record, for surcharges and special modes. */
const pricing = (id: string) => videoModel(id).pricing!;
const fluxDraft = usd(pricing(FLUX).draft!.perSecond);
const fluxVideoInput = usd(pricing(FLUX).videoInput!["720p"]);
const h3Images = pricing(H3).perInputImage!;
// MiniMax H3 bills input video at one flat rate.
const h3VideoInput = usd(pricing(H3).inputVideoPerSecond as number);
const h3HighspeedImages = pricing(H3_HIGHSPEED).perInputImage!;
const h3LiteImages = pricing(H3_LITE).perInputImage!;
const grokImage = usd(pricing(GROK).perInputImage!.price);
const grokLiteImage = usd(pricing(GROK_LITE).perInputImage!.price);
const klingVideoInput = usd(pricing(KLING).videoInput!["1080p"]);
const klingFlashVideoInput = usd(pricing(KLING_FLASH).videoInput!["720p"]);
// HappyWan bills each second of input video again at the output's tier rate.
const happywanVideoInput = usd((pricing(HAPPYWAN).inputVideoPerSecond as Record<string, number>)["720p"]);
// HappyWan Prime bills input video at 60% of the output's tier rate.
const happywanPrimeVideoInput = usd((pricing(HAPPYWAN_PRIME).inputVideoPerSecond as Record<string, number>)["720p"]);
// FLUX 3.1 Video: fast mode has its own, slightly lower rates; any reference switches to the reference rates.
const flux31Fast = (tier: string) => usd(pricing(FLUX_31).bySetting!.rates.fast[tier]);
const flux31Reference = (tier: string) => usd(pricing(FLUX_31).videoInput![tier]);
/** FLUX 3.1 Video's launch discount, while it lasts at build time; the line drops out once the generator removes it or it ends. */
const flux31Promo = pricing(FLUX_31).promo;
const flux31PromoLine =
  flux31Promo && new Date() <= new Date(`${flux31Promo.until}T23:59:59`)
    ? [`Launch offer: ${flux31Promo.label}. The price table shows the regular rates, and the composer applies the discount to your estimate.`]
    : [];
// HeyGen Video 1.0: references switch to the reference rates, reference images after the free ones cost extra,
// and each second of reference video is billed again at the tier's rate.
const heygenReference = (tier: string) => usd(pricing(HEYGEN).videoInput![tier]);
const heygenImages = pricing(HEYGEN).perInputImage!;
/** Kling 4.5 Preview's launch sale, while it lasts at build time, like FLUX 3.1's above. */
const kling45Promo = pricing(KLING_45).promo;
const kling45PromoLine =
  kling45Promo && new Date() <= new Date(`${kling45Promo.until}T23:59:59`)
    ? [`Launch offer: ${kling45Promo.label}. The price table shows the regular rates, and the composer applies the discount to your estimate.`]
    : [];
const heygenVideoInput = (tier: string) => usd((pricing(HEYGEN).inputVideoPerSecond as Record<string, number>)[tier]);

export const modelPages: ModelPage[] = [
  {
    id: "bytedance:seedance@2.6-flash",
    slug: "seedance-2-6-flash",
    updated: "2026-12-28",
    name: "Seedance 2.6 Flash",
    maker: "ByteDance",
    title: "Seedance 2.6 Flash AI Video Generator – Pricing & Prompts",
    description: "Create 4–30 second videos with ByteDance Seedance 2.6 Flash at 720p or 1080p. Compare prices, try a sample prompt and learn how to edit or extend a clip.",
    h1: "Seedance 2.6 Flash AI video generator",
    summary: "Try several takes at 720p or 1080p with synchronized sound and up to 30 seconds per clip.",
    intro: "Seedance 2.6 Flash is ByteDance’s lower-cost option for trying different takes of the same shot. Start with a prompt or a still image, then vary the camera move or the timing. Each clip runs 4 to 30 seconds at 24 fps, with optional synchronized audio.",
    audio: true,
    strengths: [
      "Set the first and last frames to plan a reveal. For a product shot, start with a closed box and end with the product in view.",
      "Use a reference video to guide movement and an image to show what the subject should look like.",
      "Give sound a cue the viewer can see, like a bell ringing as a shop door swings open.",
    ],
    bestFor: [
      { title: "Product demos", body: "Show one action in close-up, such as a fountain pen drawing its first line of ink." },
      { title: "Social video", body: "Try two openings for a vertical clip. Keep the subject and setting fixed and change only the first camera move." },
      { title: "Extending a shot", body: "Add a few seconds after the main action so the viewer has time to read a caption." },
    ],
    limits: [
      "Choose 720p or 1080p. For 4K output, use [Seedance 2.6](/models/seedance-2-6).",
      "Use first and last frames separately from reference media and input video. With a frame or input clip, choose a resolution preset so the source sets the aspect ratio.",
      "The prices above apply to text and image prompts. An input clip or a reference video raises the per-second rate.",
    ],
    prompt: {
      text: "Five seconds, one continuous shot. A silver bicycle bell fills the foreground against a softly blurred flower market. A thumb flicks the lever. The bell rings once, clear and bright. As the note fades, pull back to reveal a basket full of yellow tulips.",
      note: "Listen for the ring as the thumb moves. If the camera pulls back too early, ask it to hold the close-up for the first two seconds.",
    },
    faqs: [
      { q: "How does Seedance 2.6 Flash compare with Seedance 2.6?", a: "Both can make 30-second clips with sound. Flash costs less per second at 720p and 1080p. The standard model also supports 4K." },
      { q: "Can I change an existing video and keep its length?", a: "Yes. Upload the clip, choose Edit and leave duration on Auto. Describe the change you want, such as replacing the flowers in the basket while keeping the camera movement." },
    {
      q: "How can I test sound timing in a Seedance 2.6 Flash draft?",
      a: "Use a close-up where you can see the cause of the sound. For a bicycle bell, ask for one thumb movement and one ring with a quiet pause on either side. Check when the ring starts. The sound can keep fading after the hand moves away. Try the [clap and dialogue test](/blog/ai-video-sound-test) for speech.",
    },
    ],
    alternatives: [
      { slug: "seedance-2-6", why: "Render a shot in 4K for a larger screen." },
      { slug: "seedance-2-5-flash", why: "Test a composition at 480p." },
      { slug: "pixverse-v7", why: "Make a continuous shot longer than 30 seconds." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor", "/ai-video-extender"],
  },
  {
    id: "bytedance:seedance@2.6",
    slug: "seedance-2-6",
    updated: "2026-12-28",
    name: "Seedance 2.6",
    maker: "ByteDance",
    title: "Seedance 2.6 AI Video Generator – 4K Video with Sound",
    description: "Create 4K videos up to 30 seconds with ByteDance Seedance 2.6. Compare prices, try a camera motion prompt, or edit and extend your own footage.",
    h1: "Seedance 2.6 AI video generator",
    summary: "Fast action, camera moves and synchronized sound in clips up to 30 seconds at 4K.",
    intro: "Use ByteDance’s Seedance 2.6 to follow a moving subject through a shot. Start with a prompt, anchor the action with first and last frames, or upload footage to edit or extend. You can generate up to 30 seconds in 4K with synchronized sound.",
    audio: true,
    strengths: [
      "Describe the subject’s motion and the camera’s path separately. Try a low tracking shot that rises as a cyclist crests a hill.",
      "Set the opening and closing compositions with two stills. You can make them in [Muse Image 2](/models/muse-image-2).",
      "Use numbered references such as @Image1 for a character and @Image2 for a location.",
    ],
    bestFor: [
      { title: "Sports and action", body: "Follow a runner around a bend, then hold the camera still as they cross the finish line." },
      { title: "Product reveals", body: "Start on a close-up of a detail and end on a full product shot with room for a headline." },
      { title: "Longer takes", body: "Choose Extend to give a scene a few more seconds before the cut." },
    ],
    limits: [
      "Choose either frame images or reference media. You also need to remove frame images before attaching a clip to edit.",
      "With a frame or input video, choose a resolution tier and let the source set the shape.",
      "The pricing table covers text and image prompts. An input video or reference video uses a higher rate.",
    ],
    prompt: {
      text: "One continuous five-second shot at a skatepark after rain. Track alongside a skater at wheel height. As she jumps a puddle, tilt up to keep the board in frame. Hold on the landing as water sprays toward the lens. Wheels rattle over concrete, then a sharp splash.",
      note: "Try the shot at 720p first. If the camera loses the board, remove the tilt and keep the camera parallel to the skater for the whole take.",
    },
    faqs: [
      { q: "What changed from Seedance 2.5 to 2.6?", a: "Seedance 2.6 adds 4K output and improves fast motion and camera control. Both versions support 30-second clips. [Seedance 2.5](/models/seedance-2-5) also offers a lower-cost 480p setting." },
      { q: "Can I change a clip without making it longer?", a: "Yes. Attach the clip, choose Edit and leave duration on Auto. Describe what should change and what should stay in place. Choose Extend when you want new footage after the last frame." },
    {
      q: "How can I keep a fast subject in frame during a tracking shot?",
      a: "Describe the distance between the camera and the subject. For a skateboarding shot, ask the camera to travel parallel to the board with both wheels visible. Leave room ahead of the front wheel. If the rider accelerates, say whether the camera should match that speed or let the rider exit.",
    },
    ],
    alternatives: [
      { slug: "seedance-2-6-flash", why: "Try several takes at a lower price per second in 720p or 1080p." },
      { slug: "seedance-2-5", why: "Try a composition at 480p before spending more on a final shot." },
      { slug: "gemini-omni-flash-1-2", why: "Draft at 360p and render a short clip in 4K." },
      { slug: "pixverse-v7", why: "Generate a continuous take up to 60 seconds long." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor", "/ai-video-extender"],
  },
  {
    id: "meta:muse@image-2",
    slug: "muse-image-2",
    updated: "2026-12-28",
    name: "Muse Image 2",
    maker: "Meta",
    title: "Meta Muse Image 2 – AI Image Generator and Editor",
    description: "Generate images and edit photos with Meta Muse Image 2. Combine up to 10 references, try a poster prompt and check output sizes and pricing per image.",
    h1: "Meta Muse Image 2 AI image generator and editor",
    summary: "Make posters, product photos and first frames from text and up to 10 reference images.",
    intro: "Give Muse Image 2 a product photo, a location and a few words about the light. Meta’s image model can combine those references into a new scene or edit a single photo. You can also start with text alone.",
    audio: false,
    strengths: [
      "Assign each reference a job. Ask for the bottle from @Image1 on the table from @Image2, lit like @Image3.",
      "For a local edit, name the detail to change and the details to preserve, such as the label, reflections and camera angle.",
      "Set a headline in quotation marks and describe where it belongs in the layout.",
    ],
    bestFor: [
      { title: "Product photos", body: "Reuse one pack shot across different settings while keeping the product shape and label consistent." },
      { title: "Event posters", body: "Try a few layouts with the same short headline. Check spelling and dates before printing." },
      { title: "Video storyboards", body: "Compose a wide opening frame, then animate it with [Muse Video 2](/models/muse-video-2) or [Seedance 2.6](/models/seedance-2-6)." },
    ],
    limits: [
      "Include a prompt even when you upload a photo. Reference numbers follow the order of the attachments.",
      "Keep the aspect ratio between 1:4 and 4:1. The model rounds each side up to a multiple of 16 before checking the ratio and the total of 262,144 to 4,608,000 pixels.",
    ],
    prompt: {
      text: "Design a portrait concert poster on warm cream paper. A red ferry crosses a navy harbor at dusk. Its wake forms five thin lines like a musical staff. Across the top, print “NIGHT FERRY” in bold navy capitals. Leave the bottom quarter blank for venue details. Two ink colors, slightly grainy screen print.",
      note: "Try 1024 × 1280 for this poster. To adapt it to a real venue, attach a waterfront photo and ask Muse to use the skyline from @Image1.",
    },
    faqs: [
      { q: "How do I combine two photos in Muse Image 2?", a: "Attach both photos in the studio. Refer to the first as @Image1 and the second as @Image2. For example, place the chair from @Image1 beside the window in @Image2 and match the direction of the shadows." },
      { q: "What size should I use for a video’s first frame?", a: "Try 1920 × 1080 for landscape or 1080 × 1920 for portrait. Save the result and attach it as the first frame in [image to video](/image-to-video)." },
    {
      q: "How do I leave room for a headline on an AI poster?",
      a: "Sketch the text area into your description. For the ferry poster, keep the boat and harbour in the bottom half and ask for open cream paper above the horizon. Place a rough copy of the real headline over the draft to check the space before refining the artwork.",
    },
    ],
    alternatives: [
      { slug: "muse-image", why: "Use the original Muse model with a 2K reference preset." },
      { slug: "flux-3-1-image", why: "Use a mask to narrow an edit to part of a photo." },
    ],
    tools: [],
  },
  {
    id: SEEDANCE,
    slug: "seedance-2-5",
    updated: "2026-12-28",
    name: "Seedance 2.5",
    maker: "ByteDance",
    title: "Seedance 2.5 AI Video Generator – Try It Online",
    description:
      "Use ByteDance's Seedance 2.5 online: 30-second clips, up to 30 reference images, edit and extend modes, and sound. Specs, prices and prompt tips.",
    h1: "Seedance 2.5: ByteDance's AI Video Model for Long, Consistent Scenes",
    summary: "Long, consistent scenes up to 30 seconds, huge reference sets, and edit and extend modes.",
    intro:
      "Seedance 2.5 is ByteDance's high-end video model, and it's the one to reach for when a shot has to hold together. It makes continuous clips of up to 30 seconds in one go, keeps people and products looking the same from start to finish, and follows long, detailed prompts closely. It can also edit or extend footage you already have.",
    audio: true,
    strengths: [
      "Clips of 4 to 30 seconds in a single generation.",
      "Big reference sets: up to 30 images, 10 videos and 10 audio clips to pin down characters, products, style and sound.",
      "Close instruction following, including multi-part prompts and prompts in other languages.",
      "Edit mode changes part of a clip and leaves the rest of the shot alone. Extend mode carries a clip past its last frame.",
      "First and last frame control for image-to-video.",
      "Synchronized sound when you switch audio on.",
    ],
    bestFor: [
      { title: "Ads and product videos", body: "Reference images keep the product right in every shot. See the [AI UGC video generator](/ai-ugc-video-generator)." },
      { title: "Longer story scenes", body: "Explainers and narrative shots that need more than a few seconds to play out." },
      { title: "Editing real footage", body: "Swap a sky or add an object without a VFX pass, in the [AI video editor](/ai-video-editor)." },
      { title: "Extending clips", body: "Keep a shot going in the [AI video extender](/ai-video-extender)." },
    ],
    limits: [
      `It's one of the pricier models, especially at 1080p (${rate(SEEDANCE, "1080p")} a second), so draft at 480p first.`,
      "Seedance is billed per token, so the per-second prices are close approximations. The composer shows the estimate for your exact settings.",
      "Editing or extending a video costs a little more per second than generating from scratch.",
      "It tops out at 1080p. For 4K, use [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2) or [LTX-2.5 Fast](/models/ltx-2-5-fast).",
    ],
    prompt: {
      text: "A barista in a green apron pours latte art into a white cup, close-up. The camera slowly pulls back to reveal a busy morning café, warm window light, the hiss of the steam wand and quiet chatter.",
      note: "Seedance copes well with a camera move that changes partway through. If you make follow-up shots, copy the barista's description word for word so she looks the same.",
    },
    faqs: [
      {
        q: "How long can a Seedance 2.5 video be?",
        a: "Between 4 and 30 seconds per generation. To go longer, run the clip through Extend mode and keep adding to it.",
      },
      {
        q: "Can Seedance 2.5 edit an existing video?",
        a: "Yes. Attach the clip, choose Edit, and describe the change, such as “replace the grey sky with a sunset, keep everything else the same”. The [AI video editor](/ai-video-editor) opens with this set up.",
      },
      {
        q: "Is Seedance 2.5 good for ads?",
        a: "It's one of the best fits. It follows detailed briefs, keeps a product consistent from a reference photo, and can run long enough for a full ad in one clip.",
      },
    {
      q: "How do I use the same character in several Seedance 2.5 shots?",
      a: "Use one clear portrait as the character reference throughout the sequence. Give the outfit and location separate descriptions. If the barista changes when the camera pulls back, check that the reference shows the apron too. A close crop of the face leaves the clothing open to interpretation.",
    },
    ],
    alternatives: [
      { slug: "wan-3-0", why: "A similar reference-heavy workflow at a lower price per second." },
      { slug: "gemini-omni-flash-1-2", why: "Cheap 360p drafts and 4K finals." },
      { slug: "minimax-h3", why: "Cinematic motion and output up to 1440p." },
    ],
    tools: ["/ai-video-editor", "/ai-video-extender", "/ai-ugc-video-generator", "/text-to-video"],
  },
  {
    id: SEEDANCE_FLASH,
    slug: "seedance-2-5-flash",
    updated: "2026-12-28",
    name: "Seedance 2.5 Flash",
    maker: "ByteDance",
    title: "Seedance 2.5 Flash AI Video Generator – Try It Online",
    description:
      "Use ByteDance's Seedance 2.5 Flash online: 30-second clips with sound, image, video and audio references, edit and extend modes, at a lower price.",
    h1: "Seedance 2.5 Flash: Long Seedance Clips for Less",
    summary: "The Seedance 2.5 workflow at 480p and 720p for a lower price: 30-second clips, references, edit and extend.",
    intro:
      "Seedance 2.5 Flash is the budget version of ByteDance's Seedance 2.5. You still get clips of up to 30 seconds, reference images, videos and audio, and the edit and extend modes, but output stops at 720p and every second costs less. It's the Seedance to use while you're still working out a shot, or when 720p is all the platform needs.",
    audio: true,
    strengths: [
      "Clips of 4 to 30 seconds in a single generation.",
      `Cheaper than Seedance 2.5 at every shared resolution: ${rate(SEEDANCE_FLASH, "720p")} a second at 720p against ${rate(SEEDANCE, "720p")}.`,
      "References to steer the result: up to 10 images, 5 videos and 5 audio clips.",
      "Edit mode changes part of a clip and keeps the rest. Extend mode carries a clip past its last frame.",
      "First and last frame control for image-to-video.",
      "Synchronized sound when audio is on, and a seed for repeatable results.",
    ],
    bestFor: [
      { title: "Drafting Seedance shots", body: "Work out the prompt and timing cheaply, then rerun the keeper on [Seedance 2.5](/models/seedance-2-5) at 1080p if you need it." },
      { title: "Social video", body: "Vertical 720p clips for Reels, Shorts and TikTok, long enough to tell a whole story." },
      { title: "Cheap edits and extensions", body: "Change or lengthen a clip in the [AI video editor](/ai-video-editor) or the [AI video extender](/ai-video-extender)." },
    ],
    limits: [
      "It goes up to 720p only. For 1080p, use [Seedance 2.5](/models/seedance-2-5).",
      "Smaller reference sets than Seedance 2.5: 10 images, 5 videos and 5 audio clips instead of 30, 10 and 10.",
      `Editing or extending a video costs more per second (${rate(SEEDANCE_FLASH, "720p")} becomes ${usd(pricing(SEEDANCE_FLASH).videoInput!["720p"])} at 720p).`,
      "Frame images can't be mixed with reference media or an input video in the same request.",
    ],
    prompt: {
      text: "A street food vendor in Bangkok flips noodles in a smoking wok at night, neon signs behind her. The camera circles slowly around the stall as she plates the dish and hands it to a customer, with the sizzle of the wok and street noise.",
      note: `A 10-second take like this costs about ${clip(SEEDANCE_FLASH, "720p", 10)} at 720p, so it's cheap to try a few versions of the camera move before settling on one.`,
    },
    faqs: [
      {
        q: "What's the difference between Seedance 2.5 and Seedance 2.5 Flash?",
        a: "Flash is the lower-cost version. It keeps the 30-second clips, sound, references and edit/extend modes, but tops out at 720p and takes fewer reference files. Seedance 2.5 adds 1080p and bigger reference sets.",
      },
      {
        q: "How long can a Seedance 2.5 Flash video be?",
        a: "Between 4 and 30 seconds per generation. Extend mode can keep adding to a clip after that.",
      },
      {
        q: "Can Seedance 2.5 Flash edit a video?",
        a: "Yes. Attach a clip, pick Edit and describe the change. Pick Extend instead to continue the clip past its last frame.",
      },
    {
      q: "What should I check before moving a Flash draft to Seedance 2.5?",
      a: "Use the draft to decide when the action starts and where it ends. For a food shot, check that the noodles rise above the pan and land inside it before the clip ends. Save the prompt, reference order and aspect ratio. Review the new take again because the timing can change.",
    },
    ],
    alternatives: [
      { slug: "seedance-2-5", why: "The full model, with 1080p and bigger reference sets." },
      { slug: "wan-3-0", why: "Another reference-heavy model with native audio, up to 1080p." },
      { slug: "gemini-omni-flash-1-2", why: "Cheap 360p drafts, edits and extensions, and 4K finals." },
    ],
    tools: ["/ai-video-extender", "/ai-video-editor", "/text-to-video", "/image-to-video"],
  },
  {
    id: SEEDANCE_MINI,
    slug: "seedance-2-0-mini",
    updated: "2026-12-28",
    name: "Seedance 2.0 Mini",
    maker: "ByteDance",
    title: "Seedance 2.0 Mini AI Video Generator – Try It Online",
    description:
      "Use ByteDance's Seedance 2.0 Mini online: low-cost 480p and 720p clips with sound, plus image, video and audio references. Specs, prices and tips.",
    h1: "Seedance 2.0 Mini: The Cheapest Way to Run Seedance",
    summary: "Seedance at its lowest price: 4 to 15 second clips with sound at 480p or 720p, with image, video and audio references.",
    intro:
      "Seedance 2.0 Mini is the smallest model in ByteDance's Seedance line. It takes the same kinds of input as its bigger siblings (a prompt, first and last frames, or reference images, videos and audio) and turns them into short clips with sound for a fraction of the price. It doesn't edit or extend footage, and clips stop at 15 seconds, but for quick ideas and high-volume social video that rarely matters.",
    audio: true,
    strengths: [
      `The lowest Seedance price: ${rate(SEEDANCE_MINI, "480p")} a second at 480p and ${rate(SEEDANCE_MINI, "720p")} at 720p.`,
      "Clips of 4 to 15 seconds in a single generation.",
      "References to steer the result: up to 9 images, 3 videos and 3 audio clips.",
      "First and last frame control for image-to-video.",
      "Synchronized sound, on by default.",
    ],
    bestFor: [
      { title: "Testing ideas", body: "Try a prompt several ways for pennies before spending more on [Seedance 2.5 Flash](/models/seedance-2-5-flash) or [Seedance 2.5](/models/seedance-2-5)." },
      { title: "Social video", body: "Short vertical 720p clips with sound for Reels, Shorts and TikTok. Start from the [text to video](/text-to-video) page." },
      { title: "Animating stills", body: "Bring a photo or product shot to life from a first frame, or a first and last frame, in [image to video](/image-to-video)." },
    ],
    limits: [
      "Clips top out at 15 seconds. For up to 30, use [Seedance 2.5 Flash](/models/seedance-2-5-flash).",
      "No edit or extend modes. To change or lengthen a clip, use Seedance 2.5 or 2.5 Flash.",
      "It goes up to 720p only. For 1080p, use [Seedance 2.5](/models/seedance-2-5).",
      `Reference videos raise the price per second (${rate(SEEDANCE_MINI, "720p")} becomes ${usd(pricing(SEEDANCE_MINI).videoInput!["720p"])} at 720p).`,
      "Frame images can't be mixed with reference images or videos, and reference audio needs a frame image, reference image or reference video to go with it.",
    ],
    prompt: {
      text: "A golden retriever puppy chases soap bubbles across a sunny backyard lawn, slow motion, low camera angle following it. Bubbles pop against its nose, with birdsong and soft giggles in the background.",
      note: `An 8-second take like this costs about ${clip(SEEDANCE_MINI, "720p", 8)} at 720p, so try a few camera angles and keep the best one.`,
    },
    faqs: [
      {
        q: "How is Seedance 2.0 Mini different from Seedance 2.5 Flash?",
        a: "Mini is cheaper and simpler. It makes 4 to 15 second clips and takes smaller reference sets (9 images, 3 videos, 3 audio clips). Seedance 2.5 Flash runs up to 30 seconds, takes more references, and can edit or extend an existing video.",
      },
      {
        q: "How long can a Seedance 2.0 Mini video be?",
        a: "Between 4 and 15 seconds per generation, at 480p or 720p.",
      },
      {
        q: "Does Seedance 2.0 Mini make sound?",
        a: "Yes. Audio is on by default and is generated along with the picture. You can also attach reference audio alongside an image or video.",
      },
    {
      q: "How can I compare camera angles on a short Seedance clip?",
      a: "Use one action with a clear endpoint, such as a puppy catching a bubble. Make a low side view and an overhead view with the same starting distance and duration. Watch both at phone size. Pick the angle where you can see the bubble burst without losing the puppy's face.",
    },
    ],
    alternatives: [
      { slug: "seedance-2-5-flash", why: "Up to 30 seconds, bigger reference sets, plus edit and extend." },
      { slug: "gemini-omni-flash-1-2", why: "Cheap 360p drafts and 4K finals." },
      { slug: "minimax-h3-lite", why: "Another low-cost model for 480p and 768p clips." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-ugc-video-generator"],
  },
  {
    id: WAN,
    slug: "wan-3-0",
    updated: "2026-12-28",
    name: "Wan 3.0",
    maker: "Alibaba",
    title: "Wan 3.0 AI Video Generator – Specs, Prices & Tips",
    description:
      "Use Alibaba's Wan 3.0 online. Make video from text, images, video, audio, a document or a web page, with native sound and clips up to 30 seconds.",
    h1: "Wan 3.0: Alibaba's All-in-One AI Video Model",
    summary: "Takes text, images, video, audio, documents and web pages, with sound and clips up to 30 seconds.",
    intro:
      "Wan 3.0 is Alibaba's all-in-one video model. It accepts more kinds of input than anything else in the studio: text, images, video, audio, a document or even a web page. It's built for longer, reference-heavy work where characters and products have to stay consistent, and it generates sound along with the picture.",
    audio: true,
    strengths: [
      "Clips of 2 to 30 seconds, or let the model choose the length.",
      "Up to 10 reference images, 5 reference videos and 5 audio clips in one generation.",
      "Reads a document or a web page as context, which is handy for turning an article or a product page into a video.",
      "First and last frame control for image-to-video.",
      "Native audio, plus an optional prompt extender that fleshes out short prompts.",
      "Video-to-video, editing and extending as well as generating from scratch.",
    ],
    bestFor: [
      { title: "Explainers and product demos", body: "Point it at the page or the doc and describe the video you want." },
      { title: "Music-led sequences", body: "Reference audio sets the mood. See the [AI music video generator](/ai-music-video-generator)." },
      { title: "Recurring characters", body: "Reference images keep faces and outfits steady across a series of shots." },
      { title: "Scripts", body: "Long, multi-part prompts in [text to video AI](/text-to-video)." },
    ],
    limits: [
      "It tops out at 1080p.",
      "With lots of references, prompts get complicated. Start with one or two and add more only if you need them.",
      "Frame images can't be mixed with reference images, videos or audio in the same generation.",
      `[Wan 3.0 Prime](/models/wan-3-0-prime) gives the same results faster, for more money (${rate(WAN_PRIME, "720p")} vs ${rate(WAN, "720p")} a second at 720p).`,
    ],
    prompt: {
      text: "Turn the attached product page into a 10-second explainer: the bottle turns slowly on a marble counter while three short benefit lines appear on screen one after another. Clean studio light, soft upbeat music.",
      note: "Attach the page as a URL input with the + button. Wan uses it as context, so you don't have to paste the copy into the prompt.",
    },
    faqs: [
      {
        q: "What's the difference between Wan 3.0 and Wan 3.0 Prime?",
        a: `They're the same model with the same inputs and the same output quality. Prime runs on faster inference, so you wait less, and it costs more: from ${rate(WAN_PRIME, "480p")} a second against ${rate(WAN, "480p")} for Wan 3.0.`,
      },
      {
        q: "Can Wan 3.0 make videos with sound?",
        a: "Yes. Switch audio on and describe the sounds you want, from ambience to music, in the prompt.",
      },
      {
        q: "Can Wan 3.0 use a document or a website?",
        a: "Yes, one document or one URL per generation. It reads it as context for the video, which suits explainers and product videos.",
      },
    {
      q: "How do I turn a product page into a focused Wan 3.0 video?",
      a: "Choose one detail from the page that a viewer can see in action. For a bottle with a flip lid, ask for a close-up of the hinge opening and the lid clicking shut. Use the source page to check the feature and the original product photo to check its shape. Add exact offer text during editing.",
    },
    ],
    alternatives: [
      { slug: "wan-3-0-prime", why: "Same model and quality, generated faster." },
      { slug: "seedance-2-5", why: "Even bigger reference sets and precise edits." },
      { slug: "minimax-h3", why: "Reference-driven character work up to 1440p." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-music-video-generator", "/ai-video-editor"],
  },
  {
    id: WAN_PRIME,
    slug: "wan-3-0-prime",
    updated: "2026-12-28",
    name: "Wan 3.0 Prime",
    maker: "Alibaba",
    title: "Wan 3.0 Prime – Faster Wan 3.0 AI Video Online",
    description:
      "Wan 3.0 Prime is the faster version of Alibaba's Wan 3.0: the same inputs and quality, shorter waits. See specs and prices, and when it's worth paying for.",
    h1: "Wan 3.0 Prime: The Same Wan 3.0, Generated Faster",
    summary: "Wan 3.0's inputs and quality on faster inference, for when waiting costs more than the credits.",
    intro:
      "Wan 3.0 Prime is the faster version of Alibaba's Wan 3.0. It's the same model, with the same inputs and the same output quality, running on quicker inference. You pay more per second and wait less, which matters when you're iterating on a client brief live or generating a lot of clips at once.",
    audio: true,
    strengths: [
      "Everything Wan 3.0 does: text, images, video, audio, a document or a web page as input.",
      "Shorter waits for the same result.",
      "Clips of 2 to 30 seconds, or let the model choose.",
      "Native audio and an optional prompt extender.",
      "First and last frames, reference images (up to 10), reference videos and audio (up to 5 each).",
    ],
    bestFor: [
      { title: "Deadline work", body: "Turn revisions around while the client is still on the call." },
      { title: "Batch generation", body: "Get through a long list of shots faster." },
      { title: "Live iteration", body: "Tweak a prompt and see the result sooner, without changing models." },
      { title: "Anything Wan 3.0 does", body: "The prompts and references you use with [Wan 3.0](/models/wan-3-0) work the same here." },
    ],
    limits: [
      "It costs more than Wan 3.0 for identical output. If you aren't in a hurry, use Wan 3.0.",
      "It tops out at 1080p.",
      "Frame images can't be mixed with reference images, videos or audio in the same generation.",
    ],
    prompt: {
      text: "Handheld shot following a chef through a busy restaurant kitchen during dinner service, flames flaring on the grill, plates sliding onto the pass, shouted orders and clattering pans.",
      note: "A good test of Prime's speed: run three or four variations of the camera move back to back and keep the best one.",
    },
    faqs: [
      {
        q: "Is Wan 3.0 Prime better quality than Wan 3.0?",
        a: "No. The quality is the same. Prime is only faster, and costs more for it.",
      },
      {
        q: "How much does Wan 3.0 Prime cost?",
        a: `${rate(WAN_PRIME, "480p")} a second at 480p, ${rate(WAN_PRIME, "720p")} at 720p and ${rate(WAN_PRIME, "1080p")} at 1080p. A 5-second 720p clip comes to about ${clip(WAN_PRIME, "720p", 5)}.`,
      },
    {
      q: "When is Wan 3.0 Prime worth trying for client revisions?",
      a: "If a client needs to approve a camera move during a review session, time one representative shot and record its cost. Compare it with [Wan 3.0](/models/wan-3-0) using the same inputs. Include the time it takes to review and retry the shot when deciding how many revisions will fit.",
    },
    ],
    alternatives: [
      { slug: "wan-3-0", why: "Identical results for less, if you can wait a little longer." },
      { slug: "ltx-2-5-fast", why: "Fast and cheap, with output up to 4K." },
      { slug: "minimax-h3-fast", why: "Quick 480p drafts at one flat price." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor"],
  },
  {
    id: HAPPYWAN,
    slug: "happywan",
    updated: "2026-12-28",
    name: "HappyWan",
    maker: "Alibaba",
    title: "HappyWan AI Video Generator – 45-Second Clips Online",
    description:
      "Use Alibaba's HappyWan online: 45-second clips in one pass, up to 50 reference images, edit and extend modes, and native sound. Specs, prices and tips.",
    h1: "HappyWan: Alibaba's AI Video Model for 45-Second Scenes",
    summary: "The longest single clips in the studio, up to 45 seconds, with huge reference sets, sound, and edit and extend modes.",
    intro:
      "HappyWan is Alibaba's newest all-in-one video model, and its headline is length: up to 45 seconds of continuous video from one generation, with sound. It takes the biggest reference sets in the studio, so a cast, a product and a soundtrack can all be pinned down before it starts, and it can edit or extend clips you already have. That makes it a natural fit for ads and episodic shorts that have to stay consistent for longer than a few seconds.",
    audio: true,
    strengths: [
      "Clips of 2 to 45 seconds in a single generation, or let the model pick the length.",
      "Up to 50 reference images, 10 reference videos and 10 audio clips, numbered in the prompt as Image 1, Video 1 and Audio 1.",
      "First and last frame control for image-to-video.",
      "Edit mode changes a clip in place and keeps its length. Extend mode carries it past its last frame.",
      "Native audio, on by default, including dialogue and on-screen text in many languages.",
      "480p, 720p and 1080p, in six shapes: 16:9, 9:16, 1:1, about 4:3, about 3:4 and about 21:9.",
    ],
    bestFor: [
      { title: "Full-length ads", body: "A complete spot in one clip, with the product held steady by reference photos. See the [AI UGC video generator](/ai-ugc-video-generator)." },
      { title: "Short drama episodes", body: "Recurring characters from reference images, with dialogue, across a longer scene." },
      { title: "Editing real footage", body: "Change part of a shot and leave the rest alone, in the [AI video editor](/ai-video-editor)." },
      { title: "Extending clips", body: "Keep a shot going in the [AI video extender](/ai-video-extender)." },
    ],
    limits: [
      `Long clips add up: ${rate(HAPPYWAN, "1080p")} a second at 1080p makes a 45-second clip about ${clip(HAPPYWAN, "1080p", 45)}. Draft at 480p (${rate(HAPPYWAN, "480p")} a second) first.`,
      `Input video is billed on top of the output, at the same rate per second (${happywanVideoInput} a second at 720p), so editing or extending a long clip costs more than it looks.`,
      "Frame images can't be mixed with references or an input video, and an input video can't be mixed with reference videos.",
      "When extending, the clip is the only input: no reference images or audio.",
      "It tops out at 1080p. For 4K, use [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2) or [LTX-2.5 Fast](/models/ltx-2-5-fast).",
      `[HappyWan Prime](/models/happywan-prime) gives the same results faster, for more money (${rate(HAPPYWAN_PRIME, "720p")} vs ${rate(HAPPYWAN, "720p")} a second at 720p).`,
    ],
    prompt: {
      text: "A 30-second ad: the runner from Image 1 laces up the shoes from Image 2 on a foggy pier at dawn, then sets off along the boardwalk as the sun breaks through. The camera tracks alongside, then rises for a wide shot of the coast. Waves, footsteps, and the music from Audio 1 building to the end.",
      note: "Give each beat of a long clip its own sentence, in order. HappyWan matches Image 1, Image 2 and Audio 1 to your attachments in the order you added them.",
    },
    faqs: [
      {
        q: "How long can a HappyWan video be?",
        a: "Up to 45 seconds in one generation, the longest in the studio. To go further, run the clip through Extend mode.",
      },
      {
        q: "How much does HappyWan cost?",
        a: `${rate(HAPPYWAN, "480p")} a second at 480p, ${rate(HAPPYWAN, "720p")} at 720p and ${rate(HAPPYWAN, "1080p")} at 1080p, so a 10-second 720p clip is about ${clip(HAPPYWAN, "720p", 10)}. When you edit or extend a video, each second of the input is billed at the same rate as well.`,
      },
      {
        q: "Can HappyWan edit an existing video?",
        a: "Yes. Attach the clip, choose Edit, and describe the change. The result keeps the clip's length. Choose Extend instead to add new footage after its last frame.",
      },
      {
        q: "How is HappyWan different from Wan 3.0?",
        a: `Both are Alibaba all-in-one models at the same per-second prices. HappyWan makes longer clips (up to 45 seconds against 30) and takes much bigger reference sets, while [Wan 3.0](/models/wan-3-0) can also read a document or a web page.`,
      },
    {
      q: "How do I organise references for a long HappyWan ad?",
      a: "List the role of each reference before describing the action. Use one image for the runner, one for the shoe and one for the location. At the first close-up, name the shoe reference again. Watch the transition back to the wide shot for changes to the laces and sole.",
    },
    ],
    alternatives: [
      { slug: "happywan-prime", why: "Same model and quality, generated faster." },
      { slug: "wan-3-0", why: "Same prices, shorter clips, and it can read a document or web page." },
      { slug: "seedance-2-5", why: "Another long-clip model with precise edit and extend modes." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor", "/ai-video-extender", "/ai-ugc-video-generator"],
  },
  {
    id: HAPPYWAN_PRIME,
    slug: "happywan-prime",
    updated: "2026-12-28",
    name: "HappyWan Prime",
    maker: "Alibaba",
    title: "HappyWan Prime – Faster HappyWan AI Video Online",
    description:
      "HappyWan Prime is the faster version of Alibaba's HappyWan: 45-second clips, the same inputs and quality, shorter waits. Specs, prices and when it pays off.",
    h1: "HappyWan Prime: The Same HappyWan, Generated Faster",
    summary: "HappyWan's 45-second clips, references and edit modes on faster inference, for when waiting costs more than credits.",
    intro:
      "HappyWan Prime is the faster version of Alibaba's HappyWan. It takes exactly the same inputs and settings and makes the same clips, up to 45 seconds with sound, but on quicker inference. Long clips are where waiting hurts most, so if you're turning around a full-length ad or a drama episode against the clock, Prime is the one to run.",
    audio: true,
    strengths: [
      "Everything HappyWan does: text, first and last frames, reference media, editing and extending.",
      "Shorter waits for the same 45-second clips.",
      "Up to 50 reference images, 10 reference videos and 10 audio clips.",
      "Native audio, on by default, including dialogue and on-screen text in many languages.",
      `Input video is billed at a lower share of the output rate than on HappyWan (${happywanPrimeVideoInput} a second at 720p), so long edits and extensions cost proportionally less.`,
    ],
    bestFor: [
      { title: "Deadline ads", body: "Turn a full-length spot around while the client is still waiting on it." },
      { title: "Episodic shorts", body: "Get through a run of long, dialogue-heavy scenes faster." },
      { title: "Editing on the clock", body: "Revise real footage quickly in the [AI video editor](/ai-video-editor)." },
      { title: "Anything HappyWan does", body: "The prompts and references you use with [HappyWan](/models/happywan) work the same here." },
    ],
    limits: [
      "It costs more than HappyWan for identical output. If you aren't in a hurry, use HappyWan.",
      `A 45-second 1080p clip comes to about ${clip(HAPPYWAN_PRIME, "1080p", 45)}, so draft at 480p (${rate(HAPPYWAN_PRIME, "480p")} a second) first.`,
      "Frame images can't be mixed with references or an input video, and an input video can't be mixed with reference videos.",
      "It tops out at 1080p.",
    ],
    prompt: {
      text: "A 20-second scene: two flatmates argue in a cramped kitchen over a burnt pan of pasta, the one from Image 1 waving a spatula, the one from Image 2 laughing despite herself. Handheld camera, warm evening light, overlapping dialogue and a smoke alarm going off.",
      note: "A good use of Prime's speed: run a few versions of the argument back to back and keep the best take.",
    },
    faqs: [
      {
        q: "Is HappyWan Prime better quality than HappyWan?",
        a: "No. The quality and the inputs are the same. Prime is only faster, and costs more for it.",
      },
      {
        q: "How much does HappyWan Prime cost?",
        a: `${rate(HAPPYWAN_PRIME, "480p")} a second at 480p, ${rate(HAPPYWAN_PRIME, "720p")} at 720p and ${rate(HAPPYWAN_PRIME, "1080p")} at 1080p. A 10-second 720p clip comes to about ${clip(HAPPYWAN_PRIME, "720p", 10)}. Editing or extending a video adds ${happywanPrimeVideoInput} per second of the input at 720p.`,
      },
      {
        q: "How long can a HappyWan Prime video be?",
        a: "Up to 45 seconds in one generation, the same as HappyWan. Extend mode can keep a clip going after that.",
      },
    {
      q: "How can I stop two characters from swapping lines in a dialogue scene?",
      a: "Give each speaker a consistent position and a distinctive feature, such as a red sleeve on the left and a striped apron on the right. Write one turn at a time with a short reaction in between. If voices still overlap, make a separate close-up for each line and cut between them.",
    },
    ],
    alternatives: [
      { slug: "happywan", why: "Identical results for less, if you can wait a little longer." },
      { slug: "wan-3-0-prime", why: "Fast Wan, with document and web page inputs, up to 30 seconds." },
      { slug: "seedance-2-5-flash", why: "Long clips and edit modes at a lower price." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor", "/ai-video-extender"],
  },
  {
    id: GEMINI,
    slug: "gemini-omni-flash-1-2",
    updated: "2026-12-28",
    name: "Gemini Omni Flash 1.2",
    maker: "Google",
    title: "Gemini Omni Flash 1.2 AI Video – 360p to 4K Online",
    description: `Use Google's Gemini Omni Flash 1.2 online: 360p drafts from ${rate(GEMINI, "360p")}/s, 4K finals, native sound, 15-second clips, edits and extensions. Specs and prices.`,
    h1: "Gemini Omni Flash 1.2: Google's AI Video Model, From 360p Drafts to 4K",
    summary: "Native sound, 360p drafts to 4K finals, clips up to 15 seconds, editing and scene extension.",
    intro:
      "Gemini Omni Flash 1.2 is Google's video generation and editing model, and it's the default in our studio for a reason: one model takes you from a few-cent 360p test to a 4K final. It records sound along with the picture, can animate the move from a start frame to an end frame, and edits or extends clips you already have, all at one flat price per second.",
    audio: true,
    strengths: [
      `Four output tiers: 360p drafts from ${rate(GEMINI, "360p")} a second, then 720p, 1080p and 4K.`,
      "Native, synchronized audio from the prompt.",
      "Clips of up to 15 seconds from a prompt or a single start image.",
      "Start-to-end frame interpolation for smooth transitions between two images.",
      "Reference-to-video with up to 10 images and 3 short video clips.",
      "Edits videos you upload, optionally guided by reference images, and extends them by 3 to 10 seconds at a time.",
      "Editing and extending cost the same per second as generating from scratch.",
    ],
    bestFor: [
      { title: "Testing prompts cheaply", body: `A 3-second 360p test costs about ${clip(GEMINI, "360p", 3)}.` },
      { title: "4K deliverables", body: "Render the final at 4K once the shot works." },
      { title: "Transitions", body: "Animate the move between two stills, like day to night or before and after." },
      { title: "Extending and editing", body: "Grow a short shot in the [AI video extender](/ai-video-extender), or restyle it in the [AI video editor](/ai-video-editor)." },
    ],
    limits: [
      "Only two shapes: 16:9 and 9:16.",
      "With two frame images, reference media or an input video, a clip is at most 10 seconds.",
      "Frame images can't be combined with reference images, reference videos or an input video.",
      "An input video can't be combined with reference videos, and extending a clip can't use reference images.",
      "With an input video, use a resolution preset rather than an exact size.",
    ],
    prompt: {
      text: "A paper boat drifts down a rain-filled gutter, low angle at water level, city lights reflected in the ripples, raindrops pattering and distant traffic.",
      note: `Run it at 360p for 3 seconds first (about ${clip(GEMINI, "360p", 3)}). Once the motion is right, render it again at 1080p or 4K.`,
    },
    faqs: [
      {
        q: "Can Gemini Omni Flash make 4K video?",
        a: `Yes. It renders at 360p, 720p, 1080p or 4K. 4K costs ${rate(GEMINI, "4K")} a second, so an 8-second clip is about ${clip(GEMINI, "4K", 8)}.`,
      },
      {
        q: "Does Gemini Omni Flash generate sound?",
        a: "Yes. It creates synchronized audio from your prompt in the same pass as the picture. Describe the sounds you want.",
      },
      {
        q: "How much does a Gemini Omni Flash video cost?",
        a: `About ${clip(GEMINI, "360p", 3)} for a 3-second 360p test, ${clip(GEMINI, "1080p", 8)} for 8 seconds at 1080p and ${clip(GEMINI, "4K", 10)} for 10 seconds at 4K. Editing or extending a clip costs the same per second. The composer shows the estimate for your exact settings.`,
      },
      {
        q: "How long can a Gemini Omni Flash 1.2 video be?",
        a: "Up to 15 seconds from a prompt or a single start image. With two frame images, reference media or a video to edit or extend, the limit is 10 seconds.",
      },
      {
        q: "What changed from Gemini Omni Flash 1.1?",
        a: "Version 1.2 replaces 1.1 in our studio. It costs less at every resolution, makes clips of up to 15 seconds instead of 10, takes up to 10 reference images instead of 7, and no longer charges extra per second for editing or extending a video.",
      },
    {
      q: "What can I judge from a 360p draft before generating in 4K?",
      a: "Use the small draft to check direction, pace and framing. For the paper boat, follow its path past a drain or kerb. Once you like the movement, inspect the higher-resolution version for paper folds and reflections. Compare the files at the same playback speed using the [4K test](/blog/4k-video-models).",
    },
    ],
    alternatives: [
      { slug: "ltx-2-5-fast", why: "Another route to 4K, with longer clips at HD." },
      { slug: "seedance-2-5", why: "Longer single clips, up to 30 seconds." },
      { slug: "flux-3-video", why: "Clean on-screen text and its own draft mode." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-extender", "/ai-video-editor"],
  },
  {
    id: LTX_25,
    slug: "ltx-2-5-fast",
    updated: "2026-12-28",
    name: "LTX-2.5 Fast",
    maker: "Lightricks",
    title: "LTX-2.5 Fast AI Video Generator – Fast Drafts to 4K",
    description:
      "Use Lightricks' LTX-2.5 Fast online: quick generations from 720p to 4K, camera presets, first and last frames, and optional sound. Specs and prices.",
    h1: "LTX-2.5 Fast: Quick AI Video From 720p to 4K",
    summary: "Speed-focused, 720p to 4K, camera movement presets and optional native audio.",
    intro:
      "LTX-2.5 Fast is Lightricks' speed-focused video model. It turns prompts around quickly without dropping to low resolutions, going from 720p all the way to 4K. It's a good everyday model for iterating on an idea before you spend more on a premium render, and good enough for plenty of finals.",
    audio: true,
    strengths: [
      "Output at 720p, 1080p, 2K or 4K.",
      "Set lengths of 6 to 20 seconds in 2-second steps, or let it choose.",
      "Camera movement presets (dolly, jib and more), so you don't have to describe the move in words.",
      "First and last frame guidance, plus a reference image.",
      "Optional native audio.",
      "24, 25, 48 or 50 frames per second.",
    ],
    bestFor: [
      { title: "Drafts and storyboards", body: "Try lots of ideas fast, then re-run the winners on a bigger model." },
      { title: "Social and ad content", body: "Volume work for Reels, TikTok and Shorts." },
      { title: "Affordable 4K", body: `4K from ${rate(LTX_25, "4K")} a second.` },
      { title: "Photo animation", body: "Quick tests in the [AI image to video](/image-to-video) tool." },
    ],
    limits: [
      "At 2K or 4K, and at 48 or 50 fps, clips are at most 10 seconds.",
      "Only two shapes: 16:9 and 9:16.",
      "You can also drive it with an audio track and a reference image, but in that mode it renders at 1080p and ignores duration and camera settings.",
    ],
    prompt: {
      text: "A lighthouse on a rocky headland at golden hour, waves breaking below, seabirds circling, warm backlight, cinematic.",
      note: "Pick the “dolly in” camera preset rather than describing the move. The preset gives a steadier result.",
    },
    faqs: [
      {
        q: "Is LTX-2.5 Fast good enough for final videos?",
        a: "Often, yes, especially for social content. For hero shots with people, or anything that needs long-range consistency, it's worth re-rendering your best prompt on [Seedance 2.5](/models/seedance-2-5) or [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2).",
      },
      {
        q: "Can LTX-2.5 Fast generate 4K?",
        a: `Yes, for clips of up to 10 seconds, at ${rate(LTX_25, "4K")} a second.`,
      },
    {
      q: "Should I describe camera movement when using an LTX camera preset?",
      a: "Let the preset define the move and describe the framing you want at the end. For a dolly towards a lighthouse, ask for the lantern room to fill the upper third of the frame by the final moment. A second instruction to orbit the tower can make the intended path unclear.",
    },
    ],
    alternatives: [
      { slug: "ltx-2-3-fast", why: "Cheaper still, and built for audio-driven video." },
      { slug: "gemini-omni-flash-1-2", why: "Even cheaper 360p drafts, and 4K too." },
      { slug: "minimax-h3-max-turbo", why: "Low-cost 480p and 768p variations." },
    ],
    tools: ["/text-to-video", "/image-to-video"],
  },
  {
    id: LTX_23,
    slug: "ltx-2-3-fast",
    updated: "2026-12-28",
    name: "LTX-2.3 Fast",
    maker: "Lightricks",
    title: "LTX-2.3 Fast – Low-Cost, Audio-Driven AI Video",
    description:
      `Use Lightricks' LTX-2.3 Fast online: HD video from ${rate(LTX_23, "720p")} a second, built around your own song or voice track, with custom sizes and frame rates.`,
    h1: "LTX-2.3 Fast: Low-Cost AI Video, Driven by Your Audio",
    summary: "Low-cost HD video, and the model to use when a song should drive the picture.",
    intro: `LTX-2.3 Fast is one of the cheapest ways to make HD video in the studio, from ${rate(LTX_23, "720p")} a second at 720p. It's also the one to pick when a song or voice track should drive the picture: attach an audio file and it generates the video around it, with your audio merged into the finished clip.`,
    audio: true,
    strengths: [
      "Audio-conditioned video: your track goes into the model, so the motion follows the music.",
      "Any length from 1 to 20 seconds.",
      "Custom sizes instead of fixed presets, up to 2K.",
      "Up to 10 frame images to guide the motion.",
      "Any frame rate from 1 to 120 fps.",
      "LoRA support and an optional prompt enhancer.",
    ],
    bestFor: [
      { title: "Music videos", body: "One clip per section of the song, in the [AI music video generator](/ai-music-video-generator)." },
      { title: "Lyric videos", body: "Short on-screen lines over visuals, in the [lyric video generator](/lyric-video-generator)." },
      { title: "Cheap drafts", body: "Test ideas at 720p for a few cents a clip." },
      { title: "Experiments", body: "Unusual frame rates, custom sizes and LoRA styles." },
    ],
    limits: [
      "It uses up to 30 seconds of audio per clip.",
      "Audio is attached by URL for now; direct audio upload isn't available yet.",
      "Quality is solid rather than premium. Re-render hero shots on a bigger model if they need it.",
      "It tops out at 2K.",
    ],
    prompt: {
      text: "Neon-lit city street at night seen from a moving car, rain on the windscreen, lights streaking past in time with the beat, 80s synthwave colours.",
      note: "Attach the track by URL with the + button, then generate one clip per section of the song and line them up in your editor.",
    },
    faqs: [
      {
        q: "How do I make a video from a song with LTX-2.3 Fast?",
        a: "Attach the audio file by URL, describe the visuals, and generate. The model uses up to 30 seconds of your track and merges it into the finished clip.",
      },
      {
        q: "How much does LTX-2.3 Fast cost?",
        a: `${rate(LTX_23, "720p")} a second at 720p, ${rate(LTX_23, "1080p")} at 1080p and ${rate(LTX_23, "2K")} at 2K. A 10-second 720p clip is about ${clip(LTX_23, "720p", 10)}.`,
      },
    {
      q: "How do I cut a music video when the tempo changes?",
      a: "Choose a short passage on each side of the tempo change. Plan a separate visual for each passage and put the original recording under both on the [timeline](/edit). Trim the first visual on the last beat of the slower section and check that the new movement lands with the faster rhythm.",
    },
    ],
    alternatives: [
      { slug: "ltx-2-5-fast", why: "Higher resolutions, up to 4K, and camera presets." },
      { slug: "wan-3-0", why: "Reference audio alongside images and video." },
      { slug: "minimax-h3", why: "Native sound and audio references for character work." },
    ],
    tools: ["/ai-music-video-generator", "/lyric-video-generator", "/text-to-video"],
  },
  {
    id: H3,
    slug: "minimax-h3",
    updated: "2026-12-28",
    name: "MiniMax H3",
    maker: "MiniMax",
    title: "MiniMax H3 AI Video Generator – Cinematic, Up to 1440p",
    description:
      "Use MiniMax H3 online: cinematic multi-shot video up to 1440p with native sound, plus image, video and audio references for consistent characters.",
    h1: "MiniMax H3: Cinematic AI Video Up to 1440p",
    summary: "Cinematic, reference-driven character work with native sound, up to 1440p.",
    intro:
      "MiniMax H3 is the full version of MiniMax's H3 video model, aimed at cinematic, multi-shot work. It renders at up to 1440p, generates sound natively, and takes images, videos and audio as references, so a character's face, voice and movement can stay consistent from one shot to the next.",
    audio: true,
    strengths: [
      "768p or 1440p output, the sharpest MiniMax tier.",
      "Up to 9 reference images, 3 reference videos and 3 audio references.",
      "Native, synchronized sound rather than a separate dubbing pass.",
      "First-frame and keyframe-guided generation.",
      "Can continue an existing clip or audio segment, and edit from instructions.",
    ],
    bestFor: [
      { title: "Character-driven scenes", body: "Keep a face and a voice consistent across shots." },
      { title: "Cinematic shots", body: "Film-like motion and framing at 1440p." },
      { title: "Music videos", body: "Audio references alongside an artist photo, for the [AI music video generator](/ai-music-video-generator)." },
      { title: "Continuations", body: "Pick up a clip where it ended, with the same voice." },
    ],
    limits: [
      "Clips are 5 to 15 seconds.",
      `The first ${h3Images.free} reference images are included; each one after that adds ${usd(h3Images.price)}. Reference video adds ${h3VideoInput} per second.`,
      "Frame images can't be mixed with reference images, videos or audio.",
      "With frame images, use a resolution preset rather than an exact size.",
    ],
    prompt: {
      text: "Close-up of an old jazz trumpeter on a smoky club stage, a single spotlight, he lifts the trumpet and plays a slow phrase, the crowd murmuring in the dark.",
      note: "Add a reference image of the musician, and a short voice or audio reference, to keep him consistent in later shots.",
    },
    faqs: [
      {
        q: "What's the difference between MiniMax H3, H3 Max, H3 Max Turbo and H3 Fast?",
        a: "H3 is the full model, with references and output up to 1440p. [H3 Max](/models/minimax-h3-max) and [H3 Max Turbo](/models/minimax-h3-max-turbo) are faster, cheaper versions that work from text or frames only. [H3 Fast](/models/minimax-h3-fast) is a quick 480p model that keeps reference support.",
      },
      {
        q: "Does MiniMax H3 generate sound?",
        a: "Yes, natively and in sync with the picture. It can also take audio references to keep a voice consistent.",
      },
    {
      q: "How do I keep a musician recognisable in a performance close-up?",
      a: "Start with a reference that shows the face at the angle you want. For a trumpet player, frame the eyes above the instrument and let the musician lift it slowly. Pause as the mouthpiece crosses the face. If the features shift, begin with the instrument already in playing position.",
    },
    ],
    alternatives: [
      { slug: "minimax-h3-max", why: "Faster and cheaper, for image-to-video without references." },
      { slug: "seedance-2-5", why: "Longer clips and bigger reference sets." },
      { slug: "happyhorse-1-1", why: "Strong close-up performances and multi-character scenes." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-music-video-generator"],
  },
  {
    id: H3_MAX,
    slug: "minimax-h3-max",
    updated: "2026-12-28",
    name: "MiniMax H3 Max",
    maker: "MiniMax",
    title: "MiniMax H3 Max – Expressive Image to Video AI",
    description:
      "Use MiniMax H3 Max online: expressive, cinematic motion from a prompt or a single photo, with optional first and last frames. Specs, prices and tips.",
    h1: "MiniMax H3 Max: Expressive Motion From a Single Image",
    summary: "Faster H3 for text and image-to-video, known for expressive, cinematic motion.",
    intro:
      "H3 Max is a performance-tuned version of MiniMax H3. It's quicker to generate, still follows prompts closely, and is known for expressive, cinematic motion from a single starting image, which makes it a favourite for image-to-video. Give it a portrait and it'll give you a performance.",
    audio: false,
    strengths: [
      "Text-to-video and image-to-video.",
      "Optional first and last frames for controlled motion between two images.",
      "Prompt following close to the full H3.",
      "480p or 768p output, in six shapes including 21:9.",
      "Clips of 5 to 15 seconds.",
    ],
    bestFor: [
      { title: "Portraits", body: "Expressive faces from a single photo in the [AI image to video](/image-to-video) tool." },
      { title: "Action from a still", body: "Turn one frame into dynamic, dramatic movement." },
      { title: "Before and after", body: "Animate between a first and a last frame." },
      { title: "Fast ideation", body: "Quicker turnaround than the full H3." },
    ],
    limits: [
      "No reference images, videos or audio. Use [MiniMax H3](/models/minimax-h3) for reference-driven work.",
      "It tops out at 768p.",
      "A resolution preset needs a frame image; for text-to-video, pick an exact size.",
    ],
    prompt: {
      text: "She looks up from her book, notices something off-camera, and breaks into a surprised laugh; soft window light, slow push-in.",
      note: "Upload the portrait as the first frame, and describe only what changes. The model can already see the photo.",
    },
    faqs: [
      {
        q: "Is MiniMax H3 Max good for image to video?",
        a: "It's one of the strongest here for it, especially for faces and expressive action from a single starting frame.",
      },
      {
        q: "How much does MiniMax H3 Max cost?",
        a: `${rate(H3_MAX, "480p")} a second at 480p and ${rate(H3_MAX, "768p")} at 768p, so a 5-second 768p clip is about ${clip(H3_MAX, "768p", 5)}.`,
      },
    {
      q: "How can I animate a subtle facial expression from one photo?",
      a: "Describe the order of the small movements. For the reading scene, try a glance above the page, a brief pause, then a smile. Keep the head angle steady. If the expression feels exaggerated, change the smile to a slight lift at the corners of the mouth.",
    },
    ],
    alternatives: [
      { slug: "minimax-h3-max-turbo", why: "The same idea for less, when volume matters." },
      { slug: "grok-imagine-video-1-5", why: "Another image-to-video specialist, with speech." },
      { slug: "minimax-h3", why: "References and 1440p." },
    ],
    tools: ["/image-to-video", "/text-to-video"],
  },
  {
    id: H3_TURBO,
    slug: "minimax-h3-max-turbo",
    updated: "2026-12-28",
    name: "MiniMax H3 Max Turbo",
    maker: "MiniMax",
    title: "MiniMax H3 Max Turbo – Low-Cost AI Video Online",
    description:
      "Use MiniMax H3 Max Turbo online: a faster, cheaper H3 Max with synchronized audio, for trying many variations at 480p or 768p. Specs and prices.",
    h1: "MiniMax H3 Max Turbo: H3 Max at High Volume",
    summary: "A distilled, lower-cost H3 Max with sound, for lots of variations.",
    intro: `H3 Max Turbo is a distilled, faster version of MiniMax H3 Max. It keeps most of H3 Max's prompt adherence and look at a lower price, from ${rate(H3_TURBO, "480p")} a second at 480p, which makes it one of the cheapest ways to try lots of variations. It also generates synchronized audio with the video.`,
    audio: true,
    strengths: [
      "From a prompt or an opening image, with an optional end frame.",
      "480p or 768p, in six shapes including 21:9.",
      "Synchronized audio generated with the video.",
      "An optional prompt expansion setting.",
      "Clips of 5 to 15 seconds.",
    ],
    bestFor: [
      { title: "Ad variations", body: "Test many hooks and settings cheaply before committing." },
      { title: "Social content at volume", body: "Lots of short clips without a big bill." },
      { title: "Prompt exploration", body: "Find the right wording before you switch to a premium model." },
      { title: "Interactive work", body: "Quick turnaround for live sessions." },
    ],
    limits: [
      "It tops out at 768p.",
      "No reference images, videos or audio, only frames.",
      "A little less detail than [MiniMax H3](/models/minimax-h3).",
    ],
    prompt: {
      text: "Handheld phone video: a teenager opens a pizza box on a sofa, steam rises, he grins at the camera, TV noise in the background.",
      note: "Run five or six variations with different openings, then take the winner to a premium model for the final.",
    },
    faqs: [
      {
        q: "How is H3 Max Turbo different from H3 Max?",
        a: "It's a distilled version: faster and cheaper, with most of H3 Max's prompt adherence and look. It also generates synchronized audio.",
      },
      {
        q: "How much does MiniMax H3 Max Turbo cost?",
        a: `${rate(H3_TURBO, "480p")} a second at 480p and ${rate(H3_TURBO, "768p")} at 768p, so a 5-second 480p clip is about ${clip(H3_TURBO, "480p", 5)}.`,
      },
    {
      q: "How do I compare different opening shots for a vertical video?",
      a: "Make two takes of the same reveal. In one, start on the closed pizza box. In the other, begin as the lid lifts and steam escapes. Keep the ending identical. Play the first second of each without audio and see which one makes the action easier to recognise on a phone.",
    },
    ],
    alternatives: [
      { slug: "minimax-h3-max", why: "A bit more quality for a bit more money." },
      { slug: "grok-imagine-video-1-5-lite", why: "Another low-cost model with native audio." },
      { slug: "ltx-2-5-fast", why: "Fast, and goes up to 4K." },
    ],
    tools: ["/ai-ugc-video-generator", "/text-to-video", "/image-to-video"],
  },
  {
    id: H3_FAST,
    slug: "minimax-h3-fast",
    updated: "2026-12-28",
    name: "MiniMax H3 Fast",
    maker: "MiniMax",
    title: "MiniMax H3 Fast – Quick 480p AI Video With References",
    description:
      "Use MiniMax H3 Fast online: quick 480p clips at one flat price, with image, video and audio references for consistent drafts. Specs and tips.",
    h1: "MiniMax H3 Fast: Quick 480p Drafts With Reference Control",
    summary: "Quick 480p clips at one flat price, with image, video and audio references.",
    intro: `H3 Fast is MiniMax's quickest H3 model. It makes 480p clips of 4 to 15 seconds at one flat rate (${rate(H3_FAST, "480p")} a second), and unlike H3 Max Turbo it keeps reference support: combine your prompt with images, videos and audio to keep the look, the motion or a voice consistent while you draft.`,
    audio: false,
    strengths: [
      "One flat price at every size.",
      "Up to 9 reference images, 3 reference videos and 3 audio references.",
      "First and last frames for image-to-video.",
      "Clips of 4 to 15 seconds in six shapes, including 21:9.",
    ],
    bestFor: [
      { title: "Reference-driven drafts", body: "Check a character or product setup before rendering on [MiniMax H3](/models/minimax-h3)." },
      { title: "Batch previews", body: "Lots of quick versions of a shot." },
      { title: "Storyboards", body: "Rough out a sequence cheaply." },
      { title: "Interactive work", body: "Fast turnaround while you iterate." },
    ],
    limits: [
      "480p only.",
      "With frame images, the size follows the image (choose Auto).",
      "Frame images can't be combined with references.",
    ],
    prompt: {
      text: "The character from the reference image walks through a snowy forest at dusk, breath visible, lantern swinging, crunching footsteps.",
      note: "Use the same reference image you plan to use on H3 for the final, so the draft tells you something useful.",
    },
    faqs: [
      {
        q: "What resolution does MiniMax H3 Fast make?",
        a: "480p, in six shapes from 21:9 to 9:16. For sharper output, use [MiniMax H3](/models/minimax-h3) at 768p or 1440p.",
      },
      {
        q: "How much does MiniMax H3 Fast cost?",
        a: `A flat ${rate(H3_FAST, "480p")} a second, so a 5-second clip is about ${clip(H3_FAST, "480p", 5)}.`,
      },
    {
      q: "What makes a useful 480p character test?",
      a: "Pick a feature you can recognise from a distance, such as a long scarf or a bright coat. Have the character turn sideways or pass behind a tree. Check the silhouette as they reappear. Save close inspection of fabric and facial detail for the higher-resolution take.",
    },
    ],
    alternatives: [
      { slug: "minimax-h3", why: "The full model: 1440p and native sound." },
      { slug: "minimax-h3-max-turbo", why: "Cheaper still, without references." },
      { slug: "wan-3-0", why: "Even more inputs, up to 1080p." },
    ],
    tools: ["/text-to-video", "/image-to-video"],
  },
  {
    id: H3_HIGHSPEED,
    slug: "minimax-h3-highspeed",
    updated: "2026-12-28",
    name: "MiniMax H3 Highspeed",
    maker: "MiniMax",
    title: "MiniMax H3 Highspeed – Fast 768p AI Video",
    description:
      "Use MiniMax H3 Highspeed online: quick 480p or 768p clips from text, frames, or image, video and audio references. Specs, prices and tips.",
    h1: "MiniMax H3 Highspeed: Quick H3 Video at 480p or 768p",
    summary: "A quick, mid-priced H3 at 480p or 768p, with frames and full reference support.",
    intro: `H3 Highspeed sits between H3 Fast and the full H3. It turns clips around quickly, renders at 480p or 768p, and takes everything the H3 family accepts: a prompt on its own, a first frame or a first and last frame, or reference images, videos and audio. At ${rate(H3_HIGHSPEED, "480p")} a second at 480p and ${rate(H3_HIGHSPEED, "768p")} at 768p, it's a good everyday model for social clips and production drafts.`,
    audio: false,
    strengths: [
      "768p output, a step up from H3 Fast's 480p.",
      "Up to 9 reference images, 3 reference videos and 3 audio references.",
      "First and last frames for image-to-video.",
      "Clips of 4 to 15 seconds in six shapes, from 21:9 to 9:16.",
    ],
    bestFor: [
      { title: "Social video", body: "Quick vertical or square clips at 768p." },
      { title: "Reference-driven drafts", body: "Lock a character or product with references, then finish on [MiniMax H3](/models/minimax-h3) at 1440p." },
      { title: "Production workflows", body: "Fast turnaround when you need many shots." },
    ],
    limits: [
      "Up to 768p. Use [MiniMax H3](/models/minimax-h3) for 1440p.",
      "Frame images can't be combined with references.",
      "With frame images, pick a resolution preset; the shape follows the image.",
      `The first ${h3HighspeedImages.free} reference images are included; each one after that adds ${usd(h3HighspeedImages.price)}.`,
    ],
    prompt: {
      text: "Image 1's barista slides a latte across a sunlit counter, steam curling up, the camera pushing in slowly as she smiles.",
      note: "Refer to reference images by number (Image 1, Image 2) so the model knows which one you mean.",
    },
    faqs: [
      {
        q: "How is MiniMax H3 Highspeed different from H3 Fast?",
        a: "Both keep reference support. [H3 Fast](/models/minimax-h3-fast) is 480p only at one flat price; Highspeed adds 768p for a little more.",
      },
      {
        q: "How much does MiniMax H3 Highspeed cost?",
        a: `${rate(H3_HIGHSPEED, "480p")} a second at 480p and ${rate(H3_HIGHSPEED, "768p")} at 768p, so a 5-second 768p clip is about ${clip(H3_HIGHSPEED, "768p", 5)}.`,
      },
    {
      q: "How do I stop a prop from changing hands during a scene?",
      a: "Describe the hand, the object and the place where the movement ends. For a latte, ask the barista to push the saucer with one hand until it reaches the edge of the counter. Keep the other hand visible on the worktop. Review the instant the fingers leave the saucer.",
    },
    ],
    alternatives: [
      { slug: "minimax-h3-fast", why: "Cheaper 480p drafts with references." },
      { slug: "minimax-h3", why: "The full model: 1440p and more detail." },
      { slug: "minimax-h3-max-turbo", why: "Lower cost when you don't need references." },
    ],
    tools: ["/text-to-video", "/image-to-video"],
  },
  {
    id: H3_LITE,
    slug: "minimax-h3-lite",
    updated: "2026-12-28",
    name: "MiniMax H3 Lite",
    maker: "MiniMax",
    title: "MiniMax H3 Lite – Low-Cost AI Video With References",
    description:
      "Use MiniMax H3 Lite online: low-cost 480p or 768p clips for previews and batch variations, with frames and image, video and audio references.",
    h1: "MiniMax H3 Lite: Cheap Previews With Full Reference Control",
    summary: "The lightest H3: low-cost 480p or 768p previews, with frames and references.",
    intro: `H3 Lite is the lightweight member of the MiniMax H3 family, made for trying ideas quickly and cheaply. From ${rate(H3_LITE, "480p")} a second at 480p (${rate(H3_LITE, "768p")} at 768p), it still accepts everything the family does: a prompt alone, a first frame or a first and last frame, or reference images, videos and audio. Explore a direction here, then render the keeper on a bigger H3.`,
    audio: false,
    strengths: [
      "The lowest per-second price among the H3 models that take references.",
      "480p or 768p output.",
      "Up to 9 reference images, 3 reference videos and 3 audio references.",
      "First and last frames for image-to-video, and clips of 4 to 15 seconds.",
    ],
    bestFor: [
      { title: "Concept previews", body: "Test a direction before paying for a final render." },
      { title: "Batch variations", body: "Many takes of the same shot for little money." },
      { title: "Creative drafts", body: "Rough out scenes with your references, then finish on [MiniMax H3](/models/minimax-h3)." },
    ],
    limits: [
      "Up to 768p, with less detail than the larger H3 models.",
      "Frame images can't be combined with references.",
      "With frame images, pick a resolution preset; the shape follows the image.",
      `The first ${h3LiteImages.free} reference images are included; each one after that adds ${usd(h3LiteImages.price)}.`,
    ],
    prompt: {
      text: "Image 1's product spins slowly on a marble plinth, soft studio light sweeping across it, the camera orbiting a quarter turn.",
      note: "Keep the prompt and references you'll use for the final render, so the preview tells you something useful.",
    },
    faqs: [
      {
        q: "How is MiniMax H3 Lite different from H3 Highspeed?",
        a: "They take the same inputs and sizes. Lite is cheaper and lighter; [H3 Highspeed](/models/minimax-h3-highspeed) costs a little more for better quality.",
      },
      {
        q: "How much does MiniMax H3 Lite cost?",
        a: `${rate(H3_LITE, "480p")} a second at 480p and ${rate(H3_LITE, "768p")} at 768p, so a 5-second 768p clip is about ${clip(H3_LITE, "768p", 5)}.`,
      },
    {
      q: "How can I preview a product rotation with one reference photo?",
      a: "Start with a small turn that keeps most of the photographed surface visible. Watch the edge of the label and the shape of the base. If you need to show the reverse side accurately, photograph it separately and use that view for a second [product shot](/ai-product-video-generator).",
    },
    ],
    alternatives: [
      { slug: "minimax-h3-highspeed", why: "Same inputs, a step up in quality." },
      { slug: "minimax-h3-fast", why: "One flat 480p price." },
      { slug: "minimax-h3", why: "The full model: 1440p and more detail." },
    ],
    tools: ["/text-to-video", "/image-to-video"],
  },
  {
    id: FLUX,
    slug: "flux-3-video",
    updated: "2026-12-28",
    name: "FLUX 3 Video",
    maker: "Black Forest Labs",
    title: "FLUX 3 Video AI Generator – Text, Titles & Drafts",
    description:
      "Use FLUX 3 Video from Black Forest Labs online: 5 to 20 second clips with sound, clean on-screen text, multi-shot cuts and a cheap draft mode.",
    h1: "FLUX 3 Video: Black Forest Labs' AI Video Model",
    summary: "Clips with sound, clean on-screen text, multi-shot cuts and a cheap draft mode.",
    intro:
      "FLUX 3 Video is Black Forest Labs' video model, from the team behind the FLUX image models. It makes 5 to 20 second clips with synchronized audio and is unusually good at text inside the video, so titles and animated designs come out clean. A draft mode gives you a quick, low-resolution preview before you pay for full quality.",
    audio: true,
    strengths: [
      `Draft mode: a fast low-resolution preview at ${fluxDraft} a second, which you can then finalise at full quality.`,
      "Up to 10 keyframes to pin the opening image or guide motion through set points.",
      "Multi-shot sequences with hard cuts inside a single generation.",
      "Clean on-screen typography for titles and motion design.",
      "Native audio, including dialogue in several languages.",
      "Video-to-video, and wide shapes including about 21:9 and 2:1.",
    ],
    bestFor: [
      { title: "Titles and logo reveals", body: "Short text that needs to look sharp on screen." },
      { title: "Motion design", body: "Animated graphics and designed sequences." },
      { title: "Multi-shot scenes", body: "Several cuts in one generation." },
      { title: "Animation styles", body: "From camcorder footage to animation to photoreal." },
    ],
    limits: [
      `Video-to-video costs more: ${fluxVideoInput} a second at 720p.`,
      "Finalising a draft has no published price yet.",
      "It tops out at 1080p.",
      "Frame images and an input video can't be used together.",
    ],
    prompt: {
      text: "Bold white letters spelling “OPEN LATE” flicker on as a neon sign above a rainy diner entrance, then cut to a close-up of coffee being poured at the counter. Buzzing neon and rain.",
      note: "Turn on draft mode for the first few tries. When the timing works, finalise the draft at full quality.",
    },
    faqs: [
      {
        q: "Can FLUX 3 Video put text in a video?",
        a: "Yes, and it's one of its strengths. Put the exact words in quotes and describe the style. Short phrases work best.",
      },
      {
        q: "What is FLUX 3 Video's draft mode?",
        a: "A quick, low-resolution preview that costs less. If you like it, you finalise the draft at full quality instead of generating from scratch.",
      },
    {
      q: "How can I check a sign for spelling and flicker in FLUX 3 Video?",
      a: "Review the sign before, during and after the lighting change. Pause when the letters are brightest and check their spacing. If the wording shifts, leave the sign lit and move the reflection on the pavement instead. For text that must be exact, add a separate title in the [editor](/edit).",
    },
    ],
    alternatives: [
      { slug: "flux-3-1-video", why: "The newer FLUX: up to 4K, big reference sets, and cheaper at 720p." },
      { slug: "gemini-omni-flash-1-2", why: "Cheap 360p drafts and 4K finals." },
      { slug: "seedance-2-5", why: "Longer clips and precise edits." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor", "/lyric-video-generator"],
  },
  {
    id: FLUX_31,
    slug: "flux-3-1-video",
    updated: "2026-12-28",
    name: "FLUX 3.1 Video",
    maker: "Black Forest Labs",
    title: "FLUX 3.1 Video AI Generator – 4K Clips With Sound",
    description:
      "Use FLUX 3.1 Video from Black Forest Labs online: 5 to 20 second clips with sound, up to 4K, with image, video and audio references. Specs, prices, tips.",
    h1: "FLUX 3.1 Video: Black Forest Labs' Reference-Driven Model, Up to 4K",
    summary: "Clips with sound up to 4K, image, video and audio references, and edits or motion transfer from a reference clip.",
    intro:
      "FLUX 3.1 Video is the newest video model from Black Forest Labs, the team behind FLUX. Where FLUX 3 Video is about titles and drafts, 3.1 is about keeping things recognisable. Give it photos of a person or a product, a clip whose motion you like, or a piece of audio, and it builds a 5 to 20 second shot around them, with sound, at anything from 720p to 4K. It can also take a reference clip and change it from your prompt, or carry its movement over to a new subject.",
    audio: true,
    strengths: [
      ...flux31PromoLine,
      "Output at 720p, 1080p, 2K or 4K, in eight shapes from an ultra-wide ~21:9 to a tall ~9:21.",
      "Up to 8 reference images, 8 reference videos and 8 audio clips, called image 1, video 1 and audio 1 in the prompt.",
      "A reference video can be edited from the prompt, or lend its motion and timing to a new subject.",
      "Sound with every clip, generated in the same pass as the picture.",
      `A fast mode that costs a little less (${flux31Fast("720p")} a second at 720p instead of ${rate(FLUX_31, "720p")}).`,
      "Clips of 5 to 20 seconds, or let the model pick the length from your prompt, and up to 4 variations per run.",
    ],
    bestFor: [
      { title: "Product videos", body: "Photos of the product as references keep the label and shape right. See the [AI UGC video generator](/ai-ugc-video-generator)." },
      { title: "Virtual try-on", body: "A person and an outfit from separate photos, put together in one moving shot." },
      { title: "Motion transfer", body: "Take the movement from one clip, like a dance or a camera move, and give it to a new character." },
      { title: "4K finals", body: "Render the keeper at 2K or 4K once the shot works at 720p." },
    ],
    limits: [
      `4K adds up: ${rate(FLUX_31, "4K")} a second, so a 10-second 4K clip is about ${clip(FLUX_31, "4K", 10)}. Work it out at 720p (${rate(FLUX_31, "720p")} a second) first.`,
      `Any reference image, video or audio switches to the reference rate, which is slightly higher (${flux31Reference("720p")} a second at 720p).`,
      "A first frame is the only frame option, and it can't be combined with reference images, videos or audio.",
      "There's no draft mode or multi-keyframe control. For those, use [FLUX 3 Video](/models/flux-3-video).",
    ],
    prompt: {
      text: "The woman from image 1 walks down a sunlit Paris street wearing the jacket from image 2, then stops, turns to the camera and smiles. Handheld tracking shot, warm late-afternoon light, café chatter and footsteps on cobblestones.",
      note: "Name each reference in the prompt by its number, in the order you attached them. Try it in fast mode at 720p, then switch to quality mode and a higher resolution for the final.",
    },
    faqs: [
      {
        q: "What's the difference between FLUX 3.1 Video and FLUX 3 Video?",
        a: `FLUX 3.1 goes up to 4K (FLUX 3 stops at 1080p), takes up to 8 reference images, videos and audio clips, and costs less at 720p (${rate(FLUX_31, "720p")} a second against ${rate(FLUX, "720p")}). [FLUX 3 Video](/models/flux-3-video) keeps its draft mode, up to 10 keyframes and multi-shot cuts in one generation.`,
      },
      {
        q: "How much does FLUX 3.1 Video cost?",
        a: `${rate(FLUX_31, "720p")} a second at 720p, ${rate(FLUX_31, "1080p")} at 1080p, ${rate(FLUX_31, "2K")} at 2K and ${rate(FLUX_31, "4K")} at 4K, so a 5-second 720p clip is about ${clip(FLUX_31, "720p", 5)}. Fast mode is a little cheaper, and references switch to slightly higher reference rates. The composer shows the estimate for your exact settings.`,
      },
      {
        q: "Does FLUX 3.1 Video make sound?",
        a: "Yes, every clip comes with audio generated alongside the picture. Describe the sounds you want in the prompt, or attach reference audio to steer it.",
      },
      {
        q: "Can FLUX 3.1 Video edit an existing clip?",
        a: "Yes. Attach the clip as a reference video and describe the change, such as “make it snow, keep everything else the same”. Or describe a new subject and the model carries the clip's motion and timing over to it.",
      },
    {
      q: "How do I use a motion reference without copying the background?",
      a: "Assign a specific role to each input. Describe the person's appearance from the portrait, the jacket from the product image and the stride from the reference video. Name the new location in the scene description. A reference clip with a plain backdrop can help isolate the movement.",
    },
    ],
    alternatives: [
      { slug: "flux-3-video", why: "Draft mode, up to 10 keyframes and clean on-screen text." },
      { slug: "gemini-omni-flash-1-2", why: "Another route to 4K, with 360p drafts and scene extension." },
      { slug: "seedance-2-5", why: "Longer clips, bigger reference sets and an extend mode." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor", "/ai-ugc-video-generator"],
  },
  {
    id: HAPPYHORSE,
    slug: "happyhorse-1-1",
    updated: "2026-12-28",
    name: "HappyHorse 1.1",
    maker: "Alibaba",
    title: "HappyHorse 1.1 AI Video Generator – Specs & Prices",
    description:
      "Use Alibaba's HappyHorse 1.1 online for close-up performances and multi-character scenes, with up to 9 reference images at 720p or 1080p.",
    h1: "HappyHorse 1.1: Alibaba's AI Video Model for Performances",
    summary: "Close-up performances and multi-character scenes, with up to 9 reference images.",
    intro:
      "HappyHorse 1.1 is Alibaba's multimodal video model for text-to-video, image-to-video and reference-to-video. The 1.1 update improved motion continuity, character consistency, skin and facial detail, and shot logic, which makes it a good fit for close-up performances and scenes with more than one character.",
    audio: false,
    strengths: [
      "Up to 9 reference images for characters, outfits and props.",
      "720p and 1080p, in five shapes: 16:9, 9:16, 1:1, about 4:3 and about 3:4.",
      "Clips of 3 to 15 seconds.",
      "Cinematic shot logic and multi-character scenes.",
      "Detailed facial texture in close-ups.",
    ],
    bestFor: [
      { title: "Close-up performances", body: "Faces, expressions and dialogue moments." },
      { title: "Multi-character scenes", body: "Two or three people interacting in one shot." },
      { title: "Reference-driven series", body: "The same cast across several clips." },
      { title: "Story shots", body: "Scenes for a short film or a [text to video](/text-to-video) script." },
    ],
    limits: [
      "Text-to-video needs an exact size. With a first frame, use a resolution preset instead.",
      "A first frame is the only frame option (no last frame).",
      "It tops out at 1080p.",
    ],
    prompt: {
      text: "Two old friends sit across a kitchen table, one slides a faded photograph across, the other picks it up and smiles slowly; soft afternoon light, shallow depth of field, close-ups.",
      note: "Add a reference image for each person so both stay recognisable.",
    },
    faqs: [
      {
        q: "What is HappyHorse 1.1 best at?",
        a: "Close-up performances and scenes with several characters, where faces need to look right and stay consistent.",
      },
      {
        q: "How much does HappyHorse 1.1 cost?",
        a: `${rate(HAPPYHORSE, "720p")} a second at 720p and ${rate(HAPPYHORSE, "1080p")} at 1080p, so a 5-second 1080p clip is about ${clip(HAPPYHORSE, "1080p", 5)}.`,
      },
    {
      q: "How do I prompt a believable handoff between two characters?",
      a: "Use a shared surface as a waypoint. Ask the first person to slide the photograph to the middle of the table and withdraw their hand. Let the other person look down before picking it up. Check that the same edge of the photo faces the camera throughout the exchange.",
    },
    ],
    alternatives: [
      { slug: "minimax-h3", why: "Character work with native sound and 1440p." },
      { slug: "seedance-2-5", why: "Longer, reference-heavy scenes." },
      { slug: "wan-3-0", why: "More input types and native audio." },
    ],
    tools: ["/text-to-video", "/image-to-video"],
  },
  {
    id: GROK,
    slug: "grok-imagine-video-1-5",
    updated: "2026-12-28",
    name: "Grok Imagine Video 1.5",
    maker: "xAI",
    title: "Grok Imagine Video 1.5 – Image to Video AI With Voices",
    description:
      "Use xAI's Grok Imagine Video 1.5 online: lively image-to-video from one still, speech with up to three preset voices, 1 to 15 second clips.",
    h1: "Grok Imagine Video 1.5: xAI's Image to Video Model",
    summary: "Lively image-to-video from a single still, with speech in up to three preset voices.",
    intro:
      "Grok Imagine Video 1.5 is xAI's image-to-video model. Give it a still and it produces lively, cinematic motion from that single starting frame. It can also perform speech with up to three preset voices, which you place in your prompt.",
    audio: true,
    strengths: [
      "Built for image-to-video from a single starting frame.",
      "Speech with up to three preset voices.",
      "Up to 7 reference images, as an alternative to a first frame.",
      "Clips of 1 to 15 seconds.",
      "480p, 720p or 1080p, in seven shapes including 3:2 and 2:3.",
    ],
    bestFor: [
      { title: "Animating a still", body: "Characters, art and product shots in the [AI image to video](/image-to-video) tool." },
      { title: "Talking characters", body: "Give a character a voice and a line." },
      { title: "Short social clips", body: "Punchy motion in a few seconds." },
      { title: "Ads", body: "Product images brought to life for the [AI UGC video generator](/ai-ugc-video-generator)." },
    ],
    limits: [
      `Each input image adds ${grokImage}.`,
      "A first frame and reference images can't be used together.",
      "Without a first frame, pick an exact size.",
      `It costs more than [the Lite version](/models/grok-imagine-video-1-5-lite) (${rate(GROK, "720p")} vs ${rate(GROK_LITE, "720p")} a second at 720p).`,
    ],
    prompt: {
      text: "The fox in the illustration lifts its head, looks straight at the camera and says “You're late again,” then trots off into the autumn leaves.",
      note: "Choose a voice in the composer and reference it in the prompt where the line is spoken.",
    },
    faqs: [
      {
        q: "Can Grok Imagine Video 1.5 make characters talk?",
        a: "Yes. Pick up to three preset voices and reference them in your prompt, and the video includes the speech.",
      },
      {
        q: "What's the difference between Grok Imagine Video 1.5 and 1.5 Lite?",
        a: "The full version is aimed at image-to-video, takes reference images and supports preset voices. [Lite](/models/grok-imagine-video-1-5-lite) is the low-cost tier: text or a single starting frame, with native audio.",
      },
    {
      q: "How can I make an illustrated character speak more clearly?",
      a: "Choose an illustration where you can see the mouth and jaw. Give the character a moment to face the camera before the line starts. Test a short sentence with a pause at the end. If the mouth keeps moving, put the next gesture after the pause and simplify the dialogue.",
    },
    ],
    alternatives: [
      { slug: "grok-imagine-video-1-5-lite", why: "The same family for much less." },
      { slug: "minimax-h3-max", why: "Expressive image-to-video motion." },
      { slug: "seedance-2-5", why: "Longer shots that stay true to the photo." },
    ],
    tools: ["/image-to-video", "/ai-ugc-video-generator"],
  },
  {
    id: GROK_LITE,
    slug: "grok-imagine-video-1-5-lite",
    updated: "2026-12-28",
    name: "Grok Imagine Video 1.5 Lite",
    maker: "xAI",
    title: "Grok Imagine Video 1.5 Lite – Low-Cost AI Video",
    description:
      "Use xAI's Grok Imagine Video 1.5 Lite online: low-cost video with native audio from a prompt or one starting frame, 1 to 15 seconds, up to 1080p.",
    h1: "Grok Imagine Video 1.5 Lite: Low-Cost AI Video With Sound",
    summary: `The low-cost Grok tier: native audio from a prompt or one frame, from ${rate(GROK_LITE, "480p")} a second.`,
    intro: `Grok Imagine Video 1.5 Lite is the low-cost tier of xAI's Grok Imagine Video 1.5. It makes video with native audio from a prompt or a single starting frame, anywhere from 1 to 15 seconds long, with prices starting at ${rate(GROK_LITE, "480p")} a second at 480p.`,
    audio: true,
    strengths: [
      `Very low prices: ${rate(GROK_LITE, "480p")} a second at 480p and ${rate(GROK_LITE, "720p")} at 720p.`,
      "Native audio with the video.",
      "Text-to-video or image-to-video from one starting frame.",
      "Any length from 1 to 15 seconds.",
      "Seven shapes, including 3:2 and 2:3.",
    ],
    bestFor: [
      { title: "Social clips at volume", body: "Lots of short videos without a big bill." },
      { title: "Ad variations", body: "Try many hooks before you spend on a premium render." },
      { title: "Prompt testing", body: "Check wording and motion cheaply." },
      { title: "Quick photo animation", body: "One frame in, a short clip with sound out." },
    ],
    limits: [
      "No reference images, only a single starting frame.",
      `1080p costs much more than 720p (${rate(GROK_LITE, "1080p")} vs ${rate(GROK_LITE, "720p")} a second).`,
      `Each starting image adds ${grokLiteImage}.`,
      "With a first frame, use Auto size or a resolution preset; without one, pick an exact size.",
    ],
    prompt: {
      text: "A golden retriever puppy tumbles into a pile of autumn leaves, leaves flying, happy barking, slow motion.",
      note: "Try it at 480p or 720p. At these prices you can afford a few versions and keep the best.",
    },
    faqs: [
      {
        q: "How much does Grok Imagine Video 1.5 Lite cost?",
        a: `${rate(GROK_LITE, "480p")} a second at 480p, ${rate(GROK_LITE, "720p")} at 720p and ${rate(GROK_LITE, "1080p")} at 1080p. A 6-second 720p clip is about ${clip(GROK_LITE, "720p", 6)}.`,
      },
      {
        q: "Does Grok Imagine Video 1.5 Lite have sound?",
        a: "Yes. It generates native audio with the video.",
      },
    {
      q: "When should I start from a still instead of a prompt in Grok Lite?",
      a: "Try text first if you are deciding what should happen. Once the exact look of the subject matters, attach a clear first frame. For a dog jumping into leaves, choose a picture where you can see the markings and the landing area. Describe the jump and where the leaves scatter.",
    },
    ],
    alternatives: [
      { slug: "grok-imagine-video-1-5", why: "Reference images and preset voices." },
      { slug: "minimax-h3-max-turbo", why: "Another low-cost option with sound." },
      { slug: "ltx-2-3-fast", why: "Cheap HD with your own audio." },
    ],
    tools: ["/text-to-video", "/image-to-video"],
  },
  {
    id: KLING,
    slug: "kling-video-4-0",
    updated: "2026-12-28",
    name: "Kling VIDEO 4.0",
    maker: "Kling AI",
    title: "Kling VIDEO 4.0 AI Video Generator – 30s Clips Online",
    description:
      "Use Kling VIDEO 4.0 online: 3 to 30 second 1080p clips, up to 10 keyframes, reference images and videos, and prompt-based video editing.",
    h1: "Kling VIDEO 4.0: Long Shots With Keyframe Control",
    summary: "Clips up to 30 seconds, up to 10 keyframes, and references or an input video in one request.",
    intro:
      "Kling VIDEO 4.0 is Kling AI's all-in-one video model. It makes 720p or 1080p clips anywhere from 3 to 30 seconds long, and it lets you steer them closely: pin the opening, the ending and up to eight moments in between with frame images, hold a look with reference images and videos, or hand it an existing clip and describe what to change.",
    audio: true,
    strengths: [
      "Any length from 3 to 30 seconds in a single generation.",
      "Up to 10 frame images per clip, so you can plan a shot like a storyboard.",
      "Up to 10 reference images and 5 reference videos to keep subjects, style and motion consistent.",
      "Frame images, references and an input video can be combined in one request.",
      "Prompt-based editing of a video you already have.",
      "720p or 1080p in 16:9, 9:16, 1:1 and a wide ~21:9.",
    ],
    bestFor: [
      { title: "Storyboarded shots", body: "Lay out the key moments as stills and let the model fill in the motion between them." },
      { title: "Long single takes", body: "Walkthroughs, reveals and narrative scenes that need more than a few seconds." },
      { title: "Editing footage", body: "Attach a clip as the input video and describe what should change." },
      { title: "Consistent characters and products", body: "Reference images keep them on-model. See the [AI UGC video generator](/ai-ugc-video-generator)." },
    ],
    limits: [
      `It's a premium model: ${rate(KLING, "1080p")} a second at 1080p, so a 30-second 1080p clip is about ${clip(KLING, "1080p", 30)}. Draft at 720p (${rate(KLING, "720p")} a second).`,
      `An input video or reference videos raise the rate, to ${klingVideoInput} a second at 1080p.`,
      "It tops out at 1080p. For 4K, use [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2) or [LTX-2.5 Fast](/models/ltx-2-5-fast).",
      "With reference images, reference videos or an input video, a prompt is required. Only a first frame can run without one.",
      "Without any frame images or reference media, pick an exact size.",
      `If 720p is enough, [Kling VIDEO 4.0 Flash](/models/kling-video-4-0-flash) costs less (${rate(KLING_FLASH, "720p")} vs ${rate(KLING, "720p")} a second), with clips up to 20 seconds and a first frame only.`,
    ],
    prompt: {
      text: "A lighthouse keeper climbs the spiral stairs with a lantern, the camera following close behind. At the top she steps out onto the gallery as a storm rolls in over the sea, waves crashing on the rocks below, wind and thunder.",
      note: "Add frame images for the stairwell and the gallery to lock in both ends of the move. Refer to attached media in the prompt as <<<image_1>>> or <<<video_1>>>, numbered in the order you add them.",
    },
    faqs: [
      {
        q: "How long can a Kling VIDEO 4.0 video be?",
        a: "Anywhere from 3 to 30 seconds per generation. The default is 10 seconds.",
      },
      {
        q: "How much does Kling VIDEO 4.0 cost?",
        a: `${rate(KLING, "720p")} a second at 720p and ${rate(KLING, "1080p")} at 1080p, so a 10-second 1080p clip is about ${clip(KLING, "1080p", 10)}. With an input video or reference videos it's ${usd(pricing(KLING).videoInput!["720p"])} a second at 720p and ${klingVideoInput} at 1080p.`,
      },
      {
        q: "Can Kling VIDEO 4.0 use more than a first and last frame?",
        a: "Yes. Add up to 10 frame images and the model spreads them through the clip as keyframes, which is how you plan a shot that moves through several moments.",
      },
      {
        q: "Can Kling VIDEO 4.0 edit an existing video?",
        a: "Yes. Attach the clip as the input video and describe the change, such as “turn the daylight into a rainy night, keep the people the same”.",
      },
    {
      q: "Where should I put a middle keyframe in a Kling video?",
      a: "Choose the point where the route is hardest to guess. On a spiral staircase, that could be the landing where the keeper turns towards a door. Match the lantern hand, step height and camera direction in the surrounding frames. Preview the turn before adding more keyframes.",
    },
    ],
    alternatives: [
      { slug: "kling-video-4-0-flash", why: "The same family at 720p, for less per second." },
      { slug: "seedance-2-5", why: "Another 30-second model, with bigger reference sets and extend mode." },
      { slug: "flux-3-video", why: "Up to 10 frame images too, plus a cheap draft mode." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-ugc-video-generator"],
  },
  {
    id: KLING_FLASH,
    slug: "kling-video-4-0-flash",
    updated: "2026-12-28",
    name: "Kling VIDEO 4.0 Flash",
    maker: "Kling AI",
    title: "Kling VIDEO 4.0 Flash – 720p Kling AI Video Online",
    description:
      "Use Kling VIDEO 4.0 Flash online: 720p clips of 3 to 20 seconds from text, a first frame or references, plus video editing, for less than Kling 4.0.",
    h1: "Kling VIDEO 4.0 Flash: Kling 4.0 at 720p, for Less",
    summary: "The Kling 4.0 family at 720p: clips up to 20 seconds, references and video editing, at a lower price.",
    intro:
      "Kling VIDEO 4.0 Flash is the 720p member of Kling AI's 4.0 family. It keeps what makes Kling 4.0 useful day to day, reference images and videos to hold a look, prompt-based editing of footage you already have, and native sound, but stops at 720p and 20 seconds and costs noticeably less per second. It's the Kling to reach for on social clips, drafts and previews of longer productions.",
    audio: true,
    strengths: [
      "Clips of 3 to 20 seconds in one generation (10 by default).",
      "Up to 10 reference images and 5 reference videos to keep subjects, style and motion consistent.",
      "A first-frame image to set the opening shot.",
      "Prompt-based editing of an input video, with the option to keep that video's original sound instead of generating new audio.",
      "720p in four shapes: 16:9, 9:16, 1:1 and a wide ~21:9.",
    ],
    bestFor: [
      { title: "Social clips", body: "Vertical and square videos where 720p is all the platform shows." },
      { title: "Previews and drafts", body: "Work out a shot cheaply before running it on [Kling VIDEO 4.0](/models/kling-video-4-0) at 1080p." },
      { title: "Quick edits", body: "Change a clip from a prompt in the [AI video editor](/ai-video-editor), keeping its soundtrack if you want." },
      { title: "Reference-driven series", body: "The same product or character across several short clips." },
    ],
    limits: [
      "It's 720p only. For 1080p, use [Kling VIDEO 4.0](/models/kling-video-4-0).",
      "Clips stop at 20 seconds, where Kling 4.0 goes to 30.",
      "Only a first frame: no last frame or in-between keyframes (Kling 4.0 takes up to 10 frame images).",
      `An input video or reference videos raise the rate, from ${rate(KLING_FLASH, "720p")} to ${klingFlashVideoInput} a second.`,
      "Without a first frame or reference media, pick an exact size, and write a prompt: only a first frame on its own can run without one.",
    ],
    prompt: {
      text: "A street food vendor flips a sizzling pancake high into the air at a night market, the camera low and close, neon signs blurring behind, the crowd cheering and oil hissing on the griddle.",
      note: "Pick a vertical size for short-form platforms. Refer to attached media in the prompt as <<<image_1>>> or <<<video_1>>>, numbered in the order you add them.",
    },
    faqs: [
      {
        q: "What's the difference between Kling VIDEO 4.0 Flash and Kling VIDEO 4.0?",
        a: "Flash is the lower-cost 720p version. It keeps references, video editing and sound, but tops out at 720p and 20 seconds and takes a first frame only. Kling 4.0 adds 1080p, clips up to 30 seconds and up to 10 keyframes.",
      },
      {
        q: "How much does Kling VIDEO 4.0 Flash cost?",
        a: `${rate(KLING_FLASH, "720p")} a second, so a 10-second clip is about ${clip(KLING_FLASH, "720p", 10)}. With an input video or reference videos it's ${klingFlashVideoInput} a second.`,
      },
      {
        q: "Can Kling VIDEO 4.0 Flash keep the original audio when editing?",
        a: "Yes. Turn on Preserve audio and the edited clip keeps the sound of the input video (or of the first reference video) instead of getting new audio.",
      },
    {
      q: "How do I frame fast action for a vertical Kling clip?",
      a: "Leave space above the highest point of the movement. For a pancake flip, frame the pan near the lower third and keep the cook's hand visible. Watch the top of the arc. If the pancake leaves the frame, widen the view or ask for a lower toss.",
    },
    ],
    alternatives: [
      { slug: "kling-video-4-0", why: "1080p, clips up to 30 seconds and up to 10 keyframes." },
      { slug: "seedance-2-5-flash", why: "Another 720p option, with clips up to 30 seconds and extend mode." },
      { slug: "minimax-h3-lite", why: "Cheaper still, for 480p and 768p clips." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor"],
  },
  {
    id: KLING_45,
    slug: "kling-4-5-preview",
    updated: "2026-12-28",
    name: "Kling 4.5 Preview",
    maker: "Kling AI",
    title: "Kling 4.5 Preview AI Video Generator – 45s Clips Online",
    description: `Use Kling 4.5 Preview online: 3 to 45 second clips with native sound, from text or a first and last frame. Drafts at 480p from ${rate(KLING_45, "480p")}/s, finals at 1080p.`,
    h1: "Kling 4.5 Preview: 45-Second Clips From a Story Outline",
    summary: "An early look at Kling's next model: clips up to 45 seconds with sound, from text or first and last frames.",
    intro:
      "Kling 4.5 Preview is an early release of Kling AI's next video model. It's made for longer stories: a single generation runs up to 45 seconds, long enough for a setup, a build-up and a turn, and you can hand it a loose outline and let it work out the shots, camera moves and action. It generates sound with the picture and comes at two price points: a 480p pass to check the idea cheaply, and 1080p for the final.",
    audio: true,
    strengths: [
      "Clips of 3 to 45 seconds in one generation, or Auto, where the length comes from your prompt (30 seconds if it doesn't say).",
      "Very long prompts, up to 52,000 characters, so a full scene outline fits.",
      "A first frame, a last frame, or both, to fix where the clip starts and lands.",
      "Native sound in every clip, with nothing to switch on.",
      `A cheap 480p tier (${rate(KLING_45, "480p")} a second) for testing prompts and motion before the 1080p render.`,
      "Six shapes from wide ~21:9 to vertical ~9:16. With text only and no size, it reads the aspect ratio from the prompt, or uses 16:9.",
    ],
    bestFor: [
      { title: "Narrative scenes", body: "Short stories with a beginning, middle and end, written as an outline rather than a single shot." },
      { title: "Planned transitions", body: "Give the opening and closing frames and let the model find the path between them. See [AI image to video](/image-to-video)." },
      { title: "Long B-roll", body: "Slow reveals and walkthroughs that need half a minute or more to breathe." },
      { title: "Draft-then-final work", body: "Try several 480p versions of a scene, then run the winner at 1080p." },
    ],
    limits: [
      "It's a preview: an early release, so its results and options may change before the final model.",
      "No reference images, reference videos or input video. For those, use [Kling VIDEO 4.0](/models/kling-video-4-0).",
      "480p or 1080p only, with no 720p in between.",
      `1080p costs about ${(perSecond(KLING_45, "1080p") / perSecond(KLING_45, "480p")).toFixed(1)} times 480p (${rate(KLING_45, "1080p")} against ${rate(KLING_45, "480p")} a second), so a 45-second 1080p clip is about ${clip(KLING_45, "1080p", 45)}.`,
      "Running a 480p draft again at 1080p is a new generation in the studio, so the final can differ from the draft.",
      "With frame images, use a resolution preset or Auto rather than an exact size, and write a prompt unless you start from a frame image.",
      ...kling45PromoLine,
    ],
    prompt: {
      text: "A young baker opens her shop before dawn. She switches on the lights, kneads dough as the ovens warm, and slides the first trays in. Customers start to gather at the window, and at sunrise she flips the sign to Open as the bell above the door rings. Warm interior light, the hum of the ovens, a quiet street waking up outside.",
      note: "Write the scene as a sequence of beats, set the length to Auto or around 30 seconds, and run it at 480p first. With frame images, refer to them as <<<image_1>>> and <<<image_2>>>, in the order you add them.",
    },
    faqs: [
      {
        q: "What's the difference between Kling 4.5 Preview and Kling VIDEO 4.0?",
        a: "Kling 4.5 Preview is an early release of Kling's next model. It runs longer (up to 45 seconds against 30) and handles story-length prompts, but takes only a first and last frame. Kling VIDEO 4.0 adds reference images and videos, up to 10 keyframes, video editing and a 720p tier.",
      },
      {
        q: "How much does Kling 4.5 Preview cost?",
        a: `${rate(KLING_45, "480p")} a second at 480p and ${rate(KLING_45, "1080p")} at 1080p, so a 10-second clip is about ${clip(KLING_45, "480p", 10)} at 480p or ${clip(KLING_45, "1080p", 10)} at 1080p. The composer shows the estimate for your exact settings, launch discounts included.`,
      },
      {
        q: "How long can a Kling 4.5 Preview clip be?",
        a: "Between 3 and 45 seconds, 10 by default. Choose Auto and it takes the length from your prompt, or 30 seconds if the prompt doesn't name one.",
      },
      {
        q: "Does Kling 4.5 Preview generate sound?",
        a: "Yes. Every clip comes with audio generated alongside the picture, so describe the sounds you want in the prompt.",
      },
    {
      q: "How do I connect a first frame and last frame that look very different?",
      a: "Give the scene a reason to change. For the bakery, keep the camera facing the counter in both images and let the baker switch on the lights. If the final frame also needs a different viewpoint, separate that camera move into its own shot.",
    },
    ],
    alternatives: [
      { slug: "kling-video-4-0", why: "References, up to 10 keyframes, video editing and a 720p tier." },
      { slug: "pixverse-v7", why: "Clips up to 60 seconds, mixed references, and 1080p for less per second." },
      { slug: "happywan", why: "Clips up to 45 seconds, plus editing and extending your own footage." },
    ],
    tools: ["/text-to-video", "/image-to-video"],
  },
  {
    id: HEYGEN,
    slug: "heygen-video-1-0",
    updated: "2026-12-28",
    name: "HeyGen Video 1.0",
    maker: "HeyGen",
    title: "HeyGen Video 1.0 AI Generator – Talking Clips Online",
    description: `Use HeyGen Video 1.0 online: 5 to 30 second clips with dialogue, ambience and sound effects in one pass, from ${rate(HEYGEN, "480p")}/s, up to 2K. Specs and prices.`,
    h1: "HeyGen Video 1.0: AI Video Where People Actually Talk",
    summary: "Clips of 5 to 30 seconds with dialogue and sound in the same pass, from 480p drafts to 2K, at low prices.",
    intro:
      "HeyGen Video 1.0 is HeyGen's first video generation model, and it's built for people who talk. Write the line in quotes and it generates the whole shot, the person, the setting, the voice, the ambience and the sound effects, in one pass, with the mouth already in sync. There's no separate lip-sync step to run afterwards. Clips run 5 to 30 seconds, and the prices are some of the lowest in the studio.",
    audio: true,
    strengths: [
      "Dialogue, ambience and sound effects generated with the picture, with no separate lip-sync step.",
      `Low prices: ${rate(HEYGEN, "480p")} a second at 480p and ${rate(HEYGEN, "768p")} at 768p.`,
      `2K costs the same as 1080p (${rate(HEYGEN, "2K")} a second).`,
      "Clips of 5 to 30 seconds, or Auto, which sets the length from the dialogue in quotes (at least 8 seconds).",
      "A first frame, or up to 9 reference images, 3 reference videos and 3 audio clips.",
      "Automatic prompt rewriting at four levels, from off to ultra quality, plus a seed for repeatable results.",
    ],
    bestFor: [
      { title: "Presenter shots", body: "Someone talking to camera about a product, a lesson or an announcement." },
      { title: "Creator-style ads", body: "A person reacting to and talking about your product. See the [AI UGC video generator](/ai-ugc-video-generator)." },
      { title: "Training and explainers", body: "Short spoken clips for onboarding, how-tos and internal updates." },
      { title: "Social video", body: "Talking clips for Reels, Shorts and TikTok at 480p or 768p prices." },
    ],
    limits: [
      "1080p and 2K come in 16:9 and 9:16 only. The other shapes (~21:9, 4:3, 1:1 and 3:4) stop at 768p.",
      "With reference media, a clip is at most 15 seconds, and the same goes when prompt rewriting is off or set to ultra quality.",
      `References switch to higher reference rates (${heygenReference("768p")} a second at 768p), reference images after the first ${heygenImages.free} cost ${usd(heygenImages.price)} each, and each second of reference video is billed again (${heygenVideoInput("768p")} at 768p).`,
      "A first frame can't be combined with references, and reference audio needs a reference image or video to go with it.",
      "Without a first frame or a reference, pick an exact size rather than a resolution preset.",
    ],
    prompt: {
      text: "A friendly barista in a busy coffee shop leans on the counter, looks into the camera and says “Okay, here's the secret: we steam the milk twice.” Espresso machine hissing, cups clinking, soft indie music in the background. Medium close-up, warm morning light.",
      note: "Put every spoken line in quotes, and set the length to Auto so the clip runs as long as the dialogue needs. Draft at 480p, then render the keeper at 1080p or 2K for the same price either way.",
    },
    faqs: [
      {
        q: "Can HeyGen Video 1.0 make people talk?",
        a: "Yes, and it's what the model is built for. Write the dialogue in quotes and it generates the voice and the matching lip movement in the same pass as the picture, along with ambience and sound effects.",
      },
      {
        q: "How much does HeyGen Video 1.0 cost?",
        a: `${rate(HEYGEN, "480p")} a second at 480p, ${rate(HEYGEN, "768p")} at 768p, and ${rate(HEYGEN, "1080p")} at both 1080p and 2K, so a 10-second 768p clip is about ${clip(HEYGEN, "768p", 10)}. Reference images, videos and audio switch to slightly higher rates, with small extra charges for more than ${heygenImages.free} reference images and for reference video. The composer shows the estimate for your exact settings.`,
      },
      {
        q: "How long can a HeyGen Video 1.0 clip be?",
        a: "Between 5 and 30 seconds. With reference media, or with prompt rewriting off or on ultra quality, the limit is 15 seconds. For a longer video, make several clips and join them in the [timeline editor](/edit).",
      },
      {
        q: "Is this the same as a HeyGen avatar?",
        a: "No. This is HeyGen's video generation model: it creates the whole shot from your prompt, a first frame or references, the person included. It doesn't use a saved avatar.",
      },
    {
      q: "How can I fit a spoken script into a short HeyGen video?",
      a: "Read the line aloud at the pace you want and time it with the pauses included. Leave room for a breath or a glance at the product. If the copy barely fits, move one detail to a caption. Use the [dialogue timing guide](/blog/ai-video-sound-test) to check the ending.",
    },
    ],
    alternatives: [
      { slug: "grok-imagine-video-1-5", why: "Talking characters from a still, with preset voices." },
      { slug: "seedance-2-0-mini", why: "Another low-cost model with sound and references." },
      { slug: "happyhorse-1-1", why: "Close-up performances and multi-character scenes." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-ugc-video-generator"],
  },
  {
    id: PIXVERSE,
    slug: "pixverse-v7",
    updated: "2026-12-28",
    name: "PixVerse V7",
    maker: "PixVerse",
    title: "PixVerse V7 AI Video Generator – 60-Second Clips Online",
    description: `Use PixVerse V7 online: one shot of up to 60 seconds from text, a first frame or mixed references, with optional sound, from ${rate(PIXVERSE, "480p")}/s up to 2K.`,
    h1: "PixVerse V7: Minute-Long AI Video in One Generation",
    summary: "Single clips of up to 60 seconds at up to 2K, with long timed prompts, mixed references and optional sound.",
    intro:
      "PixVerse V7 is PixVerse's newest video model, and its headline is length: one generation can run a full minute, far longer than most models in the studio allow. Instead of stitching short clips together, you write the whole scene in one prompt, with timestamps if you want to say when each action, cut or line lands, and get it back as a single take. Images, videos and audio clips can steer the characters, the camera and the pacing, and sound is one switch away.",
    audio: true,
    strengths: [
      "Clips of 3 to 60 seconds in one generation, the longest of any model in the studio.",
      "Prompts of up to 20,000 characters, with timestamps to place actions, cuts and dialogue.",
      "Up to 30 reference images, 5 reference videos and 5 audio clips, in any combination, each named in the prompt (@Image1, @Video1, @Audio1).",
      "One rate per resolution: references and sound don't cost extra.",
      "480p to 2K, in eight shapes from wide ~21:9 to vertical 9:16.",
      "A first-frame image to set the opening shot, and up to 4 variations per run.",
    ],
    bestFor: [
      { title: "Ads and product stories", body: "A full 30- or 60-second spot as one continuous take, timed beat by beat in the prompt." },
      { title: "Short drama", body: "Scenes with recurring characters held steady by reference images, and dialogue placed with timestamps." },
      { title: "Music videos", body: "Attach the track as reference audio to set the rhythm. See the [AI music video generator](/ai-music-video-generator)." },
      { title: "Animating a still", body: "Start from a first frame and let the shot run for as long as it needs. See [AI image to video](/image-to-video)." },
    ],
    limits: [
      "Only a first frame: no last frame or in-between keyframes, and a first frame can't be combined with references.",
      "There's no input video to edit or extend. For that, use [Seedance 2.5](/models/seedance-2-5) or [HappyWan](/models/happywan).",
      `2K costs nearly twice 1080p (${rate(PIXVERSE, "2K")} against ${rate(PIXVERSE, "1080p")} a second), so a full minute at 2K is about ${clip(PIXVERSE, "2K", 60)}.`,
      "Without a first frame, reference image or reference video, pick an exact size: reference audio alone doesn't set the shape.",
      "A prompt is required unless you start from a first frame, and there's no seed setting for repeating a result exactly.",
    ],
    prompt: {
      text: "0–5s: A lighthouse keeper climbs a spiral staircase at dusk, lantern in hand, wind howling against the windows. 5–10s: He reaches the lamp room and strikes a match, and the great lens flares to life. 10–15s: Wide shot from the sea as the beam sweeps across the waves, gulls crying and a foghorn sounding in the distance.",
      note: "Set the duration to match your last timestamp (15 seconds here) and turn on Audio for the wind, gulls and foghorn. With attachments, type @ in the prompt to name one, such as @Image1 for the first reference image.",
    },
    faqs: [
      {
        q: "How long can a PixVerse V7 video be?",
        a: "Anywhere from 3 to 60 seconds in a single generation, 5 by default. For something longer still, make several clips and join them in the [timeline editor](/edit).",
      },
      {
        q: "How much does PixVerse V7 cost?",
        a: `${rate(PIXVERSE, "480p")} a second at 480p, ${rate(PIXVERSE, "720p")} at 720p, ${rate(PIXVERSE, "1080p")} at 1080p and ${rate(PIXVERSE, "2K")} at 2K. A 10-second 720p clip is about ${clip(PIXVERSE, "720p", 10)}, and a full minute at 1080p about ${clip(PIXVERSE, "1080p", 60)}. Reference media and sound don't change the rate.`,
      },
      {
        q: "How do I point PixVerse V7 at a specific reference?",
        a: "Each attachment gets a tag in the order you add it: @Image1, @Image2, @Video1, @Audio1 and so on. Type @ in the prompt box to pick one, then describe what it should do, for example \"@Image1 walks into the room from @Video1\".",
      },
      {
        q: "Can I control when things happen in the clip?",
        a: "Yes. Write timestamps in the prompt, such as \"0–5s\" and \"5–10s\", and PixVerse V7 times the actions, cuts and dialogue to them. It's the easiest way to plan a long take.",
      },
    {
      q: "What should I do if PixVerse skips a timed scene?",
      a: "Look at the interval just before the missing action. If the lighthouse keeper has to climb the stairs, unlock a door and light a lamp in that interval, move the start closer to the door. Test the shortened sequence before extending the total duration.",
    },
    ],
    alternatives: [
      { slug: "happywan", why: "Clips up to 45 seconds, plus editing and extending footage you already have." },
      { slug: "seedance-2-5", why: "Reference-heavy clips up to 30 seconds, with edit and extend modes." },
      { slug: "heygen-video-1-0", why: "Talking-to-camera clips, with 2K for far less per second." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-music-video-generator"],
  },
  {
    id: MAGI,
    slug: "magi-2",
    updated: "2026-12-28",
    name: "Magi-2",
    maker: "Sand AI",
    title: "Magi-2 AI Video Generator – 1080p Clips up to 30s",
    description: `Use Sand AI's Magi-2 online: 4 to 30 second 1080p clips with optional sound, from text, first and last frames or mixed references, at ${rate(MAGI, "1080p")}/s.`,
    h1: "Magi-2: 1080p AI Video From Text, Frames or References",
    summary: "1080p clips of 4 to 30 seconds with optional sound, from text, first and last frames, or reference images, videos and audio.",
    intro:
      "Magi-2 is Sand AI's video model. Every clip comes out at 1080p and can run anywhere from 4 to 30 seconds, in six shapes from wide 21:9 to vertical 9:16. It works three ways: from a prompt alone, from a starting image (with the frame it should end on, if you have one), or guided by a mix of reference images, videos and audio clips. Sound is generated with the picture unless you switch it off, and every clip is billed at the same rate per second.",
    audio: true,
    strengths: [
      "Clips of 4 to 30 seconds, chosen to the second.",
      "Every clip at 1080p, in six shapes: 21:9, 16:9, 4:3, 1:1, 3:4 and 9:16.",
      "A first frame, with an optional last frame, to fix where the shot starts and where it lands.",
      "Up to 10 reference images, 5 reference videos and 5 reference audio clips, in any mix.",
      `One rate of ${rate(MAGI, "1080p")} a second, and reference media isn't billed.`,
      "A synchronized soundtrack, on by default, plus optional prompt rewriting and a seed to come back to a result you liked.",
    ],
    bestFor: [
      { title: "One idea, every format", body: "Vertical 9:16 for Reels and Shorts, square for feeds and 21:9 for a cinematic banner, all at full HD. See [AI text to video](/text-to-video)." },
      { title: "Photos with a planned ending", body: "Give the first frame and, if you like, the last one, then describe the motion between them. See [AI image to video](/image-to-video)." },
      { title: "Products and characters", body: "Show a product, a character or a location in reference images, and add a reference video of the movement you're after." },
      { title: "Clips cut to sound", body: "Attach a voice line, music or effects as reference audio to guide the clip. See the [AI music video generator](/ai-music-video-generator)." },
    ],
    limits: [
      "1080p only, with no cheaper low-resolution tier for drafts. For cheap test runs, try [Gemini Omni Flash 1.2](/models/gemini-omni-flash-1-2) at 360p.",
      "Frame images and reference media can't be combined in one generation, and a last frame needs a first frame to go with it.",
      "There's no input video to edit or extend. For that, use [Seedance 2.5](/models/seedance-2-5) or [HappyWan](/models/happywan).",
      "Reference videos must be MP4 or MOV and reference audio WAV or MP3, each 2 to 30 seconds long and 30 seconds in total per type. Audio is added by link rather than uploaded.",
      `One video per generation, and a prompt is required unless you start from a frame or references. A full 30 seconds costs about ${clip(MAGI, "1080p", 30)}.`,
    ],
    prompt: {
      text: "Slow push-in on a street-food stall at night in the rain. The cook tosses noodles in a flaming wok, steam rising into the neon light, while customers huddle under the awning. Cut to a close-up of the sizzling pan, then a wide shot of the busy street. Sizzling oil, rain drumming on the canvas roof, distant traffic.",
      note: "Leave Audio on for the sizzle and the rain, and pick 16:9 at around 10 seconds. From a first frame, the prompt only needs to describe the motion. With references, say what each one shows, such as \"the cook from the reference image\".",
    },
    faqs: [
      {
        q: "What can Magi-2 start from?",
        a: "A text prompt alone, a first frame (with an optional last frame), or up to 10 reference images, 5 reference videos and 5 reference audio clips. Frames and references can't be mixed in one generation; the studio sends each kind of request to the right mode for you.",
      },
      {
        q: "How much does Magi-2 cost?",
        a: `A flat ${rate(MAGI, "1080p")} a second at 1080p, so a 5-second clip is about ${clip(MAGI, "1080p", 5)} and a full 30 seconds about ${clip(MAGI, "1080p", 30)}. Reference media isn't billed, and failed generations aren't charged.`,
      },
      {
        q: "Does Magi-2 generate sound?",
        a: "Yes. A soundtrack synchronized with the picture is on by default, so describe the sounds you want in the prompt, or switch Audio off for a silent clip.",
      },
      {
        q: "Which aspect ratios does Magi-2 support?",
        a: "21:9, 16:9, 4:3, 1:1, 3:4 and 9:16, all at 1080p. Pick one in the size menu; when you start from a first frame, choose the shape that matches your image.",
      },
    {
      q: "How do I match the lighting in the first and last frames?",
      a: "Look for a shadow or a highlight that appears in both pictures. At a food stall, use the reflection on the counter to judge the direction of the light. If it swaps sides, choose a closer match or describe a light moving across the scene between the two frames.",
    },
    ],
    alternatives: [
      { slug: "pixverse-v7", why: "Clips up to 60 seconds, from 480p to 2K, with mixed references." },
      { slug: "seedance-2-5", why: "Reference-heavy clips up to 30 seconds, plus edit and extend modes." },
      { slug: "kling-video-4-0", why: "References, up to 10 keyframes, video editing and a 720p tier." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-music-video-generator"],
  },
  {
    id: MUSE,
    slug: "muse-video-2",
    updated: "2026-12-28",
    name: "Muse Video 2",
    maker: "Meta",
    title: "Muse Video 2 AI Video Generator – Edit, Extend, 30s Clips",
    description: `Use Meta's Muse Video 2 online: 4 to 30 second 720p clips with sound from text, a photo or references, plus video editing and extending, at ${rate(MUSE, "720p")}/s.`,
    h1: "Muse Video 2: Meta's AI Video Model With Sound, Edit and Extend",
    summary: "720p clips of 4 to 30 seconds, always with sound, from text, a first frame or references, and edits or continuations of your own videos.",
    intro:
      "Muse Video 2 is Meta's video model. Every clip is 720p, comes with its own soundtrack and runs anywhere from 4 to 30 seconds, in six shapes from wide 21:9 to vertical 9:16. It can start from a prompt, animate a photo as the first frame, or build a scene from up to 20 reference images and 5 voice or music clips that you name in the prompt as @Image1 or @Audio1. It also works on footage you already have: restyle or change up to 5 videos, or pick a clip up from its last frame and keep the story going.",
    audio: true,
    strengths: [
      "Clips of 4 to 30 seconds, chosen to the second.",
      "Sound on every clip: describe the dialogue (in quotes, with the speaker), effects and music in the prompt.",
      "Up to 20 reference images of characters, products and places, plus up to 5 voice or music clips to match.",
      "Video editing: restyle a clip, change the weather or time of day, or add, remove and replace things in up to 5 videos at once.",
      "Extending: continue a clip from its last frame, or write \"Hard cut to\" and a new place for a fresh scene.",
      `One rate of ${rate(MUSE, "720p")} a second for every mode and shape.`,
    ],
    bestFor: [
      { title: "Scenes with talking characters", body: "Show the cast in reference images, write their lines in quotes, and add a voice clip for each. See the [AI video generator with sound](/ai-video-generator-with-sound)." },
      { title: "Bringing a photo to life", body: "Use a photo as the first frame and describe the motion, camera and sound. See [AI image to video](/image-to-video)." },
      { title: "Reworking footage you have", body: "Turn a daytime clip into a snowy night, swap an outfit or add effects. See the [AI video editor](/ai-video-editor)." },
      { title: "Longer stories, shot by shot", body: "Keep a clip going from its last frame, a few seconds at a time. See the [AI video extender](/ai-video-extender)." },
    ],
    limits: [
      "720p only. For 1080p, try [Magi-2](/models/magi-2) or [Seedance 2.5](/models/seedance-2-5).",
      "A prompt is always required, sound can't be switched off, and there's no seed or last-frame option.",
      "A first frame can't be combined with references or a video. Videos to edit must be at least 4 seconds each and 30 seconds in total.",
      `Edits and extensions also bill the input video at ${rate(MUSE, "720p")} a second, up to 30 seconds of it. An extension returns only the new footage.`,
      "One video per generation. Voice and music clips are added by link rather than uploaded, and only their first 30 seconds are used.",
    ],
    prompt: {
      text: "Handheld shot in a busy bakery at dawn. @Image1 slides a tray of croissants out of the oven and turns to the camera, smiling: \"First batch of the day!\" Flour drifts through the warm light; the oven door clanks shut and a radio plays softly in the background.",
      note: "Attach a photo of your baker as the first reference image so @Image1 points to it. Without references, describe the person instead. When extending, write only what happens next; when editing, say what to change, such as \"make it a snowy winter night, keeping the camera move\".",
    },
    faqs: [
      {
        q: "What can Muse Video 2 start from?",
        a: "A prompt alone, a photo as the first frame, up to 20 reference images and 5 voice or music clips, up to 5 videos to edit, or one clip to continue. The studio picks the right mode from what you attach and whether you choose Edit or Extend.",
      },
      {
        q: "How much does Muse Video 2 cost?",
        a: `${rate(MUSE, "720p")} a second of new video, so a 5-second clip is about ${clip(MUSE, "720p", 5)} and a full 30 seconds about ${clip(MUSE, "720p", 30)}. Editing and extending also bill the input video at the same rate, up to 30 seconds of it. Failed generations aren't charged.`,
      },
      {
        q: "Does Muse Video 2 generate sound?",
        a: "Always. Dialogue, effects and music are generated with the picture, so write them into the prompt, with spoken lines in quotes. Add a voice or music clip as a reference to match a particular voice or track.",
      },
      {
        q: "Can Muse Video 2 extend a video?",
        a: "Yes. Choose Extend on an attached clip, or use Extend in the gallery, and describe what happens next. It continues from the clip's last frame and returns 4 to 30 seconds of new footage.",
      },
    {
      q: "How do I continue a bakery scene without repeating the previous action?",
      a: "Watch the last frame and describe the new starting position. If the tray is already out of the oven, begin with the baker carrying it to a cooling rack. Keep a detail such as the colour of the oven gloves in the prompt and check it across the join.",
    },
    ],
    alternatives: [
      { slug: "seedance-2-5", why: "Edit and extend too, with 1080p and up to 30 reference images." },
      { slug: "magi-2", why: "1080p clips up to 30 seconds, with first and last frames and optional sound." },
      { slug: "gemini-omni-flash-1-2", why: "Cheap 360p drafts, with edit and extend modes." },
    ],
    tools: ["/text-to-video", "/image-to-video", "/ai-video-editor", "/ai-video-extender", "/ai-video-generator-with-sound"],
  },
  ...imageModelPages,
];

/** The /models index changes whenever any model page does. ISO dates sort as strings. */
export const MODELS_UPDATED = modelPages.map((m) => m.updated).sort().at(-1)!;

export function modelPageBySlug(slug: string) {
  return modelPages.find((m) => m.slug === slug);
}

/** The model page path for an AIR id, if the model has one. */
export function modelPageHref(id: string) {
  const page = modelPages.find((m) => m.id === id);
  return page && `/models/${page.slug}`;
}
