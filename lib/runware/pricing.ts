import type { RunwareModel } from "./models";
import { type ComposerValues, humanize, QWEN_IMAGE } from "./request";

/**
 * Live cost estimate from the `pricing` block in each model file (published
 * per-second rates for video, per-image prices for images, by resolution
 * tier). Runware only reports the real cost after a task runs, so this is an
 * estimate by design.
 */

export interface ModelPricing {
  /** Video models. */
  perSecond?: Record<string, number>;
  /** Image models: price per generated image. */
  perImage?: Record<string, number>;
  /**
   * Rate tables picked by a setting's value, e.g. FLUX 3.1's cheaper
   * `mode: "fast"`: `rates` replaces perImage (images) or perSecond (video),
   * and `videoInput` replaces videoInput. A value not listed (or the setting
   * left unset) uses the defaults.
   */
  bySetting?: {
    setting: string;
    rates: Record<string, Record<string, number>>;
    videoInput?: Record<string, Record<string, number>>;
  };
  /** Output pixels per tier, when the model's tiers differ from TIER_PIXELS (FLUX 3.1's 4K is ~16 MP). */
  tierPixels?: Record<string, number>;
  /**
   * Size choices billed at another tier's rate: the upscaler's scale factors,
   * whose output size depends on the input, at the 4K rate they're capped at.
   */
  tierAliases?: Record<string, string>;
  /** Rate multipliers by frame rate: the highest `factor` whose `above` the fps exceeds applies. */
  fpsFactors?: { above: number; factor: number }[];
  videoInput?: Record<string, number>;
  /** Input kinds billed at the videoInput rate (default: just "video"). */
  videoInputKinds?: string[];
  /** Breakdown line for the videoInput rate, e.g. FLUX 3.1 Video's "Reference rate". */
  videoInputLabel?: string;
  draft?: { perSecond: number; videoInput?: number };
  perInputImage?: { price: number; free: number; kinds: string[] };
  /** Extra per second of input video: one rate, or by tier when it follows the output's tier (HappyWan). */
  inputVideoPerSecond?: number | Record<string, number>;
  /** Most input seconds billed at inputVideoPerSecond (Muse Video 2 bills at most 30). */
  inputVideoMaxSeconds?: number;
  promo?: { factor: number; until: string; label: string };
  approximate?: boolean;
  note?: string;
  source: string;
  checked: string;
}

export interface CostEstimate {
  /** Total in USD, or a [low, high] range when the tier isn't known yet. */
  total?: number | [number, number];
  /** Video output rate per second after discounts, excluding input surcharges. */
  perSecond?: number | [number, number];
  /** Input video is billed separately and its duration is unknown. */
  inputVideoExtra?: boolean;
  /** Pre-discount total, when a promo applies. */
  original?: number | [number, number];
  approximate: boolean;
  /** One line per factor, for the tooltip. */
  breakdown: string[];
  notes: string[];
  promo?: string;
}

/** Output pixels per tier; a size is billed at the first tier that covers it. */
const TIER_PIXELS: Record<string, number> = {
  "0.5K": 512 * 512,
  "1K": 1024 * 1024,
  "360p": 640 * 360,
  "480p": 854 * 480,
  "720p": 1280 * 720,
  "768p": 1344 * 768,
  "1080p": 1920 * 1080,
  "1440p": 2560 * 1440,
  "2K": 2560 * 1440,
  "4K": 3840 * 2160,
};

/** Pixels of a tier, using the model's own table first. */
function tierPixels(model: RunwareModel, tier: string): number | undefined {
  return model.pricing?.tierPixels?.[tier] ?? TIER_PIXELS[tier];
}

function tierForPixels(model: RunwareModel, rates: Record<string, number>, pixels: number) {
  const px = (t: string) => tierPixels(model, t) ?? 0;
  const tiers = Object.keys(rates).sort((a, b) => px(a) - px(b));
  return tiers.find((t) => pixels <= px(t)) ?? tiers[tiers.length - 1];
}

