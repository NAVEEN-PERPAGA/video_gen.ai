"use client";

import Link from "next/link";
import {
  type ComponentType,
  type ReactNode,
  type RefObject,
  type SVGProps,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { signInWithGoogle } from "@/app/auth/actions";
import {
  type ComposerSetup,
  type GenerateState,
  type Generation,
  generate,
  generateMany,
  getGeneration,
} from "@/app/generate/actions";
import { AgentPanel, providerLabel, useAgentSession } from "@/app/generate/agent-panel";
import {
  applyControl,
  applyOverrides,
  type ComposerControl,
  type ControlOverrides,
  FOLLOW_MAIN,
  durationOptions,
  frameRateOptions,
  isToolbarSetting,
  settingAvailable,
  resultOptions,
  settingOptions,
} from "@/app/generate/composer-controls";
import { type ComposerPreview, previewOf } from "@/app/generate/composer-preview";
import { Dropdown, type DropdownOption } from "@/app/generate/dropdown";
import {
  AlertIcon,
  ArrowUpIcon,
  AspectIcon,
  CameraIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CompareIcon,
  DiceIcon,
  FilmIcon,
  GaugeIcon,
  InfoIcon,
  LayersIcon,
  MediaIcon,
  MicIcon,
  MusicIcon,
  PaperclipIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  SlidersIcon,
  SparklesIcon,
  UploadIcon,
  XIcon,
} from "@/app/generate/icons";
import { ModelPicker, OrgLogo } from "@/app/generate/model-picker";
import { deleteUpload, uploadFile } from "@/app/generate/upload-file";
import {
  defaultModelIds,
  defaultUpscalerId,
  type FieldSchema,
  getModel,
  isUpscaler,
  type MediaType,
  composerModels,
  type RunwareModel,
  videoModels,
} from "@/lib/runware/models";
import {
  type AssetItem,
  type AssetKind,
  assetKinds,
  assetLimit,
  autoAdjust,
  checkValues,
  choiceLabel,
  choices,
  type ComposerValues,
  humanize,
  initialValues,
  isUploading,
  MAX_FILE_BYTES,
  QWEN_IMAGE,
  type MediaKind,
  numberOptions,
  sizeOptions,
  UPLOAD_TYPES,
} from "@/lib/runware/request";
import {
  asExtension,
  canExtend,
  fitOperation,
  isExtending,
  SEEDANCE_EXTEND,
  type VideoOperation,
  videoOperations,
  withOperation,
} from "@/lib/runware/extend";
import { type CostEstimate, estimateCost, formatCost } from "@/lib/runware/pricing";
import {
  convertTags,
  retagAfterRemoval,
  tagFor,
  type TagMedia,
  tagProblems,
  tagQueryAt,
  tagStyle,
  taggableKinds,
} from "@/lib/runware/tags";
import { useDismiss } from "@/lib/use-dismiss";
import styles from "./video-composer.module.css";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const SETTING_ICONS: Record<string, IconType> = {
  audio: MusicIcon,
  cameraMovement: CameraIcon,
  promptExtend: SparklesIcon,
  enhancePrompt: SparklesIcon,
  promptExpansion: SparklesIcon,
  draft: PencilIcon,
  operation: FilmIcon,
};

const pillBase =
  "relative flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold transition duration-150 active:scale-[0.96]";
const pillIdle = "text-slate-200 hover:bg-white/[0.07] hover:text-white";
const pillActive = "bg-indigo-500/20 text-indigo-200 ring-1 ring-inset ring-indigo-400/40 hover:bg-indigo-500/30";
const fieldInput =
  "w-full rounded-xl border border-white/10 bg-[#2e344c] px-2.5 py-1.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-500/25";

function newId() {
  return Math.random().toString(36).slice(2);
}

function readDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function mediaOfFile(file: File): MediaKind {
  const type = file.type.split("/")[0];
  return type === "image" || type === "video" || type === "audio" ? type : "document";
}

/** Check Qwen's per-reference limits before uploading or inlining a local file. */
async function qwenReferenceProblem(file: File): Promise<string | undefined> {
  if (file.size > MAX_FILE_BYTES) return "Qwen accepts up to 10 MB per reference image.";
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { naturalWidth: w, naturalHeight: h } = image;
    if (!w || !h) return "Could not read the reference image dimensions.";
    if (w > 8000 || h > 8000) return "Qwen accepts reference images up to 8,000 pixels on each side.";
    if (w > 10 * h || h > 10 * w) return "Use a reference image with an aspect ratio between 1:10 and 10:1.";
  } catch {
    return "Could not read the reference image. Try a PNG, JPEG or WebP file.";
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Models that take a video input or video references, for pointing people to one. */
const VIDEO_MODELS = videoModels.filter((m) => assetKinds(m).some((k) => k.media === "video"));
/** Where "Switch model" goes when the current model can't use a video. */
const VIDEO_MODEL = VIDEO_MODELS.find((m) => m.value === "bytedance:seedance@2.5") ?? VIDEO_MODELS[0];

/**
 * Reads local files into attachments. With no `target`, each file goes to the
 * first kind of its media type with room — frame images before references,
 * since a dropped picture is most often the opening shot.
 * Images and videos are returned in `uploads` to be sent to workspace storage;
 * their items wait with `progress: 0`. Documents are read inline, and so are
 * images when there's no workspace to upload to (signed out).
 */
async function readFiles(
  files: File[],
  model: RunwareModel,
  assets: ComposerValues["assets"],
  canUpload: boolean,
  target?: AssetKind,
): Promise<{ assets: ComposerValues["assets"]; problems: string[]; uploads: { id: string; file: File }[] }> {
  const kinds = assetKinds(model);
  const next = { ...assets };
  const problems: string[] = [];
  const uploads: { id: string; file: File }[] = [];
  const room = (k: AssetKind) => (next[k.key]?.length ?? 0) < k.max;
  for (const file of files) {
    const media = mediaOfFile(file);
    const candidates = target ? [target] : kinds.filter((k) => k.accept && k.media === media);
    const kind = candidates.find((k) => k.key === "frameImages" && room(k)) ?? candidates.find(room);
    if (target && target.media !== media) {
      // The picker's "All files" lets anything through; don't read a video as an image.
      problems.push(`${file.name} is ${media === "image" || media === "audio" ? "an" : "a"} ${media} file, but ${target.label.toLowerCase()} takes ${target.media}s.`);
      continue;
    }
    if (candidates.length === 0) {
      problems.push(
        media === "audio"
          ? `${file.name}: audio files can't be uploaded yet — attach them by URL.`
          : media === "video"
            ? `${model.name} doesn't take videos. Switch to ${VIDEO_MODELS.map((m) => m.name).join(", ")} to use ${file.name}.`
            : `${file.name}: ${model.name} doesn't take ${media}s.`,
      );
      continue;
    }
    if (!kind) {
      problems.push(`${file.name}: no room left (${candidates.map(assetLimit).join(", ")} max).`);
      continue;
    }
    if (model.value === QWEN_IMAGE && kind.key === "referenceImages") {
      const problem = await qwenReferenceProblem(file);
      if (problem) {
        problems.push(`${file.name}: ${problem}`);
        continue;
      }
    }
    if (kind.media === "video" || (kind.media === "image" && canUpload)) {
      if (!canUpload) {
        problems.push(`${file.name}: sign in and pick a workspace to upload videos.`);
      } else if (!UPLOAD_TYPES[kind.media]!.includes(file.type)) {
        problems.push(
          kind.media === "video"
            ? `${file.name}: unsupported video format. Use MP4, MOV, WebM, MKV, AVI, MPEG, OGG or 3GP.`
            : `${file.name}: unsupported image format. Use PNG, JPEG or WebP.`,
        );
      } else {
        const item: AssetItem = { id: newId(), value: "", name: file.name, preview: URL.createObjectURL(file), progress: 0 };
        next[kind.key] = [...(next[kind.key] ?? []), item];
        uploads.push({ id: item.id, file });
      }
    } else if (file.size > MAX_FILE_BYTES) {
      problems.push(`${file.name} is over ${MAX_FILE_BYTES / 1024 / 1024} MB — attach it by URL instead.`);
    } else {
      const item: AssetItem = { id: newId(), value: await readDataUrl(file), name: file.name };
      next[kind.key] = [...(next[kind.key] ?? []), item];
    }
  }
  return { assets: next, problems, uploads };
}

/** Keep the prompt (with tags in the new model's spelling) and any attachments the new model also accepts. */
function carryOver(model: RunwareModel, prev: ComposerValues, prevModel: RunwareModel): ComposerValues {
  const next = initialValues(model);
  next.prompt = convertTags(prev.prompt, prevModel, model);
  for (const kind of assetKinds(model)) {
    const items = prev.assets[kind.key];
    if (items?.length) {
      next.assets[kind.key] = items.slice(0, kind.max).map((i) => ({
        ...i,
        frame: i.frame && kind.framePositions.includes(i.frame) ? i.frame : undefined,
      }));
    }
  }
  // An extension stays one on the other extender (each has its own extend switch); any other clip is edited.
  if (canExtend(model) && next.assets.video?.length) {
    return withOperation(model, next, isExtending(prevModel, prev) ? "extend" : "edit");
  }
  return autoAdjust(model, next);
}

/** Most models generated alongside the main one when comparing. */
const MAX_COMPARE_MODELS = 3;

function comparisonIds(model: RunwareModel, ids: string[]) {
  if (isUpscaler(model)) return [];
  return ids.filter((id, i) => {
    const m = getModel(id);
    return id !== model.value && m?.type === model.type && !isUpscaler(m) && ids.indexOf(id) === i;
  }).slice(0, MAX_COMPARE_MODELS);
}

/** The exact width and height `v` asks for, if any ("auto" and resolution tiers don't say). */
function exactSize(v: ComposerValues) {
  if (v.size === "custom") return { width: v.customWidth, height: v.customHeight };
  const match = /^preset:(\d+)x(\d+)$/.exec(v.size);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : undefined;
}

/**
 * `target`'s size closest to `v`'s exact size: the preset nearest in shape (then in
 * pixels), or for a model that only takes a custom size, the same width and height
 * (rounded to its step). Undefined when `v` has no exact size or nothing fits.
 */
function matchSize(target: RunwareModel, v: ComposerValues): Partial<ComposerValues> | undefined {
  const size = exactSize(v);
  if (!size) return undefined;
  const ratio = size.width / size.height;
  const presets = target.resolutions ?? [];
  if (presets.length > 0) {
    const off = (r: { width: number; height: number }) =>
      Math.abs(Math.log(r.width / r.height / ratio)) * 10 +
      Math.abs(Math.log((r.width * r.height) / (size.width * size.height)));
    const best = presets.reduce((a, b) => (off(b) < off(a) ? b : a));
    return { size: `preset:${best.width}x${best.height}` };
  }
  const width = target.input.width;
  if (width?.minimum === undefined) return undefined;
  const step = width.multipleOf ?? 1;
  const fit = (n: number) => Math.min(width.maximum ?? n, Math.max(width.minimum!, Math.round(n / step) * step));
  return { size: "custom", customWidth: fit(size.width), customHeight: fit(size.height) };
}

/** The target's duration nearest `v`'s (videos), when both have one: Auto stays Auto where the target allows it. */
function matchDuration(target: RunwareModel, v: ComposerValues): Partial<ComposerValues> | undefined {
  const field = target.input.duration;
  const wanted = v.duration;
  if (!field || wanted === undefined) return undefined;
  const options = numberOptions(field);
  if (wanted === "auto") return options.includes("auto") ? { duration: "auto" } : undefined;
  const lengths = options.filter((o): o is number => typeof o === "number");
  if (lengths.length === 0) return undefined;
  return { duration: lengths.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a)) };
}

/**
 * What a model compared alongside `primary` is sent: the prompt and the attachments
 * it accepts (as {@link carryOver} keeps them), the size nearest in shape, and the
 * number of images, negative prompt and seed. Its own settings stay at their defaults.
 */
function compareValues(target: RunwareModel, v: ComposerValues, primary: RunwareModel): ComposerValues {
  const next = carryOver(target, v, primary);
  const max = target.input.numberResults?.maximum ?? 1;
  return autoAdjust(target, {
    ...next,
    ...matchSize(target, v),
    ...matchDuration(target, v),
    numberResults: Math.min(v.numberResults, max),
    negativePrompt: v.negativePrompt,
    seed: v.seed,
  });
}

