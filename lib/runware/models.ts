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

/** Whether a model upscales a video rather than generating one. */
export function isUpscaler(model: RunwareModel) {
  return model.capabilities.includes("upscale");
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
  MiniMax: { src: minimaxLogo, tile: "light" },
  OpenAI: { src: openaiLogo, tile: "dark" },
  PixVerse: { src: pixverseLogo, tile: "dark" },
  xAI: { src: xLogo, tile: "dark", invert: true },
};

// Show only the fal HappyWan cards. Keep Runware IDs available for past generations.
const hiddenPickerIds = new Set(["alibaba:happywan@0", "alibaba:happywan@prime"]);

/**
 * `type`'s models grouped by organisation, in first-seen order. Video includes
 * the upscalers unless `upscalers` is false (e.g. models to compare with).
 */
export function modelsByOrganisation(type: MediaType, { upscalers = true }: { upscalers?: boolean } = {}) {
  const groups = new Map<string, RunwareModel[]>();
  const list = type === "image" ? imageModels : upscalers ? [...videoModels, ...upscaleModels] : videoModels;
  for (const model of list) {
    if (hiddenPickerIds.has(model.value)) continue;
    const group = groups.get(model.organisation) ?? [];
    // Another provider's copy goes right after the model it copies.
    const original = model.sameModelAs ? group.findIndex((m) => m.value === model.sameModelAs) : -1;
    groups.set(
      model.organisation,
      original === -1 ? [...group, model] : group.toSpliced(original + 1, 0, model),
    );
  }
  return [...groups.entries()];
}