/** The tier the chosen size is billed at, or null when it follows the input (or the model picks it). */
function billedTier(model: RunwareModel, v: ComposerValues, rates: Record<string, number>): string | null {
  if ("*" in rates) return "*";
  if (model.value === QWEN_IMAGE) {
    if (v.size === "auto") return "2K";
    // The schema gives priced examples on either side of the cutoff, but no exact threshold.
    const pixels = v.customWidth * v.customHeight;
    if (pixels <= 1536 * 1152) return "1K";
    if (pixels >= 1536 * 1536) return "2K";
    return null;
  }
  if (v.size.startsWith("res:")) {
    const res = v.size.slice(4);
    if (res in rates) return res;
    const alias = model.pricing?.tierAliases?.[res];
    if (alias && alias in rates) return alias;
    // e.g. FLUX 3.1's resolution "auto": the size isn't known until it runs.
    const pixels = tierPixels(model, res);
    return pixels === undefined ? null : tierForPixels(model, rates, pixels);
  }
  if (v.size.startsWith("preset:")) {
    const [w, h] = v.size.slice(7).split("x").map(Number);
    // Presets are billed at the tier they're labelled with: Seedance's "480p (~4:3)"
    // is 752×560, a few more pixels than 854×480, but still charged as 480p.
    const labelTier = model.resolutions?.find((r) => r.width === w && r.height === h)?.label.split(" ")[0];
    return labelTier && labelTier in rates ? labelTier : tierForPixels(model, rates, w * h);
  }
  if (v.size === "custom") return tierForPixels(model, rates, v.customWidth * v.customHeight);
  // "Auto": the API falls back to the model's default resolution, if it has one.
  const fallback = model.input.resolution?.default;
  return typeof fallback === "string"
    ? fallback in rates
      ? fallback
      : tierForPixels(model, rates, tierPixels(model, fallback) ?? 0)
    : null;
}

// Sub-cent image prices (e.g. $0.00078) keep two significant digits instead of rounding to $0.001.
const money = (n: number) =>
  `$${n > 0 && n < 0.01 ? Number(n.toPrecision(2)) : n < 1 ? n.toFixed(3).replace(/0$/, "") : n.toFixed(2)}`;

export function formatCost(value: number | [number, number]) {
  return Array.isArray(value)
    ? value[0] === value[1]
      ? money(value[0])
      : `${money(value[0])}–${money(value[1])}`
    : money(value);
}

function promoActive(promo: ModelPricing["promo"], now: Date) {
  // Inclusive of the whole `until` day in UTC, as node_scalable charges it.
  return promo !== undefined && now.getTime() <= Date.parse(`${promo.until}T23:59:59.999Z`);
}

