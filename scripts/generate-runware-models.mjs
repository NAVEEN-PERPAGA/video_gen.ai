/**
 * Generates data/video/models/runware/*.json (the compact per-model request
 * schemas the app uses) from Runware's OpenAPI files in
 * data/video/schemas/runware_ai/. See scripts/runware-schema.mjs.
 *
 *   node scripts/generate-runware-models.mjs
 */
import { generate, PAIR, PRESET, RES_XOR } from "./runware-schema.mjs";

const SRC = "data/video/schemas/runware_ai";
const OUT = "data/video/models/runware";

// Upscalers live in data/video/models/upscale_runware.
const SKIP = new Set([
  "bfl-flux-video-upscale.json",
  "bytedance-video-upscaler.json",
  "text_video_reference_models.json",
]);

/**
 * Published prices, per second of output video (USD), by resolution tier.
 * Runware doesn't expose a cost-estimate endpoint, so these are copied from
 * each model's docs page (https://runware.ai/docs/models/<id>) and checked
 * against the example prices in the OpenAPI files. Re-check when rates change.
 *
 * perSecond      tier -> rate; "*" = same rate at every resolution
 * videoInput     rates instead of perSecond when inputs.video is sent (edit/extend)
 * videoInputKinds  input kinds billed at the videoInput rate (default: just "video")
 * videoInputLabel  breakdown line for the videoInput rate (default "Video input rate")
 * bySetting      perSecond/videoInput tables picked by a setting's value (e.g.
 *                FLUX 3.1 Video's `mode: "fast"`); values not listed use the defaults
 * tierPixels     output pixels per tier, for tiers missing from (or named
 *                differently to) the shared table in lib/runware/pricing.ts
 * draft          rates when settings.draft is on
 * perInputImage  surcharge per input image (after `free` images) of `kinds`
 * inputVideoPerSecond  extra per second of uploaded video (length unknown up front);
 *                a number, or tier -> rate when it follows the output's tier
 * checked        date these prices were checked, when newer than CHECKED
 * promo          temporary discount, applied until `until` (inclusive)
 * approximate    token-billed models: rates derived from Runware's examples
 */
