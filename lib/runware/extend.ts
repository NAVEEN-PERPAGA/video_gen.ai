import type { RunwareModel } from "./models";
import { type AssetItem, autoAdjust, type ComposerValues, initialValues } from "./request";

/**
 * Video extension: continuing a clip past its last frame. Runware has no
 * separate extend task; these models extend through `inputs.video`:
 *  - Seedance 2.6, 2.6 Flash, 2.5, 2.5 Flash, HappyWan (on Runware and on fal) and HappyWan Prime with `settings.operation: "extend"`
 *    (without it, the prompt decides between editing and extending). HappyWan's
 *    third operation, "reference", is implied by its reference inputs, so the
 *    Edit / Extend switch replaces its operation picker too.
 *  - Gemini Omni Flash 1.2 with a `duration` (3–10 s of new footage; it
 *    takes source clips of 1–27 s); without one, the same request edits the
 *    clip instead.
 *  - Muse Video 2 (fal) with `settings.operation`, which picks its
 *    video-to-video or continue-video endpoint. Both take a duration, so an
 *    edit keeps the one chosen instead of going to "auto".
 *  - HappyWan Prime on fal, which has no edit endpoint: its only operation is
 *    "extend", so an attached clip is always extended.
 * The composer always says which one it wants, so an attached clip is
 * either edited or extended, never left to the model to guess.
 */
/** The default extend model, used when the chosen model can't extend. */
export const SEEDANCE_EXTEND = "bytedance:seedance@2.5";
/** Models with an edit/extend `settings.operation`, which behave alike here. */
export const OPERATION_EXTEND_IDS = [
  SEEDANCE_EXTEND,
  "bytedance:seedance@2.6",
  "bytedance:seedance@2.6-flash",
  "bytedance:seedance@2.5-flash",
  "alibaba:happywan@0",
  "alibaba:happywan@fal",
  "alibaba:happywan@prime",
];
/** Models with an edit/extend `settings.operation` whose edits still take a duration. */
export const TIMED_OPERATION_IDS = ["meta:muse-video@2"];
/** Models whose `settings.operation` is only "extend": an input video can't be edited. */
export const EXTEND_ONLY_IDS = ["alibaba:happywan@prime-fal"];
export const GEMINI_EXTEND_IDS = ["google:gemini@omni-flash-1.2"];
export const EXTEND_MODEL_IDS = [...OPERATION_EXTEND_IDS, ...TIMED_OPERATION_IDS, ...EXTEND_ONLY_IDS, ...GEMINI_EXTEND_IDS];

/** Whether `modelId` is a model whose edits keep the clip's length ("auto" duration). */
function isOperationExtend(modelId: string) {
  return OPERATION_EXTEND_IDS.includes(modelId);
}

/** Whether `modelId` is a model with an edit/extend `settings.operation`. */
function hasOperation(modelId: string) {
  return isOperationExtend(modelId) || TIMED_OPERATION_IDS.includes(modelId) || EXTEND_ONLY_IDS.includes(modelId);
}

/** Whether `modelId` is a Gemini model that extends when given a duration. */
export function isGeminiExtend(modelId: string | null | undefined) {
  return modelId != null && GEMINI_EXTEND_IDS.includes(modelId);
}

export type VideoOperation = "edit" | "extend";

export function canExtend(model: RunwareModel) {
  return EXTEND_MODEL_IDS.includes(model.value);
}

/** What an extending model can do with an input video: edit and extend it, or only extend it. */
export function videoOperations(model: RunwareModel): VideoOperation[] {
  return EXTEND_ONLY_IDS.includes(model.value) ? ["extend"] : ["edit", "extend"];
}

function hasVideo(v: ComposerValues) {
  return Boolean(v.assets.video?.length);
}

/** Whether these values extend the input video (rather than edit it). */
export function isExtending(model: RunwareModel, v: ComposerValues) {
  if (!hasVideo(v)) return false;
  if (hasOperation(model.value)) return v.settings.operation === "extend";
  if (isGeminiExtend(model.value)) return v.duration !== undefined;
  return false;
}

/** New seconds a fresh extension asks for: short steps are cheaper and easier to steer. */
const EXTEND_SECONDS = 5;

function extendValues(model: RunwareModel, v: ComposerValues): ComposerValues {
  return {
    ...v,
    // A preset that follows the clip's aspect; exact sizes are rejected with an input video.
    // Muse Video 2 has no resolution choice: "Auto" follows the clip there.
    size: TIMED_OPERATION_IDS.includes(model.value) ? "auto" : v.size.startsWith("res:") ? v.size : "res:720p",
    duration: typeof v.duration === "number" ? v.duration : EXTEND_SECONDS,
    settings: hasOperation(model.value) ? { ...v.settings, operation: "extend" } : v.settings,
  };
}

function editValues(model: RunwareModel, v: ComposerValues): ComposerValues {
  // Seedance and HappyWan edits keep the clip's length; Gemini edits when no duration is sent.
  if (isOperationExtend(model.value)) return { ...v, duration: "auto", settings: { ...v.settings, operation: "edit" } };
  // Muse Video 2 edits make a clip of the length asked for.
  if (hasOperation(model.value)) {
    const duration = typeof v.duration === "number" ? v.duration : initialValues(model).duration;
    return { ...v, duration, settings: { ...v.settings, operation: "edit" } };
  }
  if (isGeminiExtend(model.value)) return { ...v, duration: undefined };
  return v;
}

/**
 * Turns `v` into an extension of `video` on `model`: the clip is the only
 * input (both models reject frame images and references next to an input
 * video), the size follows it, and the model's extend switch is on.
 */
export function asExtension(model: RunwareModel, v: ComposerValues, video: AssetItem): ComposerValues {
  return autoAdjust(model, extendValues(model, { ...v, assets: { video: [video] } }));
}

/** Switches the attached clip between being edited and extended. */
export function withOperation(model: RunwareModel, v: ComposerValues, operation: VideoOperation): ComposerValues {
  if (!canExtend(model) || !hasVideo(v)) return v;
  const extend = operation === "extend" || !videoOperations(model).includes("edit");
  return autoAdjust(model, extend ? extendValues(model, v) : editValues(model, v));
}

/**
 * Keeps the operation in step with the attachments, going from `prev` to
 * `next`: a newly attached clip is edited unless extending was already asked
 * for (e.g. the video extender page's preset), and once the clip is gone,
 * its operation (which needs one) is undone. An extend-only model extends any clip.
 */
export function fitOperation(model: RunwareModel, prev: ComposerValues, next: ComposerValues): ComposerValues {
  if (!canExtend(model) || hasVideo(prev) === hasVideo(next)) return next;
  if (hasVideo(next)) {
    const extend = next.settings.operation === "extend" || !videoOperations(model).includes("edit");
    return extend ? extendValues(model, next) : editValues(model, next);
  }
  const initial = initialValues(model);
  if (hasOperation(model.value)) {
    return {
      ...next,
      settings: { ...next.settings, operation: undefined },
      duration: next.duration === "auto" ? initial.duration : next.duration,
    };
  }
  return { ...next, duration: next.duration ?? initial.duration };
}