export function estimateCost(model: RunwareModel, v: ComposerValues, now = new Date()): CostEstimate | null {
  const pricing = model.pricing;
  if (!pricing) return null;

  const notes = pricing.note ? [pricing.note] : [];
  const breakdown: string[] = [];
  const count = (key: string) => (v.assets[key] ?? []).filter((a) => a.value.trim()).length;

  if (pricing.perImage) return estimateImageCost(model, v, pricing, count, notes, now);
  if (!pricing.perSecond) return null;

  if (count("draftCache") > 0) {
    return { approximate: true, breakdown, notes: ["Finalising a draft has no published price."] };
  }

  // Which rate table applies: draft preview, video input (edit/extend), or normal,
  // each possibly swapped for a setting's own table (bySetting).
  const setting = pickedSetting(model, v, pricing);
  const perSecond = (setting && pricing.bySetting!.rates[setting]) || pricing.perSecond;
  const videoInput = (setting && pricing.bySetting!.videoInput?.[setting]) || pricing.videoInput;
  if (setting) breakdown.push(settingLine(setting, pricing));

  const hasVideoInput = (pricing.videoInputKinds ?? ["video"]).some((k) => count(k) > 0);
  const draft = v.settings.draft === true && pricing.draft;
  let rates: Record<string, number>;
  if (draft) {
    rates = { "*": hasVideoInput ? (pricing.draft!.videoInput ?? pricing.draft!.perSecond) : pricing.draft!.perSecond };
    breakdown.push(hasVideoInput ? "Draft preview, video input" : "Draft preview");
  } else if (hasVideoInput && videoInput) {
    rates = videoInput;
    breakdown.push(pricing.videoInputLabel ?? "Video input rate");
  } else {
    rates = perSecond;
  }

  const tier = billedTier(model, v, rates);
  const fpsFactor = framesFactor(model, v, pricing);
  const tierRates = (tier ? [rates[tier]] : Object.values(rates)).map((r) => r * fpsFactor);
  const rate: [number, number] = [Math.min(...tierRates), Math.max(...tierRates)];
  if (tier && tier !== "*") breakdown.push(`${tier} tier`);
  else if (!tier) notes.push("Size follows the input, so the price depends on its resolution.");
  const chosen = v.size.startsWith("res:") ? v.size.slice(4) : undefined;
  if (chosen && tier && pricing.tierAliases?.[chosen] === tier && chosen.toLowerCase() !== tier.toLowerCase()) {
    notes.push(`${chosen} is charged at the ${tier} rate, since the output size depends on the input.`);
  }
  if (fpsFactor !== 1) breakdown.push(`${v.fps ?? model.input.fps?.default} fps ×${fpsFactor}`);

  // Length in seconds; unknown for "auto", when it follows an audio input, or for an upscale (the input's length).
  const followsAudio = count("audio") > 0 && model.value.startsWith("lightricks:ltx@2.5");
  const duration = v.duration ?? (model.input.duration?.default as number | "auto" | undefined);
  const seconds = typeof duration === "number" && !followsAudio ? duration : null;
  if (seconds === null) {
    notes.push(
      followsAudio
        ? "Length follows the audio."
        : model.input.duration
          ? "Length is chosen by the model."
          : "Billed per second of video: the length is the input video's.",
    );
  }

  // Per-image surcharges.
  let extras = 0;
  if (pricing.perInputImage) {
    const images = pricing.perInputImage.kinds.reduce((n, k) => n + count(k), 0);
    const billed = Math.max(0, images - pricing.perInputImage.free);
    if (billed > 0) {
      extras += billed * pricing.perInputImage.price;
      breakdown.push(`${billed} input image${billed > 1 ? "s" : ""} × ${money(pricing.perInputImage.price)}`);
    }
  }
  const factor = promoActive(pricing.promo, now) ? pricing.promo!.factor : 1;
  const inputVideo = pricing.inputVideoPerSecond;
  const inputVideoExtra = Boolean(inputVideo && (count("referenceVideos") > 0 || hasVideoInput));
  if (inputVideo && inputVideoExtra) {
    const inputRates = (
      typeof inputVideo === "number" ? [inputVideo] : tier && tier in inputVideo ? [inputVideo[tier]] : Object.values(inputVideo)
    ).map((r) => r * factor);
    const most = pricing.inputVideoMaxSeconds;
    notes.push(
      `Plus ${formatCost([Math.min(...inputRates), Math.max(...inputRates)])} per second of input video${most ? ` (at most ${most}s)` : ""}.`,
    );
  }

  const results = v.numberResults || 1;
  const scale = ([lo, hi]: [number, number], f: number): [number, number] => [lo * f, hi * f];
  const collapse = (r: [number, number]) => (r[0] === r[1] ? r[0] : r);

  const outputRate = collapse(scale(rate, factor));
  breakdown.unshift(`${formatCost(outputRate)}/s`);
  if (seconds !== null) breakdown.push(`${seconds}s`);
  if (results > 1) breakdown.push(`${results} videos`);

  const estimate: CostEstimate = {
    perSecond: outputRate,
    inputVideoExtra,
    approximate: pricing.approximate ?? false,
    breakdown,
    notes,
    ...(factor !== 1 && { promo: pricing.promo!.label }),
  };

  if (seconds === null) return estimate;
  const total = (f: number): [number, number] => [
    (rate[0] * seconds * f + extras) * results,
    (rate[1] * seconds * f + extras) * results,
  ];
  estimate.total = collapse(total(factor));
  if (factor !== 1) estimate.original = collapse(total(1));
  return estimate;
}