const CHECKED = "2026-09-24";
const PRICING = {
  "alibaba-happyhorse-1-1": { perSecond: { "720p": 0.14, "1080p": 0.18 } },
  // Published flat per-second rates; each second of input video is billed
  // again at the output's tier rate.
  "alibaba-happywan": {
    perSecond: { "480p": 0.05, "720p": 0.1, "1080p": 0.2 },
    inputVideoPerSecond: { "480p": 0.05, "720p": 0.1, "1080p": 0.2 },
    checked: "2026-12-08",
  },
  // The faster HappyWan: input video is billed at 60% of the output's tier rate.
  "alibaba-happywan-prime": {
    perSecond: { "480p": 0.068, "720p": 0.14, "1080p": 0.28 },
    inputVideoPerSecond: { "480p": 0.0408, "720p": 0.084, "1080p": 0.168 },
    checked: "2026-12-08",
  },
  "alibaba-wan3-0": { perSecond: { "480p": 0.05, "720p": 0.1, "1080p": 0.2 } },
  "alibaba-wan3-0-prime": { perSecond: { "480p": 0.068, "720p": 0.14, "1080p": 0.28 } },
  "bfl-flux-3-video": {
    perSecond: { "720p": 0.17, "1080p": 0.29 },
    videoInput: { "720p": 0.43, "1080p": 0.54 },
    draft: { perSecond: 0.04, videoInput: 0.06 },
    note: "Finalising a draft (draft cache) has no published price.",
  },
  // Quality mode (the default); fast mode is a little cheaper. Any reference
  // image, video or audio switches to the "References" rates.
  "bfl-flux-3-1-video": {
    perSecond: { "720p": 0.12, "1080p": 0.22, "2K": 0.28, "4K": 0.41 },
    videoInput: { "720p": 0.13, "1080p": 0.23, "2K": 0.3, "4K": 0.44 },
    videoInputKinds: ["referenceImages", "referenceVideos", "referenceAudios"],
    videoInputLabel: "Reference rate",
    bySetting: {
      setting: "mode",
      rates: { fast: { "720p": 0.1, "1080p": 0.2, "2K": 0.26, "4K": 0.39 } },
      videoInput: { fast: { "720p": 0.11, "1080p": 0.21, "2K": 0.28, "4K": 0.42 } },
    },
    // The `resolution` values are lowercase ("2k", "4k").
    tierPixels: { "2k": 2560 * 1440, "4k": 3840 * 2160 },
    promo: { factor: 0.5, until: "2026-12-23", label: "50% off until 23 Dec" },
    checked: "2026-12-10",
  },
  "bytedance-seedance-2-6": {
    perSecond: { "720p": 0.25483, "1080p": 0.62726, "4K": 1.0193 },
    videoInput: { "720p": 0.30492, "1080p": 0.75468, "4K": 1.25453 },
    videoInputKinds: ["video", "referenceVideos"],
    tierAliases: { "4k": "4K" },
    checked: "2026-12-19",
  },
  "bytedance-seedance-2-6-flash": {
    perSecond: { "720p": 0.10237, "1080p": 0.20582 },
    videoInput: { "720p": 0.12197, "1080p": 0.24503 },
    videoInputKinds: ["video", "referenceVideos"],
    checked: "2026-12-23",
  },
  "bytedance-seedance-2-5": {
    perSecond: { "480p": 0.102, "720p": 0.23, "1080p": 0.614 },
    videoInput: { "480p": 0.131, "720p": 0.295, "1080p": 0.734 },
    approximate: true,
    note: "Billed per token; per-second rates are Runware's published equivalents.",
  },
  // Published flat per-second rates (checked 2026-12-01); 480p and 720p only.
  // No input video; "video to video" is the rate with reference videos.
  "bytedance-seedance-2-0-mini": {
    perSecond: { "480p": 0.03798, "720p": 0.08168 },
    videoInput: { "480p": 0.043, "720p": 0.10637 },
    videoInputKinds: ["referenceVideos"],
  },
  // Published flat per-second rates (checked 2026-11-18); 480p and 720p only.
  "bytedance-seedance-2-5-flash": {
    perSecond: { "480p": 0.06781, "720p": 0.15246 },
    videoInput: { "480p": 0.08331, "720p": 0.18731 },
  },
  // Published flat per-second rates; the extend example (720p, 10s, $0.70) shows no video-input surcharge.
  "google-gemini-omni-flash-1-2": { perSecond: { "360p": 0.02, "720p": 0.07, "1080p": 0.1, "4K": 0.21 } },
  // Reference images, videos or audios switch to the reference rates; each
  // second of reference video is billed again at the output's tier rate, and
  // reference images after the first two cost extra.
  "heygen-video-1-0": {
    perSecond: { "480p": 0.02, "768p": 0.035, "1080p": 0.075, "2K": 0.075 },
    videoInput: { "480p": 0.025, "768p": 0.05, "1080p": 0.08, "2K": 0.095 },
    videoInputKinds: ["referenceImages", "referenceVideos", "referenceAudios"],
    videoInputLabel: "Reference rate",
    inputVideoPerSecond: { "480p": 0.025, "768p": 0.05, "1080p": 0.08, "2K": 0.095 },
    perInputImage: { price: 0.04, free: 2, kinds: ["referenceImages"] },
    // The `resolution` value is lowercase "2k", and its sizes are larger than a 16:9 2K frame.
    tierPixels: { "2k": 2856 * 1632, "2K": 2856 * 1632 },
    checked: "2026-12-10",
  },
  "klingai-video-4-0": {
    perSecond: { "720p": 0.157, "1080p": 0.235 },
    // Reference videos are billed at the video-input rate too (see the reference-to-video example).
    videoInput: { "720p": 0.188, "1080p": 0.282 },
    videoInputKinds: ["video", "referenceVideos"],
  },
  // 720p only. The reference-to-video example comes to the video-input rate, so reference videos count too.
  "klingai-video-4-0-flash": {
    perSecond: { "720p": 0.094 },
    videoInput: { "720p": 0.126 },
    videoInputKinds: ["video", "referenceVideos"],
    checked: "2026-12-08",
  },
  // Launch-week sale: Runware's sale rates are 20% off both tiers (its blurb says 25% off 480p,
  // but the listed 480p sale price is $0.0528, 20% off $0.066).
  "klingai-video-4-5-preview": {
    perSecond: { "480p": 0.066, "1080p": 0.246 },
    promo: { factor: 0.8, until: "2026-12-21", label: "20% off until 21 Dec" },
    checked: "2026-12-15",
  },
  "lightricks-ltx-2-3-fast": { perSecond: { "720p": 0.03, "1080p": 0.06, "2K": 0.12 } },
  "lightricks-ltx-2-5-fast": { perSecond: { "720p": 0.09, "1080p": 0.13, "2K": 0.19, "4K": 0.3 } },
  "minimax-h3": {
    perSecond: { "768p": 0.08, "1440p": 0.13 },
    perInputImage: { price: 0.04, free: 5, kinds: ["referenceImages"] },
    inputVideoPerSecond: 0.13,
  },
  "minimax-h3-fast": { perSecond: { "*": 0.046 } },
  // Uploaded (reference) video is billed at the same per-second rates, so no surcharge.
  "minimax-h3-highspeed": {
    perSecond: { "480p": 0.04, "768p": 0.06 },
    perInputImage: { price: 0.03, free: 5, kinds: ["referenceImages"] },
  },
  "minimax-h3-lite": {
    perSecond: { "480p": 0.025, "768p": 0.04 },
    perInputImage: { price: 0.02, free: 5, kinds: ["referenceImages"] },
  },
  "minimax-h3-max": {
    perSecond: { "480p": 0.05, "768p": 0.08 },
    promo: { factor: 0.5, until: "2026-09-30", label: "50% off until 30 Sep" },
  },
  "minimax-h3-max-turbo": {
    perSecond: { "480p": 0.025, "768p": 0.04 },
    promo: { factor: 0.5, until: "2026-09-30", label: "50% off until 30 Sep" },
  },
  // Published flat per-second rates; audio and reference media cost nothing extra
  // (the 720p reference-to-video example with audio comes to $0.35 for 5s).
  "pixverse-v7": {
    perSecond: { "480p": 0.035, "720p": 0.07, "1080p": 0.14, "2K": 0.26 },
    checked: "2026-12-15",
  },
  "xai-grok-imagine-video-1-5": {
    perSecond: { "480p": 0.08, "720p": 0.14, "1080p": 0.25 },
    perInputImage: { price: 0.01, free: 0, kinds: ["frameImages", "referenceImages"] },
  },
  "xai-grok-imagine-video-1-5-lite": {
    perSecond: { "480p": 0.02, "720p": 0.03, "1080p": 0.14 },
    perInputImage: { price: 0.01, free: 0, kinds: ["frameImages"] },
  },
};

