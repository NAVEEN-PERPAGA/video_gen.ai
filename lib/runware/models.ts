import type { StaticImageData } from "next/image";
import type { ModelPricing } from "./pricing";
import runwareImageModels from "@/data/image/models/runware";
import falModels from "@/data/video/models/fal";
import runwareModels from "@/data/video/models/runware";
import upscaleFalModels from "@/data/video/models/upscale_fal";
import alibabaLogo from "@/assets/icons/alibaba.svg";
import bflLogo from "@/assets/icons/blackForestLabs.png";
import bytedanceLogo from "@/assets/icons/bytedance.svg";
import googleLogo from "@/assets/icons/google.svg";
import heygenLogo from "@/assets/icons/heygen.png";
import klingLogo from "@/assets/icons/kling-ai.webp";
import lightricksLogo from "@/assets/icons/lightricks.png";
import metaLogo from "@/assets/icons/meta.svg";
import minimaxLogo from "@/assets/icons/minimax.svg";
import openaiLogo from "@/assets/icons/openai.svg";
import pixverseLogo from "@/assets/icons/pixverse.jpg";
import xLogo from "@/assets/icons/x.svg";

/** The subset of JSON Schema used by data/{video,image}/models/runware/*.json. */
export interface FieldSchema {
  type?: string | string[];
  const?: unknown;
  enum?: unknown[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  multipleOf?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  format?: string;
  /** A choice's label, when its value alone reads badly (fal's "ugc", "10"). */
  title?: string;
  description?: string;
  oneOf?: FieldSchema[];
  anyOf?: FieldSchema[];
  items?: FieldSchema;
  properties?: Record<string, FieldSchema>;
  required?: string[];
}

/** What a model generates; also picks the API endpoint (POST .../generations/{video,image}). */
export type MediaType = "video" | "image";

/**
 * Who runs the model. Every model file uses Runware's request shape; for a
 * fal model, node_scalable translates the task for the fal endpoint it picks.
 */
export type ModelProvider = "runware" | "fal";

export interface RunwareModel {
  name: string;
  organisation: string;
  provider: ModelProvider;
  value: string;
  href: string;
  type: MediaType;
  capabilities: string[];
  description: string;
  schema: string;
  resolutions?: { label: string; width: number; height: number }[];
  pricing?: ModelPricing;
  /**
   * The model this one is another provider's copy of (HappyWan on fal is
   * Runware's `alibaba:happywan@0`): it sits next to that one in the model
   * list, and the model pages and model counts leave it out.
   */
  sameModelAs?: string;
  required: string[];
  rules: string[];
  conditions: object[];
  input: Record<string, FieldSchema>;
}

/** Video generation models. Upscalers are listed apart: they make no new footage, so the model pages and counts leave them out. */
export const videoModels = [...runwareModels, ...falModels] as unknown as RunwareModel[];
/** Video models counted once each: without another provider's copy of a model listed already (see `sameModelAs`). */
export const distinctVideoModels = videoModels.filter((m) => !m.sameModelAs);
/** Video upscalers: they take one input video, and sit with the video models in the composer's model list. */
export const upscaleModels = upscaleFalModels as unknown as RunwareModel[];
export const imageModels = runwareImageModels as unknown as RunwareModel[];
const allModels = [...videoModels, ...upscaleModels, ...imageModels];

/** The model each mode opens with. */
export const defaultModelIds: Record<MediaType, string> = {
  video: "google:gemini@omni-flash-1.2",
  image: "google:nano-banana@2.1",
};

/** Only dedicated video upscalers skip comparison. Image generators can also offer an upscale task. */
export function isUpscaler(model: RunwareModel) {
  return upscaleModels.some((upscaler) => upscaler.value === model.value);
}

/** The upscaler the gallery's Upscale action opens. */
export const defaultUpscalerId = "bytedance:upscaler@video";

/** A video or image model by its id (a Runware AIR id, or e.g. "sand-ai:magi@2" for fal). */
export function getModel(id: string) {
  return allModels.find((m) => m.value === id);
}

/**
 * Organisation logos from /assets/icons. `tile` is the background the logo is
 * drawn for: Lightricks and BFL ship white marks and X is black, so they sit
 * on a dark tile in both themes.
 */
export const organisationLogos: Record<string, { src: StaticImageData; tile: "light" | "dark"; invert?: boolean }> = {
  Alibaba: { src: alibabaLogo, tile: "light" },
  "Black Forest Labs": { src: bflLogo, tile: "dark" },
  ByteDance: { src: bytedanceLogo, tile: "light" },
  Google: { src: googleLogo, tile: "light" },
  HeyGen: { src: heygenLogo, tile: "light" },
  "Kling AI": { src: klingLogo, tile: "light" },
  Lightricks: { src: lightricksLogo, tile: "dark" },
  Meta: { src: metaLogo, tile: "light" },
  MiniMax: { src: minimaxLogo, tile: "light" },
  OpenAI: { src: openaiLogo, tile: "dark" },
  PixVerse: { src: pixverseLogo, tile: "dark" },
  xAI: { src: xLogo, tile: "dark", invert: true },
};

// Show only the fal HappyWan cards. Keep Runware IDs available for past generations.
const hiddenPickerIds = new Set(["alibaba:happywan@0", "alibaba:happywan@prime"]);

// Date each model entered the app, independent of provider releases and price updates.
// Add new IDs here when registering a model.
const addedOn: Record<string, string> = {
  "alibaba:qwen-image@3.5": "2026-12-31",
  "bytedance:seedance@2.6-flash": "2026-12-23",
  "meta:muse@image-2": "2026-12-21",
  "bytedance:seedance@2.6": "2026-12-21",
  "alibaba:happywan@fal": "2026-12-17",
  "alibaba:happywan@prime-fal": "2026-12-17",
  "meta:muse-video@2": "2026-12-17",
  "sand-ai:magi@2": "2026-12-15",
  "klingai:kling-video@4.5-preview": "2026-12-15",
  "pixverse:pixverse@7": "2026-12-15",
  "bfl:flux@3.1-video": "2026-12-10",
  "heygen:video@1.0": "2026-12-10",
  "google:gemini-nano-banana@3": "2026-12-09",
  "alibaba:happywan@prime": "2026-12-08",
  "alibaba:happywan@0": "2026-12-08",
  "klingai:kling-video@4.0-flash": "2026-12-08",
  "bfl:flux@3.1-image": "2026-12-07",
  "bytedance:seedance@2.0-mini": "2026-12-02",
  "bytedance:seedance@2.5-flash": "2026-11-27",
  "minimax:h3@highspeed": "2026-11-10",
  "minimax:h3@lite": "2026-11-10",
  "openai:gpt-image@2.6-flare": "2026-11-10",
  "openai:gpt-image@2.6-sunburst": "2026-11-10",
  "google:gemini@omni-flash-1.2": "2026-11-10",
  "klingai:kling-video@4.0": "2026-10-27",
  "google:nano-banana@2.1": "2026-10-07",
  "bfl:flux@3-image": "2026-10-05",
  "xai:grok-imagine@video-1.5-lite": "2026-10-05",
  "runware:400@2": "2026-09-30",
  "google:nano-banana@2-lite": "2026-09-30",
  "google:4@3": "2026-09-30",
  "meta:muse@image": "2026-09-30",
  "openai:gpt-image@2.5-flare": "2026-09-30",
  "openai:gpt-image@2.5-sunburst": "2026-09-30",
  "xai:grok-imagine@image-2.0": "2026-09-30",
  "alibaba:happyhorse@1.1": "2026-09-24",
  "alibaba:wan@3.0-prime": "2026-09-24",
  "alibaba:wan@3.0": "2026-09-24",
  "bfl:flux@3-video": "2026-09-24",
  "bytedance:seedance@2.5": "2026-09-24",
  "lightricks:ltx@2.3-fast": "2026-09-24",
  "lightricks:ltx@2.5-fast": "2026-09-24",
  "minimax:h3@fast": "2026-09-24",
  "minimax:h3@max-turbo": "2026-09-24",
  "minimax:h3@max": "2026-09-24",
  "minimax:h3@0": "2026-09-24",
  "xai:grok-imagine@video-1.5": "2026-09-24",
  "bytedance:upscaler@video": "2026-09-24"
};

const pickerModels = allModels
  .filter((model) => !hiddenPickerIds.has(model.value))
  .sort((a, b) => (addedOn[b.value] ?? "").localeCompare(addedOn[a.value] ?? "") || a.name.localeCompare(b.name));

/** Newest first across providers. Comparisons exclude upscalers. */
export function composerModels(type: MediaType, { upscalers = true }: { upscalers?: boolean } = {}) {
  return pickerModels.filter((model) => model.type === type && (upscalers || !isUpscaler(model)));
}
