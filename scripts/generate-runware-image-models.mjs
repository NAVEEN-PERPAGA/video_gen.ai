/**
 * Generates data/image/models/runware/*.json (the compact per-model request
 * schemas the app uses) from Runware's OpenAPI files in
 * data/image/schemas/runware/. See scripts/runware-schema.mjs.
 *
 *   node scripts/generate-runware-image-models.mjs
 */
import { generate, PAIR, PRESET, RES_XOR } from "./runware-schema.mjs";

const SRC = "data/image/schemas/runware";
const OUT = "data/image/models/runware";

/**
 * Published prices, per generated image (USD). Taken from each schema's
 * `x-pricing` block and the model's docs page (https://runware.ai/docs/models/<id>).
 * Re-check when rates change.
 *
 * perImage       tier -> price per image; tiers match the model's `resolution`
 *                values, "*" = same price at every size
 * perInputImage  surcharge per input image (after `free` images) of `kinds`
 * bySetting      perImage tables picked by a setting's value (e.g. FLUX 3.1's
 *                `mode: "fast"`); values not listed use perImage
 * tierPixels     output pixels per tier, for tiers that don't match the
 *                shared table in lib/runware/pricing.ts
 * promo          temporary discount, applied until `until` (inclusive)
 * approximate    token- or step-billed models: prices from Runware's examples
 * checked        date these prices were checked, when newer than CHECKED
 */
const CHECKED = "2026-09-30";
const PRICING = {
  "alibaba-qwen-image-3-5": {
    perImage: { "1K": 0.012, "2K": 0.024 },
    perInputImage: { price: 0.008, free: 0, kinds: ["referenceImages"] },
    checked: "2026-12-31",
  },
  "bfl-flux-2-klein-9b": {
    perImage: { "*": 0.00078 },
    approximate: true,
    note: "Priced at 1024×1024 with 4 steps; larger sizes, more steps and reference images cost more.",
  },
  "bfl-flux-3-image": { perImage: { "0.75K": 0.041, "1K": 0.048, "2K": 0.1, "4K": 0.607 } },
  "bfl-flux-3-1-image": {
    // Quality mode (the default). Fast mode is cheaper at every size.
    perImage: { "1K": 0.03, "1.5K": 0.042, "2K": 0.06, "2.5K": 0.13, "3.5K": 0.203, "4K": 0.28 },
    bySetting: {
      setting: "mode",
      rates: { fast: { "1K": 0.015, "1.5K": 0.024, "2K": 0.04, "2.5K": 0.066, "3.5K": 0.089, "4K": 0.11 } },
    },
    // Tiers are megapixel counts (1K ≈ 1 MP ... 4K ≈ 16 MP), not 16:9 frame sizes.
    tierPixels: { "1K": 1 << 20, "1.5K": 2 << 20, "2K": 4 << 20, "2.5K": 8 << 20, "3.5K": 12 << 20, "4K": 16 << 20 },
    promo: { factor: 0.5, until: "2026-12-17", label: "50% off until 17 Dec" },
    checked: "2026-12-07",
  },
  "google-nano-banana-2": {
    perImage: { "0.5K": 0.04657, "1K": 0.06895, "2K": 0.10255, "4K": 0.15295 },
    perInputImage: { price: 0.00028, free: 0, kinds: ["referenceImages"] },
    note: "Grounded search adds $0.14.",
  },
  "google-nano-banana-2-1": {
    perImage: { "1K": 0.0341, "2K": 0.0524, "4K": 0.0756 },
    approximate: true,
    note: "Billed per token ($30 per 1M image output tokens); reference inputs and grounded search cost more.",
  },
  "google-nano-banana-2-lite": {
    perImage: { "1K": 0.0336 },
    approximate: true,
    note: "Billed per token ($30 per 1M image output tokens); input tokens add a little on top.",
  },
  "google-gemini-nano-banana-3": {
    // Runware's floor prices per tier; real runs land a little above them.
    perImage: { "1K": 0.0336, "2K": 0.0504, "4K": 0.1134, "8K": 0.3402 },
    perInputImage: { price: 0.00168, free: 0, kinds: ["referenceImages"] },
    // Tiers are square-ish megapixel counts (8K 1:1 is 8192×8192), not 16:9 frame sizes.
    tierPixels: { "1K": 1024 * 1024, "2K": 2048 * 2048, "4K": 4096 * 4096, "8K": 8192 * 8192 },
    approximate: true,
    note: "Billed per token ($30 per 1M image output tokens); thinking, reference videos and grounded search cost more.",
    checked: "2026-12-09",
  },
  "meta-muse-image": { perImage: { "*": 0.01 } },
  "meta-muse-image-2": { perImage: { "*": 0.01 }, checked: "2026-12-19" },
  "openai-gpt-image-2-5-flare": {
    perImage: { "*": 0.0431 },
    approximate: true,
    note: "Billed per token ($30 per 1M image output tokens); varies with size and quality.",
  },
  "openai-gpt-image-2-5-sunburst": {
    perImage: { "*": 0.167 },
    approximate: true,
    note: "Billed per token ($30 per 1M image output tokens); varies with size and quality.",
  },
  "openai-gpt-image-2-6-flare": {
    perImage: { "*": 0.167 },
    approximate: true,
    note: "Billed per token ($30 per 1M image output tokens); varies with size and quality.",
  },
  "openai-gpt-image-2-6-sunburst": {
    perImage: { "*": 0.0431 },
    approximate: true,
    note: "Billed per token ($30 per 1M image output tokens); varies with size and quality.",
  },
  "xai-grok-imagine-image-2-0": {
    perImage: { "1K": 0.04, "2K": 0.06 },
    perInputImage: { price: 0.01, free: 0, kinds: ["referenceImages"] },
    note: "Low quality; medium quality adds $0.02.",
  },
};