// HappyWan and HappyWan Prime take identical requests.
const HAPPYWAN_RULES = [
  PAIR,
  "Frame images can't be combined with reference images, reference videos, reference audios or an input video.",
  "An input video can't be combined with reference videos.",
  RES_XOR,
  "With an input video, don't pick an exact size.",
  "The reference operation can't take an input video.",
  "When extending a video, reference images and reference audios can't be used.",
  "Edit/extend operations need an input video.",
  "The reference operation needs reference images, videos or audios.",
  "When editing a video, duration must be Auto.",
  PRESET,
];

const SEEDANCE_26_RULES = [
  "WEBM output doesn't support C2PA content marking.",
  PAIR,
  "Frame images can't be combined with reference media or an input video.",
  RES_XOR,
  "With frame images or an input video, use a resolution preset instead of an exact size.",
  "The reference operation can't use an input video.",
  "Enter a prompt, or add frame images, reference media or an input video.",
  "Edit/extend operations need an input video.",
  "The reference operation needs reference images, videos or audios.",
  "When editing a video, duration must be Auto.",
  PRESET,
];

// One entry per `allOf` condition, in the same order, so a failed condition
// can be reported with its sentence (see lib/runware/request.ts).
const RULES = {
  "alibaba-happyhorse-1-1": [
    PAIR,
    "Text-to-video (no frame or reference images) needs an exact size.",
    RES_XOR,
    "With a first frame, use a resolution preset instead of an exact size.",
    PRESET,
    "A resolution preset needs a frame or reference image to match.",
    "Enter a prompt, or add a first frame.",
  ],
  "alibaba-happywan": HAPPYWAN_RULES,
  "alibaba-happywan-prime": HAPPYWAN_RULES,
  "alibaba-wan3-0": [
    PAIR,
    "Without frame images, reference images or reference videos, pick an exact size.",
    "Frame images can't be combined with reference images, videos or audios.",
    RES_XOR,
    "Use either a document or a URL, not both.",
    "A resolution preset needs a frame image, reference image or reference video to match.",
    "Enter a prompt, or add a frame image or reference media.",
    PRESET,
  ],
  "alibaba-wan3-0-prime": [
    PAIR,
    "Without frame images, reference images or reference videos, pick an exact size.",
    "Frame images can't be combined with reference images, videos or audios.",
    RES_XOR,
    "Use either a document or a URL, not both.",
    "A resolution preset needs a frame image, reference image or reference video to match.",
    "Enter a prompt, or add a frame image or reference media.",
    PRESET,
  ],
  "bfl-flux-3-video": [
    PAIR,
    "Frame images and an input video can't be used together.",
    RES_XOR,
    "When finalising a draft (draft cache), don't send a prompt, duration, size, frame images, video, audio or draft settings.",
    "Enter a prompt, or add a draft cache to finalise.",
    "With 3 or more frame images, pick a duration in seconds.",
    "With frame images or a video, safety tolerance is at most 2.",
    PRESET,
  ],
  "bfl-flux-3-1-video": [
    PAIR,
    "A first frame can't be combined with reference images, videos or audios.",
    RES_XOR,
    PRESET,
  ],
  "bytedance-seedance-2-0-mini": [
    PAIR,
    "Without frame images, reference images or reference videos, pick an exact size.",
    RES_XOR,
    "Frame images can't be combined with reference images or reference videos.",
    PRESET,
    "Reference audio needs a frame image, reference image or reference video.",
    "A resolution preset needs a frame image, reference image or reference video to match.",
  ],
  "bytedance-seedance-2-6": SEEDANCE_26_RULES,
  "bytedance-seedance-2-6-flash": SEEDANCE_26_RULES,
  "bytedance-seedance-2-5": [
    PAIR,
    "Frame images can't be combined with reference images, reference videos or an input video.",
    RES_XOR,
    "With frame images or an input video, use a resolution preset instead of an exact size.",
    "Enter a prompt, or add frame images or reference media.",
    "Edit/extend operations need an input video.",
    "When editing a video, duration must be Auto.",
    PRESET,
  ],
  "bytedance-seedance-2-5-flash": [
    PAIR,
    "Frame images can't be combined with reference images, reference videos or an input video.",
    RES_XOR,
    "With frame images or an input video, use a resolution preset instead of an exact size.",
    "Enter a prompt, or add frame images or reference media.",
    "Edit/extend operations need an input video.",
    "When editing a video, duration must be Auto.",
    PRESET,
  ],
  "google-gemini-omni-flash-1-2": [
    PAIR,
    "Frame images can't be combined with reference images, reference videos or an input video.",
    "An input video can't be combined with reference videos.",
    RES_XOR,
    "With an input video, don't pick an exact size.",
    "When extending a video (input video plus a duration), reference images can't be used.",
    "With 2 frame images, reference media or an input video, duration is at most 10s.",
    PRESET,
  ],
  "heygen-video-1-0": [
    PAIR,
    RES_XOR,
    "With a first frame, don't pick an exact size: it follows the image.",
    "A first frame can't be combined with reference images, videos or audios.",
    "A resolution preset needs a first frame, reference image or reference video.",
    "Reference audio needs a reference image or reference video.",
    "With reference media, duration is at most 15s.",
    "With prompt enhancement disabled or on ultra quality, duration is at most 15s.",
    PRESET,
  ],
  "klingai-video-4-0": [
    PAIR,
    "Without frame images, reference images, reference videos, elements or an input video, pick an exact size.",
    RES_XOR,
    PRESET,
    "A resolution preset needs a frame image, reference image, reference video, element or input video to match.",
    "Enter a prompt, or add a first frame.",
    "With reference images, reference videos, elements or an input video, a prompt is required.",
  ],
  "klingai-video-4-0-flash": [
    PAIR,
    "Without a first frame, reference images, reference videos, elements or an input video, pick an exact size.",
    "Keeping the input video's audio can't be combined with element voices.",
    PRESET,
    "Enter a prompt, or add a first frame.",
    "With reference images, reference videos, elements or an input video, a prompt is required.",
    "With an exact size, a prompt is required.",
    "Keeping the input audio needs an input video or a reference video.",
  ],
  // The draftId rules stay (see OMIT_INPUTS) so the sentences line up with allOf.
  "klingai-video-4-5-preview": [
    PAIR,
    RES_XOR,
    "With frame images, don't pick an exact size: use a resolution preset or Auto.",
    "When rendering a draft at 1080p, don't send a prompt, duration or frame images.",
    PRESET,
    "Rendering a draft needs the 1080p resolution.",
    "Enter a prompt, or add a frame image.",
  ],
  "lightricks-ltx-2-3-fast": [PAIR],
  "lightricks-ltx-2-5-fast": [
    PAIR,
    "Frame images and audio can't be used together.",
    "With audio, don't set duration or camera movement: the video follows the audio's length.",
    "Audio needs a reference image.",
    "A reference image is only used together with audio.",
    "With audio, the size must be 1080p (1920×1080 or 1080×1920).",
    "At 48 or 50 fps, duration is at most 10s.",
    "At 2K or 4K, duration is at most 10s.",
    PRESET,
  ],
  "minimax-h3": [
    PAIR,
    "Frame images can't be combined with reference images, videos or audios.",
    RES_XOR,
    "With frame images, use a resolution preset instead of an exact size.",
    "A resolution preset needs a frame image, reference image or reference video.",
    PRESET,
    "Reference audio needs a reference image or reference video.",
  ],
  "minimax-h3-fast": [
    PAIR,
    "Frame images can't be combined with reference images, videos or audios.",
    "With frame images, choose Auto size (it follows the image).",
    "Reference audio needs a reference image or reference video.",
    PRESET,
  ],
  "minimax-h3-highspeed": [
    PAIR,
    "Frame images can't be combined with reference images, videos or audios.",
    "With frame images, use a resolution preset instead of an exact size.",
    "A resolution preset needs a frame image.",
    PRESET,
    "Reference audio needs a reference image or reference video.",
  ],
  "minimax-h3-lite": [
    PAIR,
    "Frame images can't be combined with reference images, videos or audios.",
    "With frame images, use a resolution preset instead of an exact size.",
    "A resolution preset needs a frame image.",
    PRESET,
    "Reference audio needs a reference image or reference video.",
  ],
  "minimax-h3-max": [
    PAIR,
    RES_XOR,
    "With frame images, use a resolution preset instead of an exact size.",
    "A resolution preset needs a frame image.",
    PRESET,
  ],
  "minimax-h3-max-turbo": [
    PAIR,
    RES_XOR,
    "With frame images, use a resolution preset instead of an exact size.",
    "A resolution preset needs a frame image.",
    PRESET,
  ],
  "pixverse-v7": [
    PAIR,
    "Without a first frame, reference images or reference videos, pick an exact size.",
    "A first frame can't be combined with reference images, videos or audios.",
    RES_XOR,
    "With a first frame, don't pick an exact size: use a resolution preset or Auto.",
    "Enter a prompt, or add a first frame.",
    "A resolution preset needs a first frame, reference image or reference video to match.",
    PRESET,
  ],
  "xai-grok-imagine-video-1-5": [
    PAIR,
    "Without a first frame, pick an exact size.",
    "A first frame and reference images can't be used together.",
    RES_XOR,
    PRESET,
    "A resolution preset needs a first frame.",
  ],
  "xai-grok-imagine-video-1-5-lite": [
    PAIR,
    "With a first frame, use Auto size or a resolution preset; without one, pick an exact size.",
    RES_XOR,
    PRESET,
  ],
};