/** How many of `v`'s attachments `next` (the values for another model) leaves out. */
function droppedAttachments(v: ComposerValues, next: ComposerValues) {
  const count = (values: ComposerValues) =>
    Object.values(values.assets).reduce((n, items) => n + items.filter((i) => i.value.trim()).length, 0);
  return count(v) - count(next);
}

/** Adds numbers or [low, high] ranges. */
function addCost(a: number | [number, number], b: number | [number, number]): number | [number, number] {
  if (!Array.isArray(a) && !Array.isArray(b)) return a + b;
  const [aLow, aHigh] = Array.isArray(a) ? a : [a, a];
  const [bLow, bHigh] = Array.isArray(b) ? b : [b, b];
  return [aLow + bLow, aHigh + bHigh];
}

/** Only sum a total or a rate when every compared model supplies that figure. */
function combineCosts(runs: { model: RunwareModel; cost: CostEstimate | null }[]): CostEstimate | null {
  let total: CostEstimate["total"] = 0;
  let perSecond: CostEstimate["perSecond"] = 0;
  const notes: string[] = [];
  for (const { model, cost } of runs) {
    if (!cost) return null;
    total = total !== undefined && cost.total !== undefined ? addCost(total, cost.total) : undefined;
    perSecond = perSecond !== undefined && cost.perSecond !== undefined ? addCost(perSecond, cost.perSecond) : undefined;
    const amounts = [
      cost.perSecond !== undefined && `${formatCost(cost.perSecond)}/s`,
      cost.total !== undefined && `${formatCost(cost.total)} ${cost.inputVideoExtra ? "+ input video" : "total"}`,
    ];
    notes.push(`${model.name}: ${cost.approximate ? "~" : ""}${amounts.filter(Boolean).join(" · ")}`);
  }
  if (total === undefined && perSecond === undefined) return null;
  return {
    total,
    perSecond,
    inputVideoExtra: runs.some((r) => r.cost?.inputVideoExtra),
    approximate: runs.some((r) => r.cost?.approximate),
    breakdown: [`${runs.length} models`],
    notes,
  };
}

function modeLabel(model: RunwareModel, v: ComposerValues) {
  if (isUpscaler(model)) return "Upscale video";
  if (isExtending(model, v)) return "Extend video";
  const kinds = assetKinds(model).filter((k) => v.assets[k.key]?.length);
  if (model.type === "image") {
    if (v.settings.task === "upscale") return "Upscale image";
    if (kinds.some((k) => k.key === "maskImage")) return "Inpaint";
    if (kinds.some((k) => k.media === "video")) return "Video to image";
    return kinds.length > 0 ? "Image to image" : "Text to image";
  }
  if (kinds.some((k) => k.key === "draftCache")) return "Finalise draft";
  if (kinds.some((k) => k.key === "video")) return canExtend(model) ? "Edit video" : "Video to video";
  if (kinds.some((k) => k.media === "audio")) return "Audio to video";
  if (kinds.some((k) => k.key === "frameImages")) return "Image to video";
  if (kinds.some((k) => k.media === "video")) return "Video reference";
  if (kinds.some((k) => k.media === "image")) return "Image reference";
  return "Text to video";
}

/** How often a processing generation is re-checked (the API asks Runware at most every 5s). */
export const POLL_INTERVAL_MS = 5000;

/** How a tool page opens the composer: its model, prompt hint and settings (e.g. Seedance's "extend"). */
export interface ComposerPreset {
  /** Text typed on the landing page before opening the studio. */
  prompt?: string;
  modelId?: string;
  compareIds?: string[];
  placeholder?: string;
  settings?: ComposerValues["settings"];
}

/** What the page around the composer can ask of it. */
/**
 * One model's run in a send, as `onBatch` reports it: still starting (neither
 * set), started as `generationId`, or turned away with `error`.
 */
export interface BatchRun {
  modelId: string;
  generationId?: number;
  error?: string;
}

export interface ComposerHandle {
  /** Loads an earlier generation's video as the clip to extend, on an extend-capable model. */
  extend(video: { generationId: number; index: number; url: string; name?: string }): void;
  /** Loads an earlier generation's video into the upscaler, as the video to upscale. */
  upscale(video: { generationId: number; index: number; url: string; name?: string }): void;
  /** Sets one of the toolbar's controls, as picking that option there would (the preview card's menus). */
  setControl(control: ComposerControl, value: string): void;
  /** Switches the main model, as the toolbar's model picker does (the preview card's model menu). */
  selectModel(id: string): void;
  /** Switches between video and image, as the toolbar's mode switch does (the preview card's switch). */
  setMediaType(type: MediaType): void;
  /** Sets the models compared with the main one (the preview card's add, swap and remove). */
  setCompareModels(ids: string[]): void;
  /**
   * Sets a control for one compared model only (its preview card); {@link FOLLOW_MAIN}
   * drops that pick, so the control follows the main model again.
   */
  setCompareControl(id: string, control: ComposerControl, value: string): void;
  /**
   * Attaches files as the attach menu or a drop on the composer would: to the
   * `slot` (an `inputs` key) when given, else wherever each fits (the preview card).
   */
  attachFiles(files: File[], slot?: string): void;
}

function presetValues(model: RunwareModel, preset?: ComposerPreset): ComposerValues {
  const values = initialValues(model);
  return {
    ...values,
    prompt: preset?.prompt ?? values.prompt,
    settings: { ...values.settings, ...preset?.settings },
  };
}

/** Where a signed-out visitor's setup waits while they sign in. */
const HANDOFF_KEY = "composer:handoff";

/**
 * Keeps the model and values (without attachments: local files can't survive the
 * redirect) for the composer that opens after sign-in.
 */
function saveHandoff(model: RunwareModel, values: ComposerValues, compareIds: string[]) {
  try {
    sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ modelId: model.value, compareIds, values: { ...values, assets: {} } }));
  } catch {
    // Storage blocked or full: sign-in still works, the setup is just lost.
  }
}

/** Takes (and clears) a setup saved before sign-in, if its model still exists. */
function takeHandoff() {
  try {
    const raw = sessionStorage.getItem(HANDOFF_KEY);
    if (!raw) return undefined;
    sessionStorage.removeItem(HANDOFF_KEY);
    const saved = JSON.parse(raw) as { modelId?: string; compareIds?: string[]; values?: Partial<ComposerValues> };
    const model = saved.modelId ? getModel(saved.modelId) : undefined;
    if (!model) return undefined;
    const values = { ...initialValues(model), ...saved.values, assets: {} };
    return { model, values: autoAdjust(model, values), compareIds: comparisonIds(model, saved.compareIds ?? []) };
  } catch {
    return undefined;
  }
}

/** How long the setup has to stay unchanged before it's saved, so typing in a field sends one request. */
const SAVE_SETUP_DELAY_MS = 800;

/**
 * The setups saved since the page loaded, by workspace. Going back to a workspace can
 * reuse a cached page, whose `setup` prop predates them. Empty while hydrating.
 */
const savedSetups = new Map<number, ComposerSetup>();

/**
 * A workspace's setup as stored. Never the prompt or attachments, and an attached
 * clip's operation goes with the clip.
 */
function setupOf(
  model: RunwareModel,
  values: ComposerValues,
  agentMode: boolean,
  lastModelIds: Record<MediaType, string>,
): ComposerSetup {
  return {
    modelId: model.value,
    agentMode,
    lastModelIds: { ...lastModelIds },
    values: fitOperation(model, values, { ...values, prompt: "", assets: {} }),
  };
}

/** Turns a stored setup back into composer state, if its model still exists. */
function restoreSetup(setup: ComposerSetup) {
  const model = getModel(setup.modelId);
  if (!model) return undefined;
  /** The model to return to in a mode, unless it's gone. */
  const lastModel = (type: MediaType) => {
    const id = setup.lastModelIds[type];
    return getModel(id)?.type === type ? id : defaultModelIds[type];
  };
  return {
    model,
    agentMode: setup.agentMode,
    lastModelIds: { video: lastModel("video"), image: lastModel("image") },
    // Model files change: autoAdjust re-fits whatever the model no longer accepts.
    values: autoAdjust(model, { ...initialValues(model), ...setup.values, prompt: "", assets: {} }),
  };
}

/**
 * `workspaceId` is where generations are created; null when the user has none yet.
 * `setup` is the composer as the user left it in this workspace: the Agent toggle, the
 * models and their settings. A non-empty `preset` (a link opening the composer a certain
 * way) wins over it, and only replaces it once the user changes something.
 * Signed-out visitors can try every control; generating saves their setup and sends
 * them to sign in, back to `next` (default: this page), where the composer restores it.
 * `onGeneration` hears about each generation this starts, and each status it polls.
 * `variant`: "docked" pins it to the bottom of the studio, right of the workspaces
 * sidebar (--sidebar-w); "inline" sits in the page
 * (the home page). `agent: false` hides the Agent toggle.
 * `onPreview` hears what the composer is set to (model, settings, cost), whenever that changes.
 * `onBatch` hears each send: once as it goes out (every run still starting), then
 * once the API answers, with each run's generation or why it didn't start.
 */