// One entry per `allOf` condition, in the same order, so a failed condition
// can be reported with its sentence (see lib/runware/request.ts).
const PRESET_NEEDS_REFERENCE = "A resolution preset needs a reference image.";
const SIZE_WITHOUT_REFERENCE = "Without reference images, pick an exact size.";
const GPT_IMAGE = [
  PAIR,
  "A transparent background needs PNG or WEBP output.",
  "A mask image needs a reference image.",
];
// GPT Image 2.6 adds GIF/SVG output and markup images (marks drawn over a reference).
const GPT_IMAGE_2_6 = [
  PAIR,
  "Use either a mask image or a markup image, not both.",
  "GIF output can't use reference images.",
  "GIF output is at most 960 pixels wide and tall.",
  "A transparent background needs PNG or WEBP output.",
  "A mask image needs a reference image.",
  "A markup image needs a reference image.",
  "GIF settings need GIF output.",
  "SVG settings need SVG output.",
  "This SVG model takes thinking level none, low, medium, high or xhigh.",
  "This SVG model takes thinking level none, low, medium, high, xhigh or max.",
  "This SVG model takes thinking level low, medium, high, xhigh or max.",
];

const RULES = {
  "alibaba-qwen-image-3-5": [
    PAIR,
    SIZE_WITHOUT_REFERENCE,
    "Turn on prompt extension to use a rewrite mode or thinking.",
    "Consistent edit needs at least one reference image.",
    "A transparent background needs PNG or WEBP output and consistent edit turned off.",
  ],
  "bfl-flux-2-klein-9b": [PAIR, "Use either acceleration or accelerator options, not both."],
  "bfl-flux-3-image": [
    PAIR,
    RES_XOR,
    PRESET,
    PRESET_NEEDS_REFERENCE,
    "Without reference images, bounding boxes can only set a target box.",
  ],
  "bfl-flux-3-1-image": [
    PAIR,
    RES_XOR,
    "A mask image needs a reference image, and works with at most 9 of them.",
    "Without reference images, bounding boxes can only set a target box.",
    "With reference images, each bounding box either takes an element from a reference (index and source box) or adds a new one.",
  ],
  "google-nano-banana-2": [PAIR, RES_XOR, PRESET, PRESET_NEEDS_REFERENCE],
  "google-nano-banana-2-1": [PAIR, RES_XOR, PRESET, PRESET_NEEDS_REFERENCE],
  "google-nano-banana-2-lite": [PAIR, SIZE_WITHOUT_REFERENCE, RES_XOR, PRESET, PRESET_NEEDS_REFERENCE],
  "google-gemini-nano-banana-3": [
    PAIR,
    RES_XOR,
    "Upscaling takes no prompt, system prompt, thinking level, search, background, reference video or mask.",
    "SVG output can't use search grounding or a mask image.",
    PRESET,
    "A mask image needs a reference image.",
    "A transparent background needs PNG or WEBP output.",
    "Upscaling takes exactly one reference image, a resolution of 2K, 4K or 8K, and JPG, PNG or WEBP output.",
    "Upscaling needs a resolution.",
    "Enter a prompt (only upscaling works without one).",
  ],
  "meta-muse-image": [PAIR, RES_XOR, PRESET_NEEDS_REFERENCE, PRESET],
  "meta-muse-image-2": [PAIR],
  "openai-gpt-image-2-5-flare": GPT_IMAGE,
  "openai-gpt-image-2-5-sunburst": GPT_IMAGE,
  "openai-gpt-image-2-6-flare": GPT_IMAGE_2_6,
  "openai-gpt-image-2-6-sunburst": GPT_IMAGE_2_6,
  "xai-grok-imagine-image-2-0": [PAIR, SIZE_WITHOUT_REFERENCE, RES_XOR, PRESET, PRESET_NEEDS_REFERENCE],
};

// Order fields the way a request is usually read: identity, prompt, image
// shape, sampling, inputs, settings, then delivery options.
const FIELD_ORDER = [
  "model", "taskType", "taskUUID", "positivePrompt", "negativePrompt", "width", "height", "resolution",
  "seed", "numberResults", "steps", "CFGScale", "scheduler", "lora", "settings", "inputs", "safety",
];

/**
 * GPT Image 2.6 and Nano Banana 3 can author SVG, but the API would store the
 * result as an opaque file (node_scalable has no SVG type, since SVG can carry
 * scripts) and SVG authoring bills extra tokens we don't estimate, so it isn't
 * offered. GPT Image 2.6 also has `settings.svg` options, dropped with it, and
 * the "vectorize" capability (SVG output) goes too.
 */
function withoutSvg(task, info) {
  const format = task.properties.outputFormat;
  format.enum = format.enum.filter((f) => f !== "SVG");
  delete task.properties.settings.properties.svg;
  info["x-capabilities"] = info["x-capabilities"].filter((c) => c !== "vectorize");
}

generate({
  src: SRC, out: OUT, type: "image", pricing: PRICING, checked: CHECKED, rules: RULES, fieldOrder: FIELD_ORDER,
  adjust: {
    "openai-gpt-image-2-6-flare": withoutSvg,
    "openai-gpt-image-2-6-sunburst": withoutSvg,
    "google-gemini-nano-banana-3": withoutSvg,
  },
});