/** "Fast mode", "Pro enhancement tier": the breakdown line for a bySetting table. */
function settingLine(value: string, pricing: ModelPricing) {
  return `${value[0].toUpperCase()}${value.slice(1)} ${humanize(pricing.bySetting!.setting).toLowerCase()}`;
}

/** The rate multiplier for the frame rate asked for (or the model's default), 1 without `fpsFactors`. */
function framesFactor(model: RunwareModel, v: ComposerValues, pricing: ModelPricing): number {
  const fps = v.fps ?? (model.input.fps?.default as number | undefined);
  if (!pricing.fpsFactors || fps === undefined) return 1;
  return Math.max(1, ...pricing.fpsFactors.filter((f) => fps > f.above).map((f) => f.factor));
}

/**
 * The value of the setting that picks a bySetting table (sent or default), when
 * the model has a table for it; otherwise undefined and the default rates apply.
 */
function pickedSetting(model: RunwareModel, v: ComposerValues, pricing: ModelPricing): string | undefined {
  const by = pricing.bySetting;
  if (!by) return undefined;
  const value = String(v.settings[by.setting] ?? model.input.settings?.properties?.[by.setting]?.default ?? "");
  return value in by.rates ? value : undefined;
}

/**
 * Image models: a price per image by size tier (from the table the settings
 * pick), plus any per-input-image surcharge, less any promo.
 */
function estimateImageCost(
  model: RunwareModel,
  v: ComposerValues,
  pricing: ModelPricing,
  count: (key: string) => number,
  notes: string[],
  now: Date,
): CostEstimate {
  const breakdown: string[] = [];
  const setting = pickedSetting(model, v, pricing);
  const rates = setting ? pricing.bySetting!.rates[setting] : pricing.perImage!;
  if (setting) breakdown.push(settingLine(setting, pricing));

  const tier = billedTier(model, v, rates);
  const factor = promoActive(pricing.promo, now) ? pricing.promo!.factor : 1;
  const tierRates = tier ? [rates[tier]] : Object.values(rates);
  const base: [number, number] = [Math.min(...tierRates), Math.max(...tierRates)];
  const price: [number, number] = [base[0] * factor, base[1] * factor];
  if (tier && tier !== "*") breakdown.push(`${tier} tier`);
  else if (!tier && model.value === QWEN_IMAGE) {
    notes.push("Runware determines the price tier for this custom size. The estimate covers both 1K and 2K.");
  } else if (!tier) {
    notes.push(
      v.size === "res:auto"
        ? "The model picks the size, so the price depends on it."
        : "Size follows the input, so the price depends on its resolution.",
    );
  }

  let extras = 0;
  if (pricing.perInputImage) {
    const images = pricing.perInputImage.kinds.reduce((n, k) => n + count(k), 0);
    const billed = Math.max(0, images - pricing.perInputImage.free);
    if (billed > 0) {
      extras = billed * pricing.perInputImage.price;
      breakdown.push(`${billed} input image${billed > 1 ? "s" : ""} × ${money(pricing.perInputImage.price)}`);
    }
  }

  const results = v.numberResults || 1;
  breakdown.unshift(`${formatCost(price[0] === price[1] ? price[0] : price)}/image`);
  if (results > 1) breakdown.push(`${results} images`);
  const total = ([lo, hi]: [number, number]): number | [number, number] => {
    const low = (lo + extras) * results;
    const high = (hi + extras) * results;
    return low === high ? low : [low, high];
  };
  return {
    total: total(price),
    ...(factor !== 1 && { original: total(base), promo: pricing.promo!.label }),
    approximate: pricing.approximate ?? false,
    breakdown,
    notes,
  };
}