export function VideoComposer({
  workspaceId,
  signedIn,
  onGeneration,
  trackedGenerations,
  preset,
  setup,
  ref,
  dockRef,
  variant = "docked",
  agent: agentAllowed = true,
  next,
  onPreview,
  onBatch,
}: {
  workspaceId: number | null;
  signedIn: boolean;
  onGeneration?: (generation: Generation) => void;
  trackedGenerations?: Generation[];
  preset?: ComposerPreset;
  setup?: ComposerSetup | null;
  ref?: RefObject<ComposerHandle | null>;
  dockRef?: RefObject<HTMLDivElement | null>;
  variant?: "docked" | "inline";
  agent?: boolean;
  next?: string;
  onPreview?: (preview: ComposerPreview) => void;
  onBatch?: (runs: BatchRun[]) => void;
}) {
  /** The workspace's setup to open with. Read once: the composer's state takes over from here. */
  const [restored] = useState(() => {
    if (Object.keys(preset ?? {}).length > 0) return undefined;
    const latest = (workspaceId !== null && savedSetups.get(workspaceId)) || setup;
    return latest ? restoreSetup(latest) : undefined;
  });
  const [modelId, setModelId] = useState(
    () => restored?.model.value ?? (preset?.modelId && getModel(preset.modelId) ? preset.modelId : defaultModelIds.video),
  );
  const model = getModel(modelId)!;
  /** The model last used in each mode, so switching back returns to it. */
  const lastModelIds = useRef<Record<MediaType, string>>(restored?.lastModelIds ?? { ...defaultModelIds });
  const [values, setValues] = useState<ComposerValues>(() => restored?.values ?? presetValues(model, preset));
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [result, setResult] = useState<GenerateState>();
  const [pending, startTransition] = useTransition();
  /** Why the last dropped/picked files were turned away. */
  const [notice, setNotice] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  /** Off: the prompt generates with the chosen model. On: it goes to the agent, which picks models itself. */
  const [agentMode, setAgentMode] = useState(restored?.agentMode ?? false);
  /** Additional models for this prompt. Not part of the saved workspace setup. */
  const [compareIds, setCompareIds] = useState(() => comparisonIds(model, preset?.compareIds ?? []));
  /** Each compared model's own picks (from its preview card), by model id. */
  const [compareOverrides, setCompareOverrides] = useState<Record<string, ControlOverrides>>({});
  /** Sets the compared models; one that's gone (removed, swapped, made the main model) loses its own picks. */
  const updateCompareIds = useCallback((ids: string[]) => {
    setCompareIds(ids);
    setCompareOverrides((all) => Object.fromEntries(Object.entries(all).filter(([id]) => ids.includes(id))));
  }, []);
  const agent = useAgentSession(workspaceId, onGeneration);

  // A setup saved before sign-in wins over the preset. Read after mount: the server can't see it.
  useEffect(() => {
    const saved = takeHandoff();
    if (!saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from sessionStorage after hydration
    setModelId(saved.model.value);
    setValues(saved.values);
    setCompareIds(saved.compareIds);
  }, []);

  /** The setup as last saved. What the composer opened with is the baseline, so just visiting a preset link saves nothing. */
  const lastSavedSetup = useRef<string | null>(null);
  /** A changed setup waiting out the delay. */
  const unsavedSetup = useRef<ComposerSetup | null>(null);

  const saveSetup = useCallback(() => {
    const setup = unsavedSetup.current;
    if (!setup || workspaceId === null) return;
    unsavedSetup.current = null;
    const body = JSON.stringify(setup);
    lastSavedSetup.current = body;
    savedSetups.set(workspaceId, setup);
    // keepalive: this also runs on the way out of the page. A failed save only
    // means the next visit opens with the previous setup, so it isn't reported.
    fetch(`/api/workspaces/${workspaceId}/composer-setup`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  }, [workspaceId]);

  useEffect(() => {
    if (workspaceId === null) return;
    const setup = setupOf(model, values, agentMode, lastModelIds.current);
    const body = JSON.stringify(setup);
    if (lastSavedSetup.current === null) lastSavedSetup.current = body;
    if (lastSavedSetup.current === body) {
      unsavedSetup.current = null;
      return;
    }
    unsavedSetup.current = setup;
    const timer = setTimeout(saveSetup, SAVE_SETUP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [workspaceId, model, values, agentMode, saveSetup]);

  // Don't lose a change made just before switching workspaces or closing the tab.
  useEffect(() => {
    window.addEventListener("pagehide", saveSetup);
    return () => {
      window.removeEventListener("pagehide", saveSetup);
      saveSetup();
    };
  }, [saveSetup]);

  const modelErrors = useMemo(() => checkValues(model, values), [model, values]);
  /** The compared models (of the main model's type) and what each would be sent. */
  const compareRuns = useMemo(
    () =>
      agentMode || isUpscaler(model)
        ? []
        : compareIds.flatMap((id) => {
            const m = getModel(id);
            return m?.type === model.type && m.value !== model.value && !isUpscaler(m)
              ? [{ model: m, values: applyOverrides(m, compareValues(m, values, model), compareOverrides[id]) }]
              : [];
          }),
    [agentMode, model, compareIds, values, compareOverrides],
  );
  // A problem the main model shares (e.g. no prompt yet) is reported once, unprefixed.
  const compareErrors = useMemo(
    () =>
      compareRuns.flatMap((r) =>
        checkValues(r.model, r.values)
          .filter((e) => !modelErrors.includes(e))
          .map((e) => `${r.model.name}: ${e}`),
      ),
    [compareRuns, modelErrors],
  );
  const errors = agentMode ? (values.prompt.trim() ? [] : ["Enter a message."]) : [...modelErrors, ...compareErrors];
  // Not blocking: Runware accepts the prompt, the model just ignores the dangling tag.
  const tagWarnings = useMemo(() => tagProblems(model, values), [model, values]);
  // Also not blocking: a compared model that takes fewer attachments generates without the rest.
  const compareNotices = compareRuns.flatMap((r) => {
    const dropped = droppedAttachments(values, r.values);
    if (dropped <= 0) return [];
    return [`${r.model.name} can't use ${dropped === 1 ? "one attachment" : `${dropped} attachments`} and generates without.`];
  });
  const cost = useMemo(() => {
    const own = estimateCost(model, values);
    if (compareRuns.length === 0) return own;
    return combineCosts([
      { model, cost: own },
      ...compareRuns.map((r) => ({ model: r.model, cost: estimateCost(r.model, r.values) })),
    ]);
  }, [model, values, compareRuns]);
  // Tell the page what's selected, only when that changes (typing the prompt doesn't).
  const preview = previewOf({
    agentMode,
    maxModels: MAX_COMPARE_MODELS + 1,
    runs: [{ model, values }, ...compareRuns].map((r, i) => ({
      ...r,
      mode: modeLabel(r.model, r.values),
      cost: estimateCost(r.model, r.values),
      compared: i > 0,
      overridden: i > 0 ? (Object.keys(compareOverrides[r.model.value] ?? {}) as ComposerControl[]) : [],
    })),
  });
  // Plain strings only, so the JSON is both the change check and the copy handed over.
  const previewKey = JSON.stringify(preview);
  useEffect(() => {
    onPreview?.(JSON.parse(previewKey) as ComposerPreview);
  }, [previewKey, onPreview]);

  const input = model.input;
  const kinds = assetKinds(model);
  const promptMax = input.positivePrompt?.maxLength;
  const noun = model.type === "image" ? "image" : "video";
  const blockedReason =
    signedIn && workspaceId === null
      ? agentMode
        ? "Create a workspace to use the agent."
        : `Create a workspace to generate ${noun}s.`
      : agentMode && (agent.sending || (agent.busy && !agent.canQueue))
        ? "The agent is still working. Stop it to send another message."
        : errors[0];

  // The studio already polls all image jobs, including comparison cards.
  const studioTracksImage = result?.generation?.mediaType === "image" && !!trackedGenerations;
  const trackedImage = studioTracksImage ? trackedGenerations.find((g) => g.id === result?.generation?.id) : undefined;
  const latestResult = trackedImage ? { generation: trackedImage } : result;
  const processing = latestResult?.generation?.status === "processing" ? latestResult.generation : undefined;
  useEffect(() => {
    if (!processing || studioTracksImage) return;
    const timer = setTimeout(async () => {
      const next = await getGeneration(processing.workspaceId, processing.id);
      if (next?.generation) onGeneration?.(next.generation);
      // Ignore a late answer for a generation the user has since replaced or dismissed.
      setResult((current) => (current?.generation?.id === processing.id ? next : current));
    }, POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [processing, onGeneration, studioTracksImage]);

  const update = (patch: Partial<ComposerValues>) => setValues((v) => ({ ...v, ...patch }));
  const setSetting = (key: string, value: boolean | string | number | undefined) =>
    setValues((v) => ({ ...v, settings: { ...v.settings, [key]: value } }));
  // Attachments change which sizes/durations are valid, so re-fit those.
  // Removing one renumbers the prompt's tags so they keep pointing at the same files.
  const setAssets = (assets: ComposerValues["assets"]) => {
    setNotice([]);
    setValues((v) =>
      autoAdjust(model, fitOperation(model, v, { ...v, assets, prompt: retagAfterRemoval(model, v.prompt, v.assets, assets) })),
    );
  };

  // File uploads in flight, by attachment id, so removing one (or leaving) cancels it.
  const uploads = useRef(new Map<string, AbortController>());
  // Uploads already sent with a generation; the task may still need them, so removing one keeps the file.
  const submittedUploads = useRef(new Set<number>());
  // Upload callbacks outlive renders; they re-fit sizes for the model selected by then.
  const modelIdRef = useRef(modelId);
  useEffect(() => {
    modelIdRef.current = modelId;
  }, [modelId]);
  useEffect(() => {
    const inFlight = uploads.current;
    return () => inFlight.forEach((controller) => controller.abort());
  }, []);

  /** Updates one attachment wherever it is (it may have moved kinds on a model switch). */
  const patchAsset = useCallback((id: string, patch: Partial<AssetItem>, refit = false) => {
    setValues((v) => {
      const assets = Object.fromEntries(
        Object.entries(v.assets).map(([key, items]) => [key, items.map((i) => (i.id === id ? { ...i, ...patch } : i))]),
      );
      const next = { ...v, assets };
      return refit ? autoAdjust(getModel(modelIdRef.current)!, next) : next;
    });
  }, []);

  function startUpload(id: string, file: File) {
    if (workspaceId === null) return;
    const controller = new AbortController();
    uploads.current.set(id, controller);
    let uploadId: number | undefined;
    let shown = 0;
    uploadFile(workspaceId, file, {
      signal: controller.signal,
      onCreated: (created) => (uploadId = created),
      onProgress: (share) => {
        // Re-render in 2% steps, not on every progress event.
        const step = Math.floor(share * 50) / 50;
        if (step > shown) patchAsset(id, { progress: (shown = step) });
      },
    })
      .then((upload) => {
        // Removed while the API was confirming it: nothing will use the file.
        if (controller.signal.aborted) return deleteUpload(workspaceId, upload.id);
        // Now a real input: the size and duration may need re-fitting.
        patchAsset(id, { value: upload.url ?? "", uploadId: upload.id, progress: undefined }, true);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          if (uploadId !== undefined) deleteUpload(workspaceId, uploadId);
          // Normally the item is already gone; if it's still shown (e.g. after a
          // hot reload), say so rather than leaving it spinning.
          patchAsset(id, { uploadError: "The upload was cancelled." });
          return;
        }
        console.error("Upload failed:", err);
        patchAsset(id, { uploadError: err instanceof Error ? err.message : "The upload failed." });
      })
      .finally(() => uploads.current.delete(id));
  }

  /** Cancels an attachment's upload, or deletes its stored file if no generation used it. */
  function discardAsset(item: AssetItem) {
    uploads.current.get(item.id)?.abort();
    if (workspaceId !== null && item.uploadId !== undefined && !submittedUploads.current.has(item.uploadId)) {
      deleteUpload(workspaceId, item.uploadId);
    }
    if (item.preview) URL.revokeObjectURL(item.preview);
  }

  /** `extend`: the file is the clip to extend (it goes to `target`, the input video). */
  async function attachFiles(files: File[], target?: AssetKind, extend = false) {
    if (files.length === 0) return;
    if (agentMode) {
      setNotice(["The agent takes text only. Turn Agent off to attach files."]);
      return;
    }
    const before = values.assets;
    const { assets, problems, uploads: pending } = await readFiles(
      files,
      model,
      before,
      signedIn && workspaceId !== null,
      target,
    );
    // Append only what was added: uploads may have updated other items meanwhile.
    setValues((v) => {
      const merged = { ...v.assets };
      for (const [key, items] of Object.entries(assets)) {
        const added = items.slice(before[key]?.length ?? 0);
        if (added.length > 0) merged[key] = [...(merged[key] ?? []), ...added];
      }
      const next = autoAdjust(model, fitOperation(model, v, { ...v, assets: merged }));
      return extend ? withOperation(model, next, "extend") : next;
    });
    setNotice(problems);
    for (const { id, file } of pending) startUpload(id, file);
  }

  /** Makes an attached reference video the clip to extend. */
  function extendAttached(item: AssetItem) {
    setNotice([]);
    setValues((v) => {
      const assets = Object.fromEntries(
        Object.entries(v.assets).map(([key, items]) => [key, items.filter((i) => i.id !== item.id)]),
      );
      assets.video = [item];
      const prompt = retagAfterRemoval(model, v.prompt, v.assets, assets);
      return withOperation(model, autoAdjust(model, fitOperation(model, v, { ...v, assets, prompt })), "extend");
    });
  }

  const promptRef = useRef<HTMLTextAreaElement>(null);
  // Where the caret was when the prompt lost focus, so a tag picked from the tray lands there.
  const promptCaret = useRef<number | null>(null);

  /** Puts a tag in place of `start`–`end` (default: the caret), spaced from its neighbours, and focuses after it. */
  function insertIntoPrompt(tag: string, start?: number, end?: number) {
    const prompt = values.prompt;
    const from = Math.min(start ?? promptCaret.current ?? prompt.length, prompt.length);
    const to = Math.min(end ?? from, prompt.length);
    const before = prompt.slice(0, from);
    const after = prompt.slice(to);
    const text = (before && !/\s$/.test(before) ? " " : "") + tag + (/^\s/.test(after) ? "" : " ");
    const next = before + text + after;
    if (promptMax && next.length > promptMax) return;
    update({ prompt: next });
    const caret = from + text.length;
    promptCaret.current = caret;
    requestAnimationFrame(() => {
      promptRef.current?.focus();
      promptRef.current?.setSelectionRange(caret, caret);
    });
  }

  /** Video or image: back to the last model used for that type. */
  function switchMediaType(type: MediaType) {
    if (type !== model.type) selectModel(lastModelIds.current[type]);
  }

  function selectModel(id: string) {
    const next = getModel(id)!;
    lastModelIds.current[model.type] = model.value;
    setModelId(id);
    setValues((v) => carryOver(next, v, model));
    // The new main model isn't also compared with itself, and an upscaler isn't compared at all.
    updateCompareIds(isUpscaler(next) ? [] : compareIds.filter((i) => i !== id));
    // Errors were about the old model; a generation in progress stays visible.
    setResult((r) => (r?.generation ? r : undefined));
    setNotice([]);
  }

  useImperativeHandle(ref, () => ({
    extend({ generationId, index, url, name }) {
      // Stay on the chosen model when it can extend; Seedance 2.5 otherwise.
      const next = canExtend(model) ? model : getModel(SEEDANCE_EXTEND)!;
      if (next.value !== model.value) lastModelIds.current[model.type] = model.value;
      // The clip replaces whatever was attached.
      for (const items of Object.values(values.assets)) items.forEach(discardAsset);
      const video: AssetItem = { id: newId(), value: url, name, generation: { id: generationId, index } };
      setModelId(next.value);
      setValues(asExtension(next, initialValues(next), video));
      setAgentMode(false);
      setResult((r) => (r?.generation ? r : undefined));
      setNotice([]);
      requestAnimationFrame(() => promptRef.current?.focus());
    },
    upscale({ generationId, index, url, name }) {
      // Stay on the chosen upscaler; the default one otherwise.
      const next = isUpscaler(model) ? model : getModel(defaultUpscalerId)!;
      if (next.value !== model.value) lastModelIds.current[model.type] = model.value;
      // The video replaces whatever was attached; the upscaler's settings start from its defaults.
      for (const items of Object.values(values.assets)) items.forEach(discardAsset);
      const video: AssetItem = { id: newId(), value: url, name, generation: { id: generationId, index } };
      setModelId(next.value);
      setValues(autoAdjust(next, { ...initialValues(next), assets: { video: [video] } }));
      updateCompareIds([]);
      setAgentMode(false);
      setResult((r) => (r?.generation ? r : undefined));
      setNotice([]);
    },
    setControl(control, value) {
      setValues((v) => applyControl(model, v, control, value));
    },
    // The composer's own selectModel (below); re-picking the current model changes nothing.
    selectModel: (id) => {
      if (id !== model.value && getModel(id)) selectModel(id);
    },
    setMediaType: (type) => switchMediaType(type),
    setCompareModels: (ids) => updateCompareIds(comparisonIds(model, ids)),
    setCompareControl: (id, control, value) => {
      if (!compareIds.includes(id)) return;
      setCompareOverrides((all) => {
        const own = { ...all[id] };
        if (value === FOLLOW_MAIN) delete own[control];
        else own[control] = value;
        return { ...all, [id]: own };
      });
    },
    attachFiles: (files, slot) => {
      void attachFiles(files, slot ? assetKinds(model).find((k) => k.key === slot) : undefined);
    },
  }));

  function submit() {
    if (pending || blockedReason) return;
    if (!signedIn) {
      // Come back to this page (or `next`) after signing in, with this setup.
      saveHandoff(model, values, compareIds);
      const form = new FormData();
      form.set("next", next ?? window.location.pathname);
      startTransition(() => signInWithGoogle(form));
      return;
    }
    if (workspaceId === null) return;
    // Clear the prompt as soon as it's sent; put it back if sending fails and nothing new was typed.
    const sent = values.prompt;
    // An upscaler sends no prompt: keep the one typed for other models.
    if (agentMode || model.input.positivePrompt) update({ prompt: "" });
    const restorePrompt = () => setValues((v) => (v.prompt ? v : { ...v, prompt: sent }));
    if (agentMode) {
      startTransition(async () => {
        if (!(await agent.send(sent.trim()))) restorePrompt();
      });
      return;
    }
    for (const items of Object.values(values.assets)) {
      for (const item of items) if (item.uploadId !== undefined) submittedUploads.current.add(item.uploadId);
    }
    const runModels = [model, ...compareRuns.map((r) => r.model)];
    onBatch?.(runModels.map((m) => ({ modelId: m.value })));
    // A dropped connection can reject the Server Action after a paid job started.
    const unconfirmed = (err: unknown): GenerateState => {
      if (model.type !== "image") throw err;
      return { errors: ["Could not confirm the image request. Check your generation history before retrying."] };
    };
    /** Tells `onBatch` how each run went; `states` are by position, or one for a call turned away whole. */
    const reportBatch = (states: GenerateState[]) =>
      onBatch?.(
        runModels.map((m, i) => {
          const state = states.length === runModels.length ? states[i] : states[0];
          return state?.generation
            ? { modelId: m.value, generationId: state.generation.id }
            : { modelId: m.value, error: state?.errors?.[0] ?? "Could not start the generation." };
        }),
      );
    if (compareRuns.length > 0) {
      const runs = [{ model, values }, ...compareRuns];
      startTransition(async () => {
        const states = await generateMany(
          workspaceId,
          runs.map((r) => ({ modelId: r.model.value, values: r.values })),
        ).catch((err) => [unconfirmed(err)]);
        for (const state of states) if (state?.generation) onGeneration?.(state.generation);
        reportBatch(states);
        // Each answer is one run's, by position (unless the whole call was turned away).
        const named = states.length === runs.length;
        const failed = states.flatMap((state, i) =>
          state?.generation ? [] : [{ name: named ? runs[i].model.name : undefined, state }],
        );
        if (failed.length === 0) setResult(states[0]);
        else {
          // The ones that started are in the gallery; the banner lists the rest.
          setResult({
            errors: failed.flatMap(({ name, state }) =>
              (state?.errors ?? ["Could not start the generation."]).map((e) => (name ? `${name}: ${e}` : e)),
            ),
            needsCredits: failed.some(({ state }) => state?.needsCredits),
          });
        }
        if (failed.length === states.length) restorePrompt();
      });
      return;
    }
    startTransition(async () => {
      const state = await generate(workspaceId, model.value, values).catch(unconfirmed);
      setResult(state);
      if (state?.generation) onGeneration?.(state.generation);
      else restorePrompt();
      reportBatch([state]);
    });
  }

  const settingFields = Object.entries(input.settings?.properties ?? {});
  // Seedance's and HappyWan's operation is the Edit / Extend switch under the input video.
  const toolbarSettings = settingFields.filter(([key, f]) => isToolbarSetting(model, key, f) && settingAvailable(model, values, key));
  const numericSettings = settingFields.filter(([, f]) => f.type === "number" || f.type === "integer");
  const hasAdvancedSettings = Boolean(
    input.seed || input.negativePrompt || input.steps || input.CFGScale || input.scheduler ||
    input.outputFormat || input.outputQuality || input.safety || input.lora || numericSettings.length > 0
  );

  const docked = variant === "docked";
  const price = !agentMode && cost && (
    <CostBadge
      cost={cost}
      model={model}
      compared={compareRuns.length > 0}
      invalid={!docked && errors.length > 0}
      docked={docked}
    />
  );
  const hasTags = tagOptions(model, values).length > 0;
  const [shortHint, fullHint] = agentMode
    ? agent.session
      ? ["Ask for changes…", "Ask for changes: brighter, another angle, a different background…"]
      : ["Describe what you need…", "Describe what you need, e.g. 2 moody product shots of a perfume bottle"]
    : !input.positivePrompt
      ? ["Attach a video to upscale", "No prompt needed: attach a video to upscale, or pick one in the gallery"]
      : model.type === "image"
        ? ["Describe your image…", "Describe the image: subject, style, composition, lighting…"]
        : isExtending(model, values)
          ? ["What happens next?", "Describe what happens next, e.g. “the car drives into the tunnel…”"]
          : canExtend(model) && values.assets.video?.length
            ? ["Describe the change…", "Describe the change, e.g. “Make it night time and add falling snow”"]
            : [preset?.placeholder ?? "Describe your video…", preset?.placeholder ?? "Describe the shot: subject, motion, camera, lighting, mood…"];

  function changeAgentMode(on: boolean) {
    setAgentMode(on);
    setNotice([]);
  }

  function closeSettings() {
    setSettingsOpen(false);
    setShowAdvanced(false);
  }

  const agentToggle = agentAllowed && (
    <TogglePill
      icon={SparklesIcon}
      label="Agent"
      title="Let an AI agent plan and generate images from your brief"
      checked={agentMode}
      onChange={changeAgentMode}
    />
  );

  const sendButton = (
    <button
      type="submit"
      disabled={pending || Boolean(blockedReason)}
      aria-label={agentMode ? "Send to agent" : `Generate ${noun}`}
      title={
        blockedReason ??
        (!signedIn ? "Sign in with Google to generate" : agentMode ? "Send (Enter)" : "Generate (Enter)")
      }
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/50 transition duration-150 hover:-translate-y-0.5 hover:bg-indigo-500 hover:shadow-indigo-500/40 active:translate-y-0 active:scale-95 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-white/[0.06] disabled:text-slate-500 disabled:shadow-none"
    >
      {pending || (agentMode && agent.busy && !agent.canQueue) ? (
        <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      ) : (
        <ArrowUpIcon className="size-5" />
      )}
    </button>
  );

  const statusLine = (
    <StatusLine
      errors={errors}
      notice={agentMode ? notice : [...notice, ...tagWarnings, ...compareNotices]}
      mode={
        agentMode
          ? `Agent · ${providerLabel(agent.session?.provider ?? agent.provider)} · images`
          : // The prompt stays one line, so the tagging tip lives here.
            `${modeLabel(model, values)}${compareRuns.length > 0 ? ` · ${compareRuns.length + 1} models` : ""}${hasTags ? " · Type @ to reference an attachment" : ""}`
      }
      docked={docked}
      price={docked && price}
      prompt={agentMode || input.positivePrompt ? values.prompt : ""}
      max={agentMode ? undefined : promptMax}
    />
  );

  return (
    <div ref={dockRef} className={docked ? "pointer-events-none fixed right-0 bottom-0 left-[var(--sidebar-w,0px)] z-10 transition-[left] duration-200" : "w-full"}>
      {docked && <div className="h-4 bg-gradient-to-t from-background to-transparent sm:h-10" aria-hidden="true" />}
      <div className={docked ? `${styles.dock} bg-background px-3 pb-4 sm:px-4` : undefined}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes("Files")) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
          }}
          onDrop={(e) => {
            if (!e.dataTransfer.types.includes("Files")) return;
            e.preventDefault();
            setDragging(false);
            attachFiles([...e.dataTransfer.files]);
          }}
          className={`pointer-events-auto relative mx-auto w-full ${docked ? "max-w-4xl" : "border"} rounded-[28px] bg-[#232842] p-3 text-slate-100 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75)] transition ${dragging ? "border-indigo-400/60 ring-4 ring-indigo-500/20" : "border-white/[0.06]"}`}
        >
          {dragging && <DropOverlay kinds={kinds} />}
          <div className="flex flex-col gap-2.5">
            {/* Completed media stays in the preview cards and generation history. */}
            {!agentMode && latestResult && !processing && (
              <GenerationAlert result={latestResult} onClose={() => setResult(undefined)} />
            )}

            {agentMode && <AgentPanel agent={agent} />}

            {!agentMode && hasAdvancedSettings && showAdvanced && (
              <AdvancedPanel
                model={model}
                values={values}
                update={update}
                numericSettings={numericSettings}
                setSetting={setSetting}
              />
            )}

            {!agentMode && (
              <AssetTray
                model={model}
                kinds={kinds}
                values={values}
                setAssets={setAssets}
                onRemove={discardAsset}
                onInsertTag={(tag) => insertIntoPrompt(tag)}
                operation={
                  canExtend(model)
                    ? {
                        value: isExtending(model, values) ? "extend" : "edit",
                        options: videoOperations(model),
                        onChange: (op) => setValues((v) => withOperation(model, v, op)),
                        onExtendReference: extendAttached,
                      }
                    : undefined
                }
              />
            )}

            <div className={`flex gap-1.5 ${docked ? "items-center" : "items-end"}`}>
              {!agentMode && kinds.length > 0 && (
                <div className={docked ? undefined : "pb-1"}>
                  <AttachMenu
                    key={model.value}
                    docked={docked}
                    model={model}
                    kinds={kinds}
                    values={values}
                    setAssets={setAssets}
                    attachFiles={attachFiles}
                    onSelectModel={selectModel}
                  />
                </div>
              )}
              <PromptInput
                model={model}
                values={values}
                textareaRef={promptRef}
                onChange={(prompt) => update({ prompt })}
                onCaret={(caret) => (promptCaret.current = caret)}
                onInsertTag={insertIntoPrompt}
                onSubmit={submit}
                onPasteFiles={attachFiles}
                plain={agentMode}
                maxLength={agentMode ? undefined : promptMax}
                placeholder={fullHint}
                compactPlaceholder={docked ? shortHint : undefined}
              />
              {docked && sendButton}
            </div>

            <div className={`${styles.actions} flex items-end gap-2`}>
              <div className={`${styles.controls} flex min-w-0 flex-1 flex-wrap items-center gap-1.5`}>
                {!agentMode && (
                  <ModelPicker model={model} onChange={selectModel} placement={docked ? "up" : "down"} />
                )}
                <div className={`${styles.settings} contents`} data-open={settingsOpen}>
                  {!agentMode && (
                    <>
                      <SizeControl model={model} values={values} update={update} />

                      {input.duration && (
                        <SelectPill
                          icon={ClockIcon}
                          label="Duration"
                          value={values.duration === undefined ? "" : String(values.duration)}
                          onChange={(v) => setValues((current) => applyControl(model, current, "duration", v))}
                          options={durationOptions(model)}
                        />
                      )}
                    </>
                  )}
                  {!docked && agentToggle}
                  {!agentMode && (
                    <>
                      <span className={`mx-0.5 h-5 w-px bg-white/10 ${docked ? "hidden sm:block" : ""}`} aria-hidden="true" />

                      {input.fps && (
                        <SelectPill
                          icon={GaugeIcon}
                          label="Frame rate"
                          value={values.fps === undefined ? "" : String(values.fps)}
                          onChange={(v) => setValues((current) => applyControl(model, current, "fps", v))}
                          options={frameRateOptions(model)}
                        />
                      )}

                      {toolbarSettings.map(([key, field]) =>
                        field.type === "boolean" ? (
                          <TogglePill
                            key={key}
                            icon={SETTING_ICONS[key] ?? SparklesIcon}
                            label={humanize(key)}
                            title={field.description}
                            checked={(values.settings[key] ?? field.default ?? false) as boolean}
                            onChange={(checked) => setValues((v) => applyControl(model, v, `setting:${key}`, String(checked)))}
                          />
                        ) : (
                          <SelectPill
                            key={key}
                            icon={SETTING_ICONS[key] ?? SparklesIcon}
                            label={humanize(key)}
                            value={String(values.settings[key] ?? "")}
                            onChange={(v) => setValues((current) => applyControl(model, current, `setting:${key}`, v))}
                            options={settingOptions(
                              field,
                              `${humanize(key)}: ${field.default ? choiceLabel(field, field.default) : "Auto"}`,
                            )}
                          />
                        ),
                      )}

                      {input.speech?.properties?.voices && (
                        <VoicesPill field={input.speech.properties.voices} values={values} update={update} />
                      )}

                      {input.numberResults && (
                        <SelectPill
                          icon={LayersIcon}
                          label={`Number of ${noun}s`}
                          highlight={false}
                          value={String(values.numberResults)}
                          onChange={(v) => setValues((current) => applyControl(model, current, "numberResults", v))}
                          options={resultOptions(model)}
                        />
                      )}

                      {hasAdvancedSettings && (
                        <button
                          type="button"
                          onClick={() => setShowAdvanced((s) => !s)}
                          aria-expanded={showAdvanced}
                          aria-label="Advanced settings"
                          title="Advanced settings"
                          className={`${pillBase} ${docked ? "sm:w-9 sm:px-0" : "w-9 px-0"} justify-center ${showAdvanced ? pillActive : pillIdle}`}
                        >
                          <SlidersIcon className="size-4" />
                          {docked && <span className="sm:hidden">Advanced</span>}
                        </button>
                      )}
                    </>
                  )}
                </div>
                {(!agentMode || docked) && (
                  <div className={docked ? styles.bottomRow : "contents"}>
                    <div className={styles.modeRow}>
                      {docked && (
                        <>
                          <Dropdown
                            label="Generation mode"
                            value={agentMode ? "agent" : model.type}
                            options={[
                              { value: "video", label: "Video" },
                              { value: "image", label: "Image" },
                              ...(agentAllowed ? [{ value: "agent", label: "Agent" }] : []),
                            ]}
                            onChange={(mode) => {
                              closeSettings();
                              changeAgentMode(mode === "agent");
                              if (mode === "video" || mode === "image") switchMediaType(mode);
                            }}
                            className="flex h-10 shrink-0 items-center gap-1 rounded-xl bg-white/[0.06] px-2 text-xs font-semibold sm:hidden"
                            menuClassName="w-36"
                          >
                            {(current) => (
                              <>
                                {agentMode ? <SparklesIcon className="size-4" /> : <MediaIcon media={model.type} className="size-4" />}
                                <span className={agentMode ? "" : "max-[390px]:sr-only"}>{current?.label}</span>
                                <ChevronDownIcon className="size-3 text-slate-400" />
                              </>
                            )}
                          </Dropdown>
                          {!agentMode && (
                            <button
                              type="button"
                              aria-expanded={settingsOpen}
                              aria-label="Generation settings"
                              onClick={() => (settingsOpen ? closeSettings() : setSettingsOpen(true))}
                              className={`${styles.settingsToggle} size-10 shrink-0 items-center justify-center rounded-xl ${settingsOpen ? pillActive : "bg-white/[0.06]"}`}
                            >
                              {settingsOpen ? <XIcon className="size-5" /> : <SlidersIcon className="size-5" />}
                            </button>
                          )}
                        </>
                      )}
                      {!agentMode && (
                        <>
                          <div className={docked ? "hidden sm:contents" : "contents"}>
                            <ModeSwitch type={model.type} onChange={switchMediaType} />
                          </div>
                          {!isUpscaler(model) && (
                            <ComparePicker
                              model={model}
                              values={values}
                              ids={compareIds}
                              onChange={updateCompareIds}
                              placement={docked ? "up" : "down"}
                            />
                          )}
                          {canExtend(model) && !values.assets.video?.length && (
                            <ExtendVideoButton
                              kind={kinds.find((k) => k.key === "video")!}
                              attachFiles={attachFiles}
                            />
                          )}
                        </>
                      )}
                      {docked && agentAllowed && (
                        <div className="hidden sm:contents">{agentToggle}</div>
                      )}
                    </div>
                    {docked && statusLine}
                  </div>
                )}
              </div>

              {!docked && price}
              {!docked && sendButton}
            </div>

            {!docked && statusLine}
          </div>
        </form>
      </div>
    </div>
  );
}

/** Video or image: which kind of model the picker offers. */
function ModeSwitch({ type, onChange }: { type: MediaType; onChange: (type: MediaType) => void }) {
  return (
    <div role="radiogroup" aria-label="Generate" className="flex h-9 shrink-0 items-center rounded-xl bg-white/[0.05] p-0.5">
      {(["video", "image"] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={type === t}
          onClick={() => onChange(t)}
          className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-semibold transition duration-150 active:scale-[0.96] ${
            type === t ? "bg-indigo-500/25 text-indigo-100" : "text-slate-400 hover:text-white"
          }`}
        >
          <MediaIcon media={t} className="size-4" />
          <span className={styles.modeLabel}>{t === "video" ? "Video" : "Image"}</span>
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────── prompt ───────────────────────── */

/** An attachment the prompt can point to, with the tag the current model reads. */
interface TagOption {
  id: string;
  media: TagMedia;
  item: AssetItem;
  tag: string;
  /** "Image 2", whatever the model's spelling. */
  label: string;
}

function tagOptions(model: RunwareModel, values: ComposerValues): TagOption[] {
  const style = tagStyle(model);
  return taggableKinds(model).flatMap((kind) =>
    (values.assets[kind.key] ?? []).map((item, i) => ({
      id: item.id,
      media: kind.media,
      item,
      tag: tagFor(style, kind.media, i + 1),
      label: tagFor("word", kind.media, i + 1),
    })),
  );
}

/**
 * The prompt box. Typing "@" opens a menu of the attached references; picking
 * one writes its tag in the model's spelling (`@Image1` for Seedance, `Image 1`
 * for others). Enter sends, Shift+Enter adds a line.
 */
function PromptInput({
  model,
  values,
  textareaRef,
  onChange,
  onCaret,
  onInsertTag,
  onSubmit,
  onPasteFiles,
  plain = false,
  compactPlaceholder,
  maxLength,
  placeholder,
}: {
  model: RunwareModel;
  values: ComposerValues;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (prompt: string) => void;
  onCaret: (caret: number) => void;
  onInsertTag: (tag: string, start: number, end: number) => void;
  onSubmit: () => void;
  onPasteFiles: (files: File[]) => void;
  /** No "@" references: the text isn't sent to a model that reads them (the agent). */
  plain?: boolean;
  compactPlaceholder?: string;
  maxLength?: number;
  placeholder: string;
}) {
  /** The "@…" being typed, while the menu is open. */
  const [query, setQuery] = useState<{ start: number; end: number; query: string } | null>(null);
  const [active, setActive] = useState(0);
  const taggable = plain ? [] : taggableKinds(model);
  // A model with no prompt (an upscaler): the box stays for Enter and pasted files, and shows
  // nothing; the prompt typed for other models is kept for when one is picked again.
  const noPrompt = !plain && !model.input.positivePrompt;
  const all = tagOptions(model, values);
  const options = query
    ? all.filter((o) => o.label.toLowerCase().replace(" ", "").startsWith(query.query) || o.media.startsWith(query.query))
    : [];
  // With nothing attached yet, "@" alone explains how to get something to tag.
  const open = query !== null && taggable.length > 0 && (options.length > 0 || (all.length === 0 && query.query === ""));

  function track(el: HTMLTextAreaElement) {
    const caret = el.selectionStart;
    onCaret(caret);
    const found = caret === el.selectionEnd ? tagQueryAt(el.value, caret) : null;
    if (found?.start !== query?.start) setActive(0);
    setQuery(found && { ...found, end: caret });
  }

  function pick(option: TagOption) {
    if (!query) return;
    onInsertTag(option.tag, query.start, query.end);
    setQuery(null);
  }

  return (
    <div className="relative flex min-w-0 flex-1 flex-col">
      <textarea
        ref={textareaRef}
        value={noPrompt ? "" : values.prompt}
        readOnly={noPrompt}
        onChange={(e) => {
          onChange(e.target.value);
          track(e.target);
        }}
        onSelect={(e) => track(e.currentTarget)}
        onBlur={() => setQuery(null)}
        onKeyDown={(e) => {
          if (open && options.length > 0) {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const step = e.key === "ArrowDown" ? 1 : -1;
              setActive((a) => (a + step + options.length) % options.length);
              return;
            }
            if ((e.key === "Enter" || e.key === "Tab") && !e.nativeEvent.isComposing) {
              e.preventDefault();
              pick(options[Math.min(active, options.length - 1)]);
              return;
            }
          }
          if (open && e.key === "Escape") {
            e.preventDefault();
            setQuery(null);
            return;
          }
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSubmit();
          }
        }}
        onPaste={(e) => {
          const files = [...e.clipboardData.files];
          if (files.length === 0) return;
          e.preventDefault();
          onPasteFiles(files);
        }}
        rows={1}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label="Prompt"
        aria-autocomplete="list"
        aria-controls={open ? "prompt-tags" : undefined}
        className={`${styles.prompt} max-h-56 min-h-11 resize-none rounded-2xl bg-[#2e344c] px-4 py-2.5 text-[15px] leading-relaxed text-slate-100 ring-1 ring-transparent outline-none transition field-sizing-content placeholder:text-slate-400 hover:bg-[#343a53] focus:ring-indigo-400/50`}
      />
      {compactPlaceholder && (
        <span aria-hidden="true" className={styles.hint}>
          {compactPlaceholder}
        </span>
      )}
      {open && (
        <Popover className="w-72">
          {options.length > 0 ? (
            <>
              <p className="text-xs font-medium text-slate-400">Reference an attachment</p>
              <ul id="prompt-tags" role="listbox" aria-label="Attachments" className="-mx-1.5 -mb-1.5 flex max-h-64 flex-col overflow-y-auto">
                {options.map((option, i) => (
                  <li key={option.id} role="option" aria-selected={i === active}>
                    <button
                      type="button"
                      // Keep focus (and the caret) in the prompt.
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pick(option)}
                      onMouseEnter={() => setActive(i)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5 text-left text-sm transition hover:bg-white/[0.05] ${i === active ? "bg-white/[0.08]" : ""}`}
                    >
                      <TagThumb option={option} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{option.label}</span>
                        <span className="block truncate text-[11px] text-slate-500">
                          {option.item.name ?? option.item.value}
                        </span>
                      </span>
                      <code className="shrink-0 rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[11px] text-indigo-200">
                        {option.tag}
                      </code>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-xs text-slate-400">
              Attach a {taggable.map((k) => k.label.toLowerCase()).join(" or ")} with + to reference it here.
              Frame images are placed by position instead.
            </p>
          )}
        </Popover>
      )}
    </div>
  );
}

function TagThumb({ option }: { option: TagOption }) {
  const src = option.item.preview ?? option.item.value;
  return (
    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-indigo-500/15 text-indigo-300">
      {option.media === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-supplied URL
        <img src={src} alt="" className="size-full object-cover" />
      ) : option.media === "video" ? (
        <video src={src} muted playsInline preload="metadata" className="size-full object-cover" />
      ) : (
        <MediaIcon media={option.media} className="size-4" />
      )}
    </span>
  );
}

/* ───────────────────────── controls ───────────────────────── */

/** A pill showing the current choice with an icon; opens a themed dropdown. */
function SelectPill({
  icon: IconCmp,
  label,
  value,
  onChange,
  options,
  highlight = true,
}: {
  icon: IconType;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  /** Tint the pill when it's changed from its first (default) option. */
  highlight?: boolean;
}) {
  const active = highlight && value !== "" && value !== options[0]?.value;
  return (
    <Dropdown
      label={label}
      value={value}
      onChange={onChange}
      options={options}
      className={`${pillBase} ${active ? pillActive : pillIdle}`}
    >
      {(current) => (
        <>
          <IconCmp className="size-4 text-indigo-300" />
          <span className="max-w-36 truncate">{(current ?? options[0])?.label}</span>
        </>
      )}
    </Dropdown>
  );
}

/** Form-field styled dropdown for the advanced panel. */
function FieldDropdown({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  disabled?: boolean;
}) {
  return (
    <Dropdown
      label={label}
      value={value}
      onChange={onChange}
      options={options}
      disabled={disabled}
      className={`${fieldInput} flex items-center justify-between gap-2 text-left disabled:opacity-40`}
    >
      {(current) => (
        <>
          <span className="truncate">{(current ?? options[0])?.label}</span>
          <ChevronDownIcon className="size-4 shrink-0 text-slate-400" />
        </>
      )}
    </Dropdown>
  );
}

function TogglePill({
  icon: IconCmp,
  label,
  title,
  checked,
  onChange,
}: {
  icon: IconType;
  label: string;
  title?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      title={title}
      onClick={() => onChange(!checked)}
      className={`${pillBase} ${checked ? pillActive : pillIdle}`}
    >
      <IconCmp className="size-4 text-indigo-300" />
      {label}
    </button>
  );
}

function SizeControl({
  model,
  values,
  update,
}: {
  model: RunwareModel;
  values: ComposerValues;
  update: (patch: Partial<ComposerValues>) => void;
}) {
  const options = sizeOptions(model);
  if (options.length === 0) return null;
  const width = model.input.width;
  return (
    <>
      <SelectPill
        icon={AspectIcon}
        label="Size"
        highlight={false}
        value={values.size}
        onChange={(size) => update({ size })}
        options={options}
      />
      {values.size === "custom" && width && (
        <span className="flex h-9 items-center gap-1 rounded-xl bg-[#2e344c] px-2 text-[13px] text-slate-100">
          {(["customWidth", "customHeight"] as const).map((key, i) => (
            <span key={key} className="flex items-center gap-1">
              {i === 1 && <span className="text-slate-500">×</span>}
              <input
                type="number"
                aria-label={i === 0 ? "Width" : "Height"}
                min={width.minimum}
                max={width.maximum}
                step={width.multipleOf ?? 1}
                value={values[key]}
                onChange={(e) => update({ [key]: Number(e.target.value) })}
                className="w-14 bg-transparent text-center tabular-nums outline-none"
              />
            </span>
          ))}
        </span>
      )}
    </>
  );
}

/** Popover anchored above its trigger (the composer sits at the bottom). */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, useCallback(() => setOpen(false), []));
  return { open, setOpen, ref };
}

function Popover({
  children,
  className = "w-72",
  placement = "up",
}: {
  children: ReactNode;
  className?: string;
  /** Above the trigger (the docked composer) or below it. */
  placement?: "up" | "down";
}) {
  return (
    <div
      className={`${styles.popover} absolute ${placement === "up" ? "bottom-full mb-2" : "top-full mt-2"} left-0 z-30 flex max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-2xl border border-white/10 bg-[#232842]/95 p-3 text-slate-100 shadow-2xl backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

function VoicesPill({
  field,
  values,
  update,
}: {
  field: FieldSchema;
  values: ComposerValues;
  update: (patch: Partial<ComposerValues>) => void;
}) {
  const { open, setOpen, ref } = usePopover();
  const voices = (field.items?.enum ?? []) as string[];
  const max = field.maxItems ?? 3;
  const selected = values.voices;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`${pillBase} ${selected.length ? pillActive : pillIdle}`}
      >
        <MicIcon className="size-4 text-indigo-300" />
        {selected.length ? selected.map(humanize).join(", ") : "Voices"}
      </button>
      {open && (
        <Popover className="w-80">
          <div className="text-xs">
            <p className="font-medium">Speech voices · up to {max}</p>
            <p className="mt-0.5 text-slate-400">
              Refer to them in the prompt as {"<AUDIO_0>"}, {"<AUDIO_1>"}… in the order picked.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {voices.map((voice) => {
              const index = selected.indexOf(voice);
              const on = index !== -1;
              return (
                <button
                  key={voice}
                  type="button"
                  disabled={!on && selected.length >= max}
                  onClick={() =>
                    update({ voices: on ? selected.filter((s) => s !== voice) : [...selected, voice] })
                  }
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-white/10 ring-inset transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 ${on ? pillActive : pillIdle}`}
                >
                  {on && <span className="mr-1 tabular-nums opacity-70">{index}</span>}
                  {humanize(voice)}
                </button>
              );
            })}
          </div>
        </Popover>
      )}
    </div>
  );
}

/**
 * Picks up to {@link MAX_COMPARE_MODELS} models of the main one's type that also generate the prompt,
 * next to the main one, each as its own generation. Each row shows what that model
 * would cost with the current setup.
 */
function ComparePicker({
  model,
  values,
  ids,
  onChange,
  placement,
}: {
  model: RunwareModel;
  values: ComposerValues;
  ids: string[];
  onChange: (ids: string[]) => void;
  placement: "up" | "down";
}) {
  const { open, setOpen, ref } = usePopover();
  const selected = ids.filter((id) => id !== model.value);
  const full = selected.length >= MAX_COMPARE_MODELS;
  // Only while open: it estimates every model of the type. The values can't change meanwhile
  // (clicking back into the composer closes the list).
  const costs = useMemo(
    () =>
      open
        ? new Map(
            composerModels(model.type, { upscalers: false }).map((m) => [
              m.value,
              estimateCost(m, m.value === model.value ? values : compareValues(m, values, model)),
            ]),
          )
        : null,
    [open, model, values],
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title="Generate the same prompt with more models at once, to compare them"
        className={`${pillBase} ${selected.length ? pillActive : pillIdle}`}
      >
        <CompareIcon className="size-4 text-indigo-300" />
        <span className={styles.actionLabel}>{selected.length ? `+${selected.length} model${selected.length > 1 ? "s" : ""}` : "Compare"}</span>
      </button>
      {open && (
        <Popover className="w-80" placement={placement}>
          <div className="text-xs">
            <p className="font-medium">Compare models · up to {MAX_COMPARE_MODELS} more</p>
            <p className="mt-0.5 text-slate-400">
              Each model gets the prompt, the attachments it accepts and the nearest size, as its own generation.
              Its other settings stay at their defaults.
            </p>
          </div>
          <div className="scroll-inset -mx-1.5 flex max-h-72 flex-col overflow-y-auto" role="group" aria-label="Models to compare">
            {composerModels(model.type, { upscalers: false }).map((m) => {
              const main = m.value === model.value;
              const on = main || selected.includes(m.value);
              const total = costs?.get(m.value)?.total;
              return (
                <button
                  key={m.value}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  disabled={main || (!on && full)}
                  title={main ? "The main model" : !on && full ? `Up to ${MAX_COMPARE_MODELS} more models` : undefined}
                  onClick={() => onChange(on ? selected.filter((id) => id !== m.value) : [...selected, m.value])}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:hover:bg-transparent [&:disabled:not([aria-checked=true])]:opacity-40"
                >
                  <span
                    className={`flex size-4 shrink-0 items-center justify-center rounded border transition ${
                      on ? "border-indigo-400 bg-indigo-500" : "border-white/25"
                    } ${main ? "opacity-50" : ""}`}
                  >
                    {on && <CheckIcon className="size-3 text-white" />}
                  </span>
                  <OrgLogo organisation={m.organisation} className="size-5 rounded" />
                  <span className="min-w-0 flex-1 truncate text-sm">{m.name}</span>
                  {main ? (
                    <span className="shrink-0 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Main</span>
                  ) : (
                    total !== undefined && (
                      <span className="shrink-0 text-[11px] tabular-nums text-amber-300/80">{formatCost(total)}</span>
                    )
                  )}
                </button>
              );
            })}
          </div>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="cursor-pointer self-start rounded-lg px-2 py-1 text-xs font-medium text-slate-300 transition hover:bg-white/[0.07] hover:text-white"
            >
              Clear
            </button>
          )}
        </Popover>
      )}
    </div>
  );
}

/* ───────────────────────── attachments ───────────────────────── */

function AttachMenu({
  docked,
  model,
  kinds,
  values,
  setAssets,
  attachFiles,
  onSelectModel,
}: {
  docked: boolean;
  model: RunwareModel;
  kinds: AssetKind[];
  values: ComposerValues;
  setAssets: (assets: ComposerValues["assets"]) => void;
  attachFiles: (files: File[], target?: AssetKind) => Promise<void>;
  onSelectModel: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<AssetKind | null>(null);
  const [draft, setDraft] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const remaining = kind ? kind.max - (values.assets[kind.key]?.length ?? 0) : 0;

  const close = useCallback(() => {
    setOpen(false);
    setKind(null);
    setDraft("");
  }, []);
  useDismiss(ref, open, close);

  function attach() {
    if (!kind || !draft.trim()) return;
    const items = values.assets[kind.key] ?? [];
    setAssets({ ...values.assets, [kind.key]: [...items, { id: newId(), value: draft.trim() }] });
    close();
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-label="Add media"
        title={`Add media · ${kinds.map(assetLimit).join(", ")}`}
        className={`${pillBase} ${docked ? styles.upload : "w-10 px-0"} justify-center ${open ? pillActive : pillIdle}`}
      >
        <PaperclipIcon className="size-[22px]" />
      </button>

      {open && (
        <Popover>
          {kind ? (
            <>
              <p className="flex items-center gap-1.5 text-xs font-medium">
                <MediaIcon media={kind.media} className="size-4 text-indigo-300" />
                {kind.label}
                <span className="ml-auto font-normal tabular-nums text-slate-400">{remaining} left</span>
              </p>
              {kind.accept && (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    hidden
                    accept={kind.accept}
                    multiple={remaining > 1}
                    onChange={(e) => {
                      const files = [...(e.target.files ?? [])].slice(0, remaining);
                      e.target.value = "";
                      attachFiles(files, kind).then(close);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed border-white/15 px-3 py-4 text-xs text-slate-300 transition hover:border-indigo-400/50 hover:bg-indigo-500/10 hover:text-white active:scale-[0.98]"
                  >
                    <UploadIcon className="size-5 text-indigo-300" />
                    <span className="font-medium">Upload from device</span>
                    <span className="text-[11px] text-slate-500">
                      {kind.media === "video"
                        ? "MP4, MOV, WebM and more · saved to this workspace"
                        : kind.media === "image"
                          ? "PNG, JPEG or WebP · saved to this workspace"
                          : `Up to ${MAX_FILE_BYTES / 1024 / 1024} MB each`}{" "}
                      · or drop / paste into the prompt
                    </span>
                  </button>
                  <p className="flex items-center gap-2 text-[11px] text-slate-500 before:h-px before:flex-1 before:bg-white/10 after:h-px after:flex-1 after:bg-white/10">
                    or link
                  </p>
                </>
              )}
              <input
                autoFocus={!kind.accept}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    attach();
                  }
                }}
                aria-label={`${kind.label} link`}
                placeholder={
                  kind.media === "text"
                    ? "Draft cache id"
                    : kind.media === "link"
                      ? "https://…"
                      : "https://… or Runware UUID"
                }
                className={fieldInput}
              />
              <div className="flex justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setKind(null)}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={attach}
                  disabled={!draft.trim()}
                  className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-indigo-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-indigo-600"
                >
                  Attach
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-slate-400">{model.name} accepts</p>
              <ul className="-mx-1.5 -mb-1.5 flex flex-col">
                {kinds.map((k) => {
                  const count = values.assets[k.key]?.length ?? 0;
                  const full = count >= k.max;
                  return (
                    <li key={k.key}>
                      <button
                        type="button"
                        disabled={full}
                        onClick={() => setKind(k)}
                        className="group/item flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                      >
                        <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300 transition group-hover/item:bg-indigo-500/25">
                          <MediaIcon media={k.media} className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{k.label}</span>
                          <span className="block text-[11px] text-slate-500">
                            Up to {k.max} · {k.accept ? "upload or link" : "link only"}
                          </span>
                        </span>
                        <span className="text-xs tabular-nums text-slate-400">
                          {count}/{k.max}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {model.type === "video" && !kinds.some((k) => k.media === "video") && VIDEO_MODEL && (
                <div className="mt-1 flex items-center gap-2 border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                  <span className="min-w-0 flex-1">{model.name} can&apos;t use a video.</span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectModel(VIDEO_MODEL.value);
                      close();
                    }}
                    className="shrink-0 cursor-pointer rounded-lg bg-indigo-500/20 px-2 py-1 font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
                  >
                    Use {VIDEO_MODEL.name}
                  </button>
                </div>
              )}
            </>
          )}
        </Popover>
      )}
    </div>
  );
}

/** Shown over the composer while files are dragged onto it. */
function DropOverlay({ kinds }: { kinds: AssetKind[] }) {
  const uploadable = kinds.filter((k) => k.accept);
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 rounded-[28px] bg-[#232842]/90 text-center backdrop-blur-sm">
      <UploadIcon className="size-6 text-indigo-300" />
      <p className="text-sm font-semibold">
        {uploadable.length > 0 ? "Drop to attach" : "This model takes media by link only"}
      </p>
      {uploadable.length > 0 && (
        <p className="px-6 text-xs text-slate-400">{uploadable.map(assetLimit).join(" · ")}</p>
      )}
    </div>
  );
}

function AssetTray({
  model,
  kinds,
  values,
  setAssets,
  onRemove,
  onInsertTag,
  operation,
}: {
  model: RunwareModel;
  kinds: AssetKind[];
  values: ComposerValues;
  setAssets: (assets: ComposerValues["assets"]) => void;
  /** Cleans up after an attachment is taken out (cancels or deletes its upload). */
  onRemove: (item: AssetItem) => void;
  /** Writes a reference's tag into the prompt. */
  onInsertTag: (tag: string) => void;
  /** On models that can extend: whether the input video is edited or extended. */
  operation?: {
    value: VideoOperation;
    /** The operations the model offers: just "extend" on an extend-only model. */
    options: VideoOperation[];
    onChange: (operation: VideoOperation) => void;
    /** Moves a reference video to the input video, to extend it. */
    onExtendReference: (item: AssetItem) => void;
  };
}) {
  /** The video attachment open in the player. */
  const [playing, setPlaying] = useState<AssetItem | null>(null);
  const tags = new Map(tagOptions(model, values).map((o) => [o.id, o]));
  const entries = kinds.flatMap((kind) => (values.assets[kind.key] ?? []).map((item) => ({ kind, item })));
  if (entries.length === 0) return null;

  const change = (kind: AssetKind, id: string, patch: { frame?: string } | null) => {
    const items = values.assets[kind.key] ?? [];
    if (patch === null) {
      const removed = items.find((i) => i.id === id);
      if (removed) onRemove(removed);
    }
    const next = patch === null ? items.filter((i) => i.id !== id) : items.map((i) => (i.id === id ? { ...i, ...patch } : i));
    setAssets({ ...values.assets, [kind.key]: next });
  };

  return (
    <>
      <ul className="flex gap-2 overflow-x-auto px-1 pt-1 pb-0.5">
        {entries.map(({ kind, item }) => (
          <li key={item.id} className="group relative flex w-20 shrink-0 flex-col gap-1">
            <div className="relative size-20 overflow-hidden rounded-xl border border-white/10 bg-white/[0.05]">
              {kind.media === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-supplied URL
                <img src={item.preview ?? item.value} alt="" className="size-full object-cover" />
              ) : kind.media === "video" ? (
                <button
                  type="button"
                  onClick={() => setPlaying(item)}
                  aria-label={`Play ${item.name ?? kind.label.toLowerCase()}`}
                  className="group/play relative block size-full cursor-pointer"
                >
                  <video src={item.preview ?? item.value} muted playsInline preload="metadata" className="size-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover/play:bg-black/40">
                    <span className="flex size-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition group-hover/play:scale-110">
                      <PlayIcon className="size-3.5 translate-x-px" />
                    </span>
                  </span>
                </button>
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-1 p-1.5 text-slate-400">
                  <MediaIcon media={kind.media} className="size-5" />
                  <span className="w-full truncate text-center text-[10px]" title={item.name ?? item.value}>
                    {item.name ?? item.value}
                  </span>
                </div>
              )}
              {/* References can't be extended; only the input video can. */}
              {operation && kind.media === "video" && kind.key !== "video" && item.uploadError === undefined && (
                <button
                  type="button"
                  onClick={() => operation.onExtendReference(item)}
                  title="Extend this video instead of using it as a reference"
                  className="absolute inset-x-1 bottom-1 flex cursor-pointer items-center justify-center gap-1 rounded-md bg-black/70 py-0.5 text-[10px] font-semibold text-white backdrop-blur transition hover:bg-indigo-600"
                >
                  <FilmIcon className="size-3" />
                  Extend
                </button>
              )}
              {isUploading(item) && <UploadProgress progress={item.progress ?? 0} />}
              {item.uploadError !== undefined && (
                <div
                  role="alert"
                  title={item.uploadError}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-red-950/80 p-1.5 text-center text-[10px] font-medium text-red-200"
                >
                  <AlertIcon className="size-4" />
                  Upload failed
                </div>
              )}
              <button
                type="button"
                aria-label={`Remove ${kind.label.toLowerCase()}`}
                onClick={() => change(kind, item.id, null)}
                className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black/60 text-white opacity-90 backdrop-blur transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
              >
                <XIcon className="size-3" />
              </button>
            </div>
            {kind.key === "video" && operation ? (
              <OperationSwitch value={operation.value} options={operation.options} onChange={operation.onChange} />
            ) : kind.framePositions.length > 0 ? (
              <Dropdown
                label="Frame position"
                value={item.frame ?? ""}
                onChange={(frame) => change(kind, item.id, { frame: frame || undefined })}
                options={[
                  { value: "", label: "Auto", description: "Placed automatically" },
                  ...kind.framePositions.map((p) => ({ value: p, label: `${humanize(p)} frame` })),
                ]}
                className="flex w-full cursor-pointer items-center justify-center gap-0.5 rounded-md py-0.5 text-[11px] font-medium text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
              >
                {(current) => (
                  <>
                    <span className="truncate">{current?.value ? current.label.replace(" frame", "") : "Auto"}</span>
                    <ChevronDownIcon className="size-3 shrink-0" />
                  </>
                )}
              </Dropdown>
            ) : tags.has(item.id) ? (
              <button
                type="button"
                onClick={() => onInsertTag(tags.get(item.id)!.tag)}
                title={`${kind.label} · click to add ${tags.get(item.id)!.tag} to the prompt`}
                className="truncate rounded-md py-0.5 text-center text-[11px] font-semibold text-indigo-200 transition hover:bg-indigo-500/20 hover:text-white"
              >
                {tags.get(item.id)!.tag}
              </button>
            ) : (
              <span className="truncate text-center text-[11px] font-medium text-slate-400">
                {kind.label}
              </span>
            )}
          </li>
        ))}
      </ul>
      {playing && <VideoPlayerDialog item={playing} onClose={() => setPlaying(null)} />}
    </>
  );
}

/**
 * Picks a video from the device as the clip to extend. A video dropped or
 * attached the usual way may land in the references instead, which can't be
 * extended, so this goes straight to the input video.
 */
function ExtendVideoButton({
  kind,
  attachFiles,
}: {
  kind: AssetKind;
  attachFiles: (files: File[], target: AssetKind, extend: boolean) => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={fileRef}
        type="file"
        hidden
        accept={kind.accept}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])].slice(0, 1);
          e.target.value = "";
          attachFiles(files, kind, true);
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        title="Upload a video and continue it past its last frame"
        className={`${pillBase} ${pillIdle}`}
      >
        <FilmIcon className="size-4 text-indigo-300" />
        <span className={styles.actionLabel}>Extend video</span>
      </button>
    </>
  );
}

const OPERATIONS: { value: VideoOperation; label: string; title: string }[] = [
  { value: "edit", label: "Edit", title: "Change this video with your prompt" },
  { value: "extend", label: "Extend", title: "Continue this video past its last frame" },
];

/** Edit / Extend under the input video; an extend-only model shows Extend alone, so it's clear what happens. */
function OperationSwitch({
  value,
  options,
  onChange,
}: {
  value: VideoOperation;
  options: VideoOperation[];
  onChange: (operation: VideoOperation) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Input video" className="flex rounded-md bg-white/[0.05] p-0.5">
      {OPERATIONS.filter((o) => options.includes(o.value)).map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`flex-1 cursor-pointer rounded py-0.5 text-[11px] font-semibold transition ${
              selected ? "bg-indigo-500/30 text-indigo-100" : "text-slate-400 hover:text-white"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * An attached video playing over the page. A modal <dialog>, so Escape closes
 * it and focus stays inside; clicking the backdrop closes it too. Plays the
 * local copy when there is one, so it works while the file is still uploading.
 */
function VideoPlayerDialog({ item, onClose }: { item: AssetItem; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      // A click on the dialog itself (not its content) is a click on the backdrop.
      onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
      aria-label={item.name ?? "Attached video"}
      className="m-auto max-h-[90vh] w-[min(56rem,92vw)] overflow-visible bg-transparent p-0 text-slate-100 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-sm font-medium">{item.name ?? "Attached video"}</p>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <XIcon className="size-5" />
          </button>
        </div>
        <video
          src={item.preview ?? item.value}
          controls
          autoPlay
          playsInline
          className="max-h-[80vh] w-full rounded-xl bg-black"
        />
      </div>
    </dialog>
  );
}

/** A ring filling up over a video that's uploading, with the percentage. */
function UploadProgress({ progress }: { progress: number }) {
  const percent = Math.round(progress * 100);
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      role="progressbar"
      aria-label="Uploading file"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      // Clicks pass through to the thumbnail, so a video can be played while it uploads.
      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55"
    >
      <svg viewBox="0 0 36 36" className="size-11 -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r={radius} fill="none" strokeWidth="3" className="stroke-white/20" />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className="stroke-indigo-400 transition-[stroke-dashoffset] duration-200"
        />
      </svg>
      <span className="absolute text-[10px] font-semibold text-white tabular-nums">{percent}%</span>
    </div>
  );
}

/* ───────────────────────── advanced & status ───────────────────────── */

function AdvancedPanel({
  model,
  values,
  update,
  numericSettings,
  setSetting,
}: {
  model: RunwareModel;
  values: ComposerValues;
  update: (patch: Partial<ComposerValues>) => void;
  numericSettings: [string, FieldSchema][];
  setSetting: (key: string, value: number | undefined) => void;
}) {
  const input = model.input;
  const quality = input.outputQuality;
  const numberOrUndefined = (v: string) => (v === "" ? undefined : Number(v));

  return (
    <div className="scroll-inset max-h-[45vh] overflow-y-auto rounded-2xl bg-white/[0.04] p-3">
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 text-xs sm:grid-cols-2">
        {input.seed && (
          <Field label="Seed" hint={`Same seed + settings ≈ same ${model.type}`}>
            <div className="flex gap-1.5">
              <input
                type="number"
                min={input.seed.minimum}
                value={values.seed ?? ""}
                onChange={(e) => update({ seed: numberOrUndefined(e.target.value) })}
                placeholder="Random"
                className={fieldInput}
              />
              <button
                type="button"
                title="Random seed"
                aria-label="Random seed"
                onClick={() => update({ seed: Math.floor(Math.random() * 2 ** 31) })}
                className="flex w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 text-slate-400 transition hover:bg-white/[0.07] hover:text-white active:scale-95"
              >
                <DiceIcon className="size-4" />
              </button>
            </div>
          </Field>
        )}

        {input.negativePrompt && (
          <div className="sm:col-span-2">
            <Field label="Negative prompt" hint="What to keep out of the image">
              <textarea
                rows={2}
                value={values.negativePrompt ?? ""}
                onChange={(e) => update({ negativePrompt: e.target.value })}
                maxLength={input.negativePrompt.maxLength}
                placeholder="blurry, text, watermark…"
                className={`${fieldInput} resize-none`}
              />
            </Field>
          </div>
        )}

        {(
          [
            ["steps", "Steps", input.steps],
            ["cfgScale", "CFG scale", input.CFGScale],
          ] as const
        ).map(
          ([key, label, field]) =>
            field && (
              <Field key={key} label={label} value={String(values[key] ?? field.default ?? "")} hint={field.description}>
                <input
                  type="range"
                  min={field.minimum}
                  max={field.maximum}
                  step={field.type === "integer" ? 1 : 0.1}
                  value={values[key] ?? (field.default as number) ?? field.minimum}
                  onChange={(e) => update({ [key]: Number(e.target.value) })}
                  className="h-8 w-full cursor-pointer accent-indigo-500"
                />
              </Field>
            ),
        )}

        {input.scheduler && (
          <Field label="Scheduler" hint={input.scheduler.description}>
            <FieldDropdown
              label="Scheduler"
              value={values.scheduler ?? ""}
              onChange={(v) => update({ scheduler: v || undefined })}
              options={[
                { value: "", label: "Default" },
                ...choices(input.scheduler).map((c) => ({ value: String(c), label: String(c) })),
              ]}
            />
          </Field>
        )}

        {numericSettings.map(([key, field]) => {
          const value = (values.settings[key] ?? field.default ?? field.minimum ?? 0) as number;
          return (
            <Field key={key} label={humanize(key)} value={String(value)} hint={field.description}>
              <input
                type="range"
                min={field.minimum}
                max={field.maximum}
                step={field.multipleOf ?? (field.type === "integer" ? 1 : 0.01)}
                value={value}
                onChange={(e) => setSetting(key, Number(e.target.value))}
                className="h-8 w-full cursor-pointer accent-indigo-500"
              />
            </Field>
          );
        })}

        {input.outputFormat && (
          <Field label="Output format">
            <FieldDropdown
              label="Output format"
              value={values.outputFormat ?? ""}
              onChange={(v) => update({ outputFormat: v || undefined })}
              options={[
                { value: "", label: `Default (${String(input.outputFormat.default ?? "MP4")})` },
                ...choices(input.outputFormat).map((f) => ({ value: String(f), label: String(f) })),
              ]}
            />
          </Field>
        )}

        {quality && (
          <Field label="Output quality" value={String(values.outputQuality ?? quality.default ?? "")}>
            <input
              type="range"
              min={quality.minimum}
              max={quality.maximum}
              value={values.outputQuality ?? (quality.default as number) ?? quality.maximum}
              onChange={(e) => update({ outputQuality: Number(e.target.value) })}
              className="h-8 w-full cursor-pointer accent-indigo-500"
            />
          </Field>
        )}

        {input.safety && (
          <Field label="Content safety check" hint="Adds processing time">
            <div className="flex items-center gap-2">
              <label className="flex shrink-0 items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={values.checkContent}
                  onChange={(e) => update({ checkContent: e.target.checked })}
                  className="accent-indigo-500"
                />
                On
              </label>
              <div className="min-w-0 flex-1">
                <FieldDropdown
                  label="Safety mode"
                  value={values.safetyMode ?? ""}
                  disabled={!values.checkContent}
                  onChange={(v) => update({ safetyMode: v || undefined })}
                  options={[
                    { value: "", label: "Default mode" },
                    ...(input.safety.properties?.mode?.oneOf ?? []).map((m) => ({
                      value: String(m.const),
                      label: humanize(String(m.const)),
                      description: m.description,
                    })),
                  ]}
                />
              </div>
            </div>
          </Field>
        )}

        {input.lora && <LoraEditor values={values} update={update} field={input.lora} />}
      </div>

      {model.rules.length > 0 && (
        <details className="mt-3 text-xs">
          <summary className="flex cursor-pointer items-center gap-1.5 font-medium text-slate-400 transition hover:text-white">
            <InfoIcon className="size-3.5" />
            {model.name} rules
          </summary>
          <ul className="mt-2 list-inside list-disc space-y-1 text-slate-400">
            {[...new Set(model.rules)].map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function LoraEditor({
  values,
  update,
  field,
}: {
  values: ComposerValues;
  update: (patch: Partial<ComposerValues>) => void;
  field: FieldSchema;
}) {
  const weight = field.items?.properties?.weight;
  const set = (lora: ComposerValues["lora"]) => update({ lora });
  return (
    <Field label="LoRA" hint="Style adapters, by model AIR id">
      <div className="flex flex-col gap-1.5">
        {values.lora.map((l, i) => (
          <div key={i} className="flex gap-1.5">
            <input
              value={l.model}
              onChange={(e) => set(values.lora.map((x, j) => (j === i ? { ...x, model: e.target.value } : x)))}
              placeholder="civitai:12345@1"
              className={fieldInput}
            />
            <input
              type="number"
              aria-label="Weight"
              min={weight?.minimum}
              max={weight?.maximum}
              step={weight?.multipleOf ?? 0.01}
              value={l.weight}
              onChange={(e) => set(values.lora.map((x, j) => (j === i ? { ...x, weight: Number(e.target.value) } : x)))}
              className={`${fieldInput} w-20 shrink-0`}
            />
            <button
              type="button"
              aria-label="Remove LoRA"
              onClick={() => set(values.lora.filter((_, j) => j !== i))}
              className="shrink-0 cursor-pointer rounded-lg px-1 text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
            >
              <XIcon className="size-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => set([...values.lora, { model: "", weight: (weight?.default as number) ?? 1 }])}
          className="flex cursor-pointer items-center gap-1 self-start rounded-lg px-1.5 py-1 font-medium text-indigo-300 transition hover:bg-indigo-500/15 hover:text-indigo-200"
        >
          <PlusIcon className="size-3.5" /> Add LoRA
        </button>
      </div>
    </Field>
  );
}

function Field({
  label,
  value,
  hint,
  children,
}: {
  label: string;
  value?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between gap-2 font-medium">
        <span title={hint}>{label}</span>
        {value !== undefined && <span className="tabular-nums text-slate-400">{value}</span>}
      </span>
      {children}
    </div>
  );
}

/** Show the selected settings' estimate alongside the video rate in the studio. */
function CostBadge({
  cost,
  model,
  compared = false,
  invalid,
  docked,
}: {
  cost: CostEstimate;
  model: RunwareModel;
  /** The estimate adds up several models' (see {@link combineCosts}). */
  compared?: boolean;
  invalid: boolean;
  docked: boolean;
}) {
  const value = cost.total ?? cost.perSecond;
  const approx = cost.approximate || Array.isArray(value) ? "~" : "";
  const label = value === undefined ? "—" : `${approx}${formatCost(value)}${cost.total === undefined ? "/s" : ""}`;
  const rate = docked && cost.total !== undefined && cost.perSecond !== undefined
    ? `${formatCost(cost.perSecond)}/s`
    : null;
  const amount = !docked || cost.total === undefined
    ? label
    : `${label} ${cost.inputVideoExtra ? "+ input video" : "total"}`;

  return (
    <div className={`${styles.cost} group relative shrink-0 transition-opacity ${docked ? "" : "mb-0.5"} ${invalid ? "opacity-45" : ""}`}>
      <button
        type="button"
        aria-describedby="cost-details"
        aria-label={`Estimated cost ${amount}${rate ? `, ${rate}` : ""}`}
        onClick={(event) => event.currentTarget.focus()}
        className="flex h-9 items-center rounded-xl px-1.5 text-sm font-semibold tabular-nums text-amber-300 outline-none transition hover:text-amber-200 focus-visible:ring-2 focus-visible:ring-amber-400/50"
      >
        {rate && <span className={`${styles.rate} mr-1.5 font-medium text-amber-200/80`}>{rate} ·</span>}
        {amount}
      </button>

      <div
        id="cost-details"
        role="tooltip"
        className="pointer-events-none invisible absolute right-0 bottom-full z-30 mb-2 w-64 translate-y-1 rounded-2xl border border-white/10 bg-[#232842]/95 p-3 text-xs text-slate-200 opacity-0 shadow-2xl backdrop-blur-xl transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100"
      >
        <p className="flex items-baseline justify-between gap-2 font-medium">
          <span>{cost.total === undefined ? "Estimated rate" : cost.inputVideoExtra ? "Before input video fees" : "Estimated total"}</span>
          <span className="tabular-nums">{label}</span>
        </p>
        {cost.breakdown.length > 0 && <p className="mt-1 text-slate-400">{cost.breakdown.join(" × ")}</p>}
        {cost.promo && (
          <p className="mt-2 inline-block rounded-full bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-300">
            {cost.promo}
          </p>
        )}
        {cost.notes.length > 0 && (
          <ul className="mt-2 space-y-1 text-slate-400">
            {cost.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        <p className="mt-2 border-t border-white/10 pt-2 text-[11px] text-slate-400">
          {compared
            ? "Based on Runware's published rates for each model. Runware sets the final cost."
            : `Based on Runware's published rates for ${model.name} (checked ${model.pricing?.checked}). Runware sets the final cost.`}
        </p>
      </div>
    </div>
  );
}

function StatusWarning({ messages }: { messages: string[] }) {
  const { open, setOpen, ref } = usePopover();
  return (
    <div ref={ref} className="relative min-w-0 flex-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-6 max-w-full cursor-pointer items-center gap-1 text-amber-400"
      >
        <AlertIcon className="size-3.5 shrink-0" />
        <span className="truncate">{messages[0]}</span>
        {messages.length > 1 && <span className="shrink-0 opacity-80">+{messages.length - 1}</span>}
      </button>
      {open && (
        <Popover>
          <ul className="space-y-2 text-xs wrap-anywhere">
            {messages.map((message, index) => <li key={index}>{message}</li>)}
          </ul>
        </Popover>
      )}
    </div>
  );
}

function StatusLine({
  errors,
  notice,
  mode,
  docked,
  price,
  prompt,
  max,
}: {
  errors: string[];
  notice: string[];
  mode: string;
  docked: boolean;
  price: ReactNode;
  prompt: string;
  max?: number;
}) {
  const length = docked ? prompt.length : prompt.trim().length;
  const nearLimit = max !== undefined && length >= max * 0.9;
  const shown = [...notice, ...errors.filter((e) => docked || length > 0 || e !== "Enter a prompt.")];
  return (
    <div className={`${styles.status} flex items-center gap-2 px-2.5 pb-0.5 text-[11px]`}>
      {shown.length > 0 ? (
        <StatusWarning messages={shown} />
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-slate-400" title={mode}>
          <span className={`size-1.5 shrink-0 rounded-full ${errors.length === 0 ? "bg-emerald-400" : "bg-slate-500"}`} />
          <span className="truncate">{mode}</span>
        </span>
      )}
      {price}
      {docked ? (
        <span className="shrink-0 whitespace-nowrap text-slate-300 tabular-nums" title={max ? `Limit: ${max} characters` : undefined}>
          <span className={nearLimit ? "text-amber-300" : undefined}>
            {length}{max && <span className={nearLimit ? "" : "hidden sm:inline"}>/{max}</span>}
          </span>
        </span>
      ) : (
        <span className="shrink-0 tabular-nums text-slate-500">{length}{max ? ` / ${max}` : ""}</span>
      )}
    </div>
  );
}

function GenerationAlert({ result, onClose }: { result: NonNullable<GenerateState>; onClose: () => void }) {
  const { generation, errors, needsCredits } = result;
  const message = generation?.error || (generation?.status === "failed" ? "Generation failed" : undefined);
  const messages = errors ?? (message ? [message] : []);
  if (!messages.length && !needsCredits) return null;

  return (
    <div role="alert" className="flex items-start gap-2 px-2 py-1 text-xs text-red-300">
      <AlertIcon className="size-4 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        {messages.map((message, index) => <p key={index}>{message}</p>)}
        {needsCredits && <Link href="/pricing" className="inline-block font-medium text-white underline">Buy credits</Link>}
      </div>
      <button type="button" aria-label="Dismiss" onClick={onClose} className="shrink-0 cursor-pointer text-slate-400 hover:text-white">
        <XIcon className="size-4" />
      </button>
    </div>
  );
}