// Order fields the way a request is usually read: identity, prompt, media
// shape, inputs, settings, then delivery options.
const FIELD_ORDER = [
  "model", "taskType", "taskUUID", "positivePrompt", "width", "height", "resolution",
  "duration", "fps", "seed", "numberResults", "speech", "lora", "settings", "inputs", "safety",
];

// Kling elements are objects (frontal image + angles, or a video, plus a voice)
// that the composer's flat asset lists can't express yet.
// Gemini Omni Flash 1.2's videoId edits an earlier Runware output by its
// outputs.videoId, which we don't store; edits go through inputs.video instead.
// Kling 4.5 Preview's draftId renders a 480p draft at 1080p from the draft's
// outputs.draftId, which we don't store either; a 1080p run starts afresh.
const OMIT_INPUTS = {
  "klingai-video-4-0": ["elements"],
  "klingai-video-4-0-flash": ["elements"],
  "google-gemini-omni-flash-1-2": ["videoId"],
  "klingai-video-4-5-preview": ["draftId"],
};

/**
 * Marks a switch setting as off unless sent, for one whose mere presence (even
 * `false`) triggers a rule: the request then leaves it out when it's off (see
 * buildTask in lib/runware/request.ts). Kling 4.0 Flash's preserveAudio needs an
 * input video whenever it's sent.
 */
const offByDefault = (key) => (task) => {
  task.properties.settings.properties[key].default = false;
};

const ADJUST = {
  "klingai-video-4-0-flash": offByDefault("preserveAudio"),
  // FLUX 3.1 Video renders 720p when no size is sent (per its docs), so "Auto" can be priced.
  "bfl-flux-3-1-video": (task) => {
    task.properties.resolution.default = "720p";
  },
};

generate({
  src: SRC, out: OUT, type: "video", skip: SKIP, pricing: PRICING, checked: CHECKED, rules: RULES,
  fieldOrder: FIELD_ORDER, omitInputs: OMIT_INPUTS, adjust: ADJUST,
});
