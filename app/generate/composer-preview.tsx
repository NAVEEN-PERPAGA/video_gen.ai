"use client";

import { type DragEvent, useEffect, useRef, useState } from "react";
import {
  type ComposerControl,
  controlOptions,
  controlValue,
  FOLLOW_MAIN,
  isToolbarSetting,
  settingAvailable,
} from "@/app/generate/composer-controls";
import { Dropdown, type DropdownOption } from "@/app/generate/dropdown";
import { AlertIcon, ChevronDownIcon, MediaIcon, PaperclipIcon, PlusIcon, SparklesIcon, XIcon } from "@/app/generate/icons";
import { CAPABILITY_LABELS, OrgLogo } from "@/app/generate/model-picker";
import { isUpscaler, type MediaType, composerModels, type RunwareModel } from "@/lib/runware/models";
import { type CostEstimate, formatCost } from "@/lib/runware/pricing";
import { assetKinds, choiceLabel, type ComposerValues, humanize } from "@/lib/runware/request";

/** One setting as the preview card shows it, e.g. { label: "Duration", value: "5s" }. */
export interface PreviewSetting {
  label: string;
  value: string;
  /**
   * When the card can change it: the composer control, its current option value
   * and its choices (the toolbar's). Read-only settings (attachments, seed, the
   * advanced panel's) leave it out.
   */
  edit?: { control: ComposerControl; current: string; options: DropdownOption[] };
  /** On a compared card: set for this model only, rather than copied from the main model. */
  own?: boolean;
}

/**
 * The output's shape. `ratio` is width / height: exact when the composer asks for
 * a width and height, otherwise a stand-in until `inputImage` (if any) is measured.
 */
export interface PreviewShape {
  ratio: number;
  /** What the size control says, e.g. "1376×768", "720p", "Auto". */
  size: string;
  /** False when the model sizes the output to follow its input image (a resolution tier or "Auto"). */
  exact: boolean;
}

/** An attachment slot the card can add files to, e.g. reference images, 2 of 50 used. */
export interface PreviewAttachSlot {
  /** Key under `inputs`, e.g. "referenceImages". */
  key: string;
  label: string;
  /** File-picker `accept` list. */
  accept: string;
  count: number;
  max: number;
}

/** One model's card: what that model would be sent, as the composer has it. */
export interface PreviewCard {
  /** `upscaler`: it takes no models to compare with. */
  model: { id: string; name: string; organisation: string; type: MediaType; upscaler: boolean };
  /** e.g. "Text to image", "Extend video". */
  mode: string;
  shape: PreviewShape;
  /**
   * When the shape follows the input: the first frame (or, for images, reference)
   * image's URL, to measure. Only blob: and http(s) URLs; a data URI is too big to pass around.
   */
  inputImage?: string;
  settings: PreviewSetting[];
  /** The main model's attachment slots that take files from the device; empty on compared cards. */
  attach: PreviewAttachSlot[];
  /** A compared model's card, whose settings start from the main model's. */
  compared: boolean;
  /** This model's estimated cost, formatted, e.g. "~$0.068" or "$0.10/s". */
  cost?: string;
}

/**
 * What the composer is set to, ready to show: plain strings and numbers only, so
 * the page can compare two previews cheaply and skip re-rendering when nothing it
 * shows changed. Never the prompt.
 */
export interface ComposerPreview {
  agentMode: boolean;
  /** The main model's card first, then one per compared model. Empty in agent mode. */
  cards: PreviewCard[];
  /** Most models at once: the main one plus the compared ones. */
  maxModels: number;
}

/**
 * A generation a card stands in for, from the moment it's sent: starting (the
 * API hasn't answered), generating, done (its outputs show on the card until the
 * user moves on) or failed. `since` is when it was sent, in ms.
 */
export type CardRun =
  | { state: "starting" | "generating"; since: number; warning?: string | null }
  | { state: "done"; media: MediaType; urls: string[] }
  | { state: "failed"; error: string };

/** The composer's estimate, formatted as its cost badge shows it. */
function costLabel(cost: CostEstimate | null) {
  const value = cost?.total ?? cost?.perSecond;
  if (!cost || value === undefined) return undefined;
  const approx = cost.approximate || Array.isArray(value) ? "~" : "";
  return `${approx}${formatCost(value)}${cost.total === undefined ? "/s" : ""}`;
}

/** The output's width and height when `values` sets them (a preset or a custom size). */
function exactSize(values: ComposerValues) {
  if (values.size === "custom") return { width: values.customWidth, height: values.customHeight };
  const match = /^preset:(\d+)x(\d+)$/.exec(values.size);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : undefined;
}

function shapeOf(model: RunwareModel, values: ComposerValues): PreviewShape {
  const size = exactSize(values);
  if (size && size.width > 0 && size.height > 0) {
    return { ratio: size.width / size.height, size: `${size.width}×${size.height}`, exact: true };
  }
  const tier = values.size.startsWith("res:") ? values.size.slice(4) : "Auto";
  // Until the input is measured: the usual shape for the medium.
  return { ratio: model.type === "image" ? 1 : 16 / 9, size: tier, exact: false };
}

/** The image whose shape a "follows input" size takes, if it can be measured here. */
function inputImageOf(model: RunwareModel, values: ComposerValues) {
  const keys = model.type === "image" ? ["referenceImages", "frameImages"] : ["frameImages"];
  for (const key of keys) {
    const item = values.assets[key]?.find((i) => i.value.trim());
    if (!item) continue;
    const url = item.preview ?? item.value;
    return /^(blob:|https?:)/.test(url) ? url : undefined;
  }
  return undefined;
}

/** Common aspect ratios, named as people say them. */
const NAMED_RATIOS: [number, number][] = [
  [1, 1], [4, 3], [3, 4], [3, 2], [2, 3], [16, 9], [9, 16], [21, 9], [9, 21], [4, 5], [5, 4], [2, 1], [1, 2],
];

/** e.g. "16:9" (within 3% of a common ratio), otherwise "1.85:1". */
export function ratioLabel(ratio: number) {
  const named = NAMED_RATIOS.find(([w, h]) => Math.abs(Math.log(ratio / (w / h))) < 0.03);
  return named ? `${named[0]}:${named[1]}` : `${ratio.toFixed(2)}:1`;
}

/** One run the composer would start: a model, what it's sent, its mode and estimated cost. */
export interface PreviewRun {
  model: RunwareModel;
  values: ComposerValues;
  mode: string;
  cost: CostEstimate | null;
  /** A model compared with the main one. */
  compared: boolean;
  /** A compared model's controls set on its own card (the rest follow the main model). */
  overridden: ComposerControl[];
}

/**
 * One model's card: the mode, the output's shape, and every setting that applies
 * to the model, with "Auto" or "Default" where the user left the model to decide.
 * Every card's toolbar settings can be changed; a compared model's start from the
 * main one's, and one changed on its card offers to follow the main model again.
 * Only the main card attaches files (attachments are shared).
 */
function cardOf({ model, values, mode, cost, compared, overridden }: PreviewRun): PreviewCard {
  const shape = shapeOf(model, values);
  const input = model.input;
  const settings: PreviewSetting[] = [];
  const add = (label: string, value: string, control?: ComposerControl) => {
    const options = control ? controlOptions(model, control) : [];
    const own = control !== undefined && overridden.includes(control);
    settings.push({
      label,
      value,
      ...(own && { own }),
      ...(control &&
        options.length > 0 && {
          edit: {
            control,
            current: controlValue(model, values, control),
            options: own ? [{ value: FOLLOW_MAIN, label: "Same as main model" }, ...options] : options,
          },
        }),
    });
  };

  add("Size", shape.size, "size");
  if (input.duration) {
    add(
      "Duration",
      values.duration === undefined ? "Default" : values.duration === "auto" ? "Auto" : `${values.duration}s`,
      "duration",
    );
  }
  if (input.fps) add("Frame rate", values.fps === undefined ? "Auto" : `${values.fps} fps`, "fps");
  if (input.numberResults) add(model.type === "image" ? "Images" : "Videos", String(values.numberResults), "numberResults");

  for (const [key, field] of Object.entries(input.settings?.properties ?? {})) {
    if (!settingAvailable(model, values, key)) continue;
    const value = values.settings[key] ?? field.default;
    const control = isToolbarSetting(model, key, field) ? (`setting:${key}` as const) : undefined;
    // A list setting left to the model still shows, so it can be picked here.
    if (value === undefined && !control) continue;
    const shown = value === undefined ? "Auto" : typeof value === "boolean" ? (value ? "On" : "Off") : choiceLabel(field, value);
    add(humanize(key), shown, control);
  }
  if (values.voices.length > 0) add("Voices", values.voices.map(humanize).join(", "));

  for (const kind of assetKinds(model)) {
    const count = (values.assets[kind.key] ?? []).filter((i) => i.value.trim()).length;
    if (count > 0) add(kind.label, String(count));
  }

  if (input.seed) add("Seed", values.seed === undefined ? "Random" : String(values.seed));
  if (values.negativePrompt?.trim()) add("Negative prompt", values.negativePrompt.trim());
  if (values.steps !== undefined) add("Steps", String(values.steps));
  if (values.cfgScale !== undefined) add("CFG scale", String(values.cfgScale));
  if (values.scheduler) add("Scheduler", values.scheduler);
  const loras = values.lora.filter((l) => l.model.trim()).length;
  if (loras > 0) add("LoRA", String(loras));
  if (values.outputFormat) add("Format", values.outputFormat.toUpperCase());
  if (values.outputQuality !== undefined) add("Quality", String(values.outputQuality));
  if (values.checkContent) add("Content check", values.safetyMode ? humanize(values.safetyMode) : "On");

  return {
    model: { id: model.value, name: model.name, organisation: model.organisation, type: model.type, upscaler: isUpscaler(model) },
    mode,
    shape,
    inputImage: shape.exact ? undefined : inputImageOf(model, values),
    settings,
    // Link-only slots (e.g. audio) are added from the composer, which has the link field.
    attach: !compared
      ? assetKinds(model).flatMap((k) =>
          k.accept ? [{ key: k.key, label: k.label, accept: k.accept, count: values.assets[k.key]?.length ?? 0, max: k.max }] : [],
        )
      : [],
    cost: costLabel(cost),
    compared,
  };
}

/** Describes the composer's selection: a card for the main model (`runs[0]`), then one per compared model. */
export function previewOf({
  runs,
  agentMode,
  maxModels,
}: {
  runs: PreviewRun[];
  agentMode: boolean;
  maxModels: number;
}): ComposerPreview {
  return { agentMode, maxModels, cards: agentMode ? [] : runs.map(cardOf) };
}

/**
 * Every model of a type, newest first, with its capabilities underneath (as the model picker lists them).
 * Models to compare with leave the upscalers out (`upscalers: false`).
 */
function modelOptions(type: MediaType, disabled: string[] = [], upscalers = true): DropdownOption[] {
  return composerModels(type, { upscalers }).map((m) => ({
    value: m.value,
    label: m.name,
    description: m.capabilities.map((c) => CAPABILITY_LABELS[c] ?? c).join(" · "),
    disabled: disabled.includes(m.value),
  }));
}

/** `url`'s width / height once it loads; undefined until then, or without a URL. */
function useImageRatio(url: string | undefined) {
  const [measured, setMeasured] = useState<{ url: string; ratio: number }>();
  useEffect(() => {
    if (!url) return;
    let live = true;
    const img = new Image();
    img.onload = () => {
      if (live && img.naturalWidth && img.naturalHeight) setMeasured({ url, ratio: img.naturalWidth / img.naturalHeight });
    };
    img.src = url;
    return () => {
      live = false;
    };
  }, [url]);
  return measured && measured.url === url ? measured.ratio : undefined;
}

/**
 * The next generation, before it's made: a card per model the composer will run,
 * each in the exact shape of its output, holding the model, its settings and its
 * estimated cost, then an "Add model" tile while there's room to compare more.
 * Follows the composer as it changes.
 *
 * The main model's card is the composer from the page: its settings open the
 * toolbar's choices (`onChange`), its name the models of its type (`onModelChange`),
 * a Video / Image switch sits above it (`onMediaTypeChange`), and its paperclip and
 * drops attach files (`onAttach`; `slot` unset: the composer picks where each goes).
 * A compared model's card can be swapped for another model or removed, and the tile
 * adds one (`onCompareChange`, with the compared models' ids); its settings change
 * that model only (`onCompareSettingChange`).
 *
 * While a model's generation runs, its card becomes a loader for it, then shows
 * what it made (`runs`, by model id): clicking that opens it (`onOpenRun`), and
 * its close button puts the card back (`onDismissRun`).
 */
export function ComposerPreviewCards({
  preview,
  runs = {},
  onChange,
  onModelChange,
  onMediaTypeChange,
  onAttach,
  onCompareChange,
  onCompareSettingChange,
  onOpenRun,
  onDismissRun,
}: {
  preview: ComposerPreview;
  runs?: Record<string, CardRun>;
  onChange?: (control: ComposerControl, value: string) => void;
  onModelChange?: (id: string) => void;
  onMediaTypeChange?: (type: MediaType) => void;
  onAttach?: (files: File[], slot?: string) => void;
  onCompareChange?: (ids: string[]) => void;
  onCompareSettingChange?: (id: string, control: ComposerControl, value: string) => void;
  onOpenRun?: (modelId: string) => void;
  onDismissRun?: (modelId: string) => void;
}) {
  const runFor = (card: PreviewCard) => {
    const run = runs[card.model.id];
    return (
      run && {
        run,
        onOpen: onOpenRun && (() => onOpenRun(card.model.id)),
        onDismiss: onDismissRun && (() => onDismissRun(card.model.id)),
      }
    );
  };
  const [main, ...compared] = preview.cards;
  const comparedIds = compared.map((c) => c.model.id);
  const selectedIds = preview.cards.map((c) => c.model.id);
  const canAdd = Boolean(main && onCompareChange) && !main?.model.upscaler && preview.cards.length < preview.maxModels;

  return (
    <section
      aria-label="Selected models and settings"
      // Center the models above the composer before, during and after generation.
      className={`flex flex-wrap items-center justify-center gap-3
        ${main ? "grow content-center" : ""}
        ${canAdd ? "max-sm:[--add-row:3.75rem]" : ""}`}
    >
      {!main ? (
        <AgentCard />
      ) : (
        <>
          <ModelCard
            card={main}
            onChange={onChange}
            onAttach={onAttach}
            modelMenu={onModelChange && { options: modelOptions(main.model.type), onChange: onModelChange }}
            onMediaTypeChange={onMediaTypeChange}
            run={runFor(main)}
          />
          {compared.map((card, i) => (
            <ModelCard
              key={card.model.id}
              card={card}
              run={runFor(card)}
              onChange={onCompareSettingChange && ((control, value) => onCompareSettingChange(card.model.id, control, value))}
              modelMenu={
                onCompareChange && {
                  // Any model not already on a card; picking one swaps this card's model.
                  options: modelOptions(card.model.type, selectedIds.filter((id) => id !== card.model.id), false),
                  onChange: (id) => onCompareChange(comparedIds.map((c, j) => (j === i ? id : c))),
                }
              }
              onRemove={onCompareChange && (() => onCompareChange(comparedIds.filter((_, j) => j !== i)))}
            />
          ))}
          {canAdd && (
            <AddModelTile
              options={modelOptions(main.model.type, selectedIds, false)}
              more={preview.maxModels - preview.cards.length}
              onAdd={(id) => onCompareChange!([...comparedIds, id])}
            />
          )}
        </>
      )}
    </section>
  );
}

/** Shared appearance for the agent and model cards. */
const cardBase =
  "relative flex flex-col overflow-hidden rounded-xl border border-dashed bg-gradient-to-br from-zinc-900 via-[#1d2238] to-indigo-950 text-zinc-100 shadow-sm transition-[width] duration-300";

/** Agent mode: one square card saying the agent chooses. */
function AgentCard() {
  return (
    <div className={`${cardBase} aspect-square w-64 max-w-full border-indigo-400/40 sm:w-80`}>
      <div className="p-2.5">
        <span className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-semibold backdrop-blur">Agent</span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-3 pb-6 text-center">
        <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
          <SparklesIcon className="size-5" />
        </span>
        <p className="text-sm font-semibold">Agent</p>
        <p className="line-clamp-3 text-[11px] text-zinc-400">The agent picks the models and settings for each request.</p>
      </div>
    </div>
  );
}

/** One model's card; see {@link ComposerPreviewCards} for what each handler adds. */
function ModelCard({
  card,
  onChange,
  onAttach,
  modelMenu,
  onMediaTypeChange,
  onRemove,
  run,
}: {
  card: PreviewCard;
  onChange?: (control: ComposerControl, value: string) => void;
  onAttach?: (files: File[], slot?: string) => void;
  /** The models the name offers, and what picking one does. */
  modelMenu?: { options: DropdownOption[]; onChange: (id: string) => void };
  onMediaTypeChange?: (type: MediaType) => void;
  onRemove?: () => void;
  /** This model's generation, which the card shows in place of its settings. */
  run?: { run: CardRun; onOpen?: () => void; onDismiss?: () => void };
}) {
  const [dragging, setDragging] = useState(false);
  /** The shown result's own width / height, once it loads, by its URL. */
  const [result, setResult] = useState<{ url: string; ratio: number }>();
  const dropHandlers =
    onAttach && card.attach.length > 0 && !run
      ? {
          onDragOver: (e: DragEvent) => {
            if (!e.dataTransfer.types.includes("Files")) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            setDragging(true);
          },
          onDragLeave: (e: DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
          },
          onDrop: (e: DragEvent) => {
            if (!e.dataTransfer.types.includes("Files")) return;
            e.preventDefault();
            setDragging(false);
            onAttach([...e.dataTransfer.files]);
          },
        }
      : {};
  const measured = useImageRatio(card.inputImage);
  const resultUrl = run?.run.state === "done" ? run.run.urls[0] : undefined;
  // A finished card takes its output's real shape.
  const ratio = (result && result.url === resultUrl ? result.ratio : undefined) ?? measured ?? card.shape.ratio;
  const shapeNote = card.shape.exact ? null : measured ? "follows input" : "shape follows input";
  const compared = card.compared;
  const wide = ratio > 1.5;

  // Share the row by aspect ratio. Settings need more room than a result label.
  const minWidth = run ? `clamp(9rem, ${ratio * 9.5}rem, 15rem)` : `clamp(11rem, ${ratio * 15}rem, 18rem)`;
  // On phones the Add model button needs its own row (h-12 plus gap-3).
  const availableHeight = "max(12rem, var(--studio-h) - var(--dock-h) - var(--add-row, 0px))";
  const cardStyle = {
    aspectRatio: ratio,
    // Scale all weights equally so even a lone portrait has a grow factor >= 1.
    flex: `${ratio * 10} 1 0px`,
    minWidth: `min(100%, ${minWidth})`,
    maxWidth: `min(100%, calc(${availableHeight} * ${ratio}))`,
  };

  if (run) {
    return (
      <div
        className={`${cardBase} ${run.run.state === "failed" ? "border-red-400/50" : "border-indigo-400/40"}`}
        style={cardStyle}
      >
        <RunView
          card={card}
          ratio={ratio}
          {...run}
          onRatio={(url, r) => setResult((current) => (current?.url === url && current.ratio === r ? current : { url, ratio: r }))}
        />
      </div>
    );
  }

  return (
    <div
      {...dropHandlers}
      className={`${cardBase} @container ${dragging ? "border-indigo-300 ring-4 ring-indigo-500/25" : compared ? "border-white/15" : "border-indigo-400/40"}`}
      style={cardStyle}
    >
      <div className={`flex items-start justify-between gap-2 p-2.5 ${wide ? "@max-[25rem]:py-1.5" : ""}`}>
        <span className="flex items-center gap-1">
          <span className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-semibold tabular-nums backdrop-blur">
            {ratioLabel(ratio)}
          </span>
          {onAttach && card.attach.length > 0 && <AttachButton slots={card.attach} onAttach={onAttach} />}
        </span>
        <span className="flex items-center gap-1">
          {card.cost && (
            <span className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-amber-300 tabular-nums backdrop-blur">
              {card.cost}
            </span>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Stop comparing ${card.model.name}`}
              title="Remove from comparison"
              className="flex size-5 cursor-pointer items-center justify-center rounded-full bg-black/40 text-zinc-300 backdrop-blur transition outline-none hover:bg-red-600 hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/60"
            >
              <XIcon className="size-3" />
            </button>
          )}
        </span>
      </div>

      <div className={`flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-3 text-center ${wide ? "@max-[25rem]:gap-0.5" : ""}`}>
        {onMediaTypeChange && <MediaTypeSwitch type={card.model.type} onChange={onMediaTypeChange} />}
        {compared && <span className="text-[10px] font-semibold tracking-wide text-zinc-400 uppercase">Compare</span>}
        {modelMenu ? (
          <Dropdown
            label={`Model: ${card.model.name}`}
            value={card.model.id}
            options={modelMenu.options}
            onChange={modelMenu.onChange}
            className={`flex max-w-full cursor-pointer items-center gap-1.5 rounded-xl px-2 py-1 transition outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${wide ? "@min-[25rem]:flex-col" : "flex-col"}`}
            menuClassName="w-72"
          >
            {() => (
              <>
                <OrgLogo organisation={card.model.organisation} className="size-8 rounded-lg" />
                <span className="flex max-w-full items-center gap-1">
                  <span className="line-clamp-2 text-sm leading-tight font-semibold">{card.model.name}</span>
                  <ChevronDownIcon className="size-3.5 shrink-0 text-zinc-400" />
                </span>
              </>
            )}
          </Dropdown>
        ) : (
          <>
            <OrgLogo organisation={card.model.organisation} className="size-8 rounded-lg" />
            <span className="line-clamp-2 text-sm leading-tight font-semibold">{card.model.name}</span>
          </>
        )}
        {/* The size itself is a setting below, where it can be changed. */}
        <p className="truncate text-[11px] text-zinc-400 tabular-nums">
          {card.mode}
          {shapeNote && ` · ${shapeNote}`}
        </p>
      </div>

      {card.settings.length > 0 && (
        // Short landscape cards need a single scrollable row, even on desktop.
        <ul className={`flex max-h-[45%] flex-wrap content-start justify-center gap-1 overflow-y-auto p-2.5 ${
          wide ? "@max-[26rem]:flex-nowrap @max-[26rem]:justify-center-safe @max-[26rem]:overflow-x-auto @max-[26rem]:[scrollbar-width:none] @max-[26rem]:[&>li]:shrink-0 @max-[26rem]:py-1.5" : ""
        }`}>
          {card.settings.map((s) => (
            <li key={s.label} className="max-w-full min-w-0">
              {s.edit && onChange ? (
                <Dropdown
                  label={`${s.label}: ${s.value}`}
                  value={s.edit.current}
                  options={s.edit.options}
                  onChange={(value) => onChange(s.edit!.control, value)}
                  // A compared model's own pick is tinted, so what differs from the main model stands out.
                  className={`flex max-w-full cursor-pointer items-center gap-0.5 rounded-full py-0.5 pr-1 pl-2 text-[10px] transition outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
                    s.own ? "bg-indigo-500/30 text-indigo-50 hover:bg-indigo-500/40" : "bg-white/10 text-zinc-200 hover:bg-white/20"
                  }`}
                >
                  {() => (
                    <>
                      <span className="truncate">
                        <span className="text-zinc-400">{s.label}</span> {s.value}
                      </span>
                      <ChevronDownIcon className="size-3 shrink-0 text-zinc-400" />
                    </>
                  )}
                </Dropdown>
              ) : (
                <span
                  title={`${s.label}: ${s.value}`}
                  className="block truncate rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-zinc-200"
                >
                  <span className="text-zinc-400">{s.label}</span> {s.value}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const runChip = "rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold backdrop-blur";

/**
 * A card standing in for its model's generation: a loader while it runs, then
 * the output (a muted looping video or the first image, with how many more),
 * which opens in the viewer, or why it failed. Done or failed, it can be closed.
 */
function RunView({
  card,
  ratio,
  run,
  onOpen,
  onDismiss,
  onRatio,
}: {
  card: PreviewCard;
  ratio: number;
  run: CardRun;
  onOpen?: () => void;
  onDismiss?: () => void;
  /** Reports the output's own width / height once it loads. */
  onRatio: (url: string, ratio: number) => void;
}) {
  const dismiss = onDismiss && (run.state === "done" || run.state === "failed") && (
    <button
      type="button"
      onClick={onDismiss}
      aria-label={`Close ${card.model.name}'s result`}
      title="Back to settings"
      className="absolute top-2.5 right-2.5 z-10 flex size-6 cursor-pointer items-center justify-center rounded-full bg-black/50 text-zinc-200 backdrop-blur transition outline-none hover:bg-black/70 hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/60"
    >
      <XIcon className="size-3.5" />
    </button>
  );

  if (run.state === "done") {
    const [url] = run.urls;
    const more = run.urls.length - 1;
    const noun = run.media === "image" ? "image" : "video";
    return (
      <>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${card.model.name}'s ${noun}`}
          className="group/result absolute inset-0 cursor-pointer bg-black outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-inset"
        >
          {run.media === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element -- generated image on Runware's CDN
            <img
              src={url}
              alt=""
              onLoad={(e) => {
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                if (w && h) onRatio(url, w / h);
              }}
              className="size-full object-contain"
            />
          ) : (
            <video
              src={url}
              muted
              autoPlay
              loop
              playsInline
              onLoadedMetadata={(e) => {
                const { videoWidth: w, videoHeight: h } = e.currentTarget;
                if (w && h) onRatio(url, w / h);
              }}
              className="size-full object-contain"
            />
          )}
        </button>
        <span className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1">
          <span className={`${runChip} tabular-nums`}>{ratioLabel(ratio)}</span>
          {more > 0 && <span className={runChip}>+{more}</span>}
        </span>
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 flex max-w-[calc(100%-1.25rem)] items-center gap-1.5 rounded-full bg-black/50 py-0.5 pr-2 pl-0.5 backdrop-blur">
          <OrgLogo organisation={card.model.organisation} className="size-5 rounded-full" />
          <span className="truncate text-[11px] font-semibold">{card.model.name}</span>
        </span>
        {dismiss}
      </>
    );
  }

  if (run.state === "failed") {
    return (
      <>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 p-3 text-center">
          <span className="flex size-9 items-center justify-center rounded-xl bg-red-500/15 text-red-300">
            <AlertIcon className="size-5" />
          </span>
          <span className="line-clamp-1 text-sm font-semibold">{card.model.name}</span>
          <p className="line-clamp-3 text-[11px] text-red-300">{run.error}</p>
        </div>
        {dismiss}
      </>
    );
  }

  return (
    <div role="status" className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-3 text-center">
      {/* A light sweeping across the card while it works. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 animate-pulse bg-gradient-to-tr from-transparent via-indigo-500/10 to-transparent"
      />
      <span className={`${runChip} absolute top-2.5 left-2.5 tabular-nums`}>{ratioLabel(ratio)}</span>
      {card.cost && <span className={`${runChip} absolute top-2.5 right-2.5 text-amber-300 tabular-nums`}>{card.cost}</span>}
      <span className="relative flex size-12 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-indigo-400/20 border-t-indigo-400" />
        <OrgLogo organisation={card.model.organisation} className="size-7 rounded-lg" />
      </span>
      <span className="line-clamp-2 text-sm leading-tight font-semibold">{card.model.name}</span>
      <p className="text-[11px] text-zinc-400 tabular-nums">
        {run.state === "starting" ? "Starting…" : run.warning ? "Checking status…" : "Generating…"} <Elapsed since={run.since} />
      </p>
      {run.warning && <p className="max-w-xs text-xs text-amber-300">{run.warning}</p>}
    </div>
  );
}

/** Minutes and seconds since `since` (ms), ticking each second, e.g. "1:05". */
function Elapsed({ since }: { since: number }) {
  // Starts at 0:00 (the clock can't be read while rendering); the first tick catches up.
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  return (
    <span>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}

/** The big "Add model" tile after the cards: picks another model to compare, of the same type. */
function AddModelTile({
  options,
  more,
  onAdd,
}: {
  /** The models it offers; ones already on a card are disabled. */
  options: DropdownOption[];
  /** How many more models there's room for. */
  more: number;
  onAdd: (id: string) => void;
}) {
  return (
    <Dropdown
      label="Add model to compare"
      value=""
      options={options}
      onChange={onAdd}
      className="group/add flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-400/30 text-zinc-500 transition outline-none hover:border-indigo-400/70 hover:bg-indigo-500/5 hover:text-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400/60 sm:h-auto sm:min-h-36 sm:w-40 sm:flex-col sm:self-stretch sm:border-2 dark:text-zinc-400 dark:hover:text-indigo-300"
      menuClassName="w-72"
    >
      {() => (
        <>
          <span className="flex size-7 items-center justify-center rounded-full bg-indigo-500/10 transition group-hover/add:scale-105 group-hover/add:bg-indigo-500/20 sm:size-14">
            <PlusIcon className="size-4 sm:size-7" />
          </span>
          <span className="text-sm font-semibold">Add model</span>
          <span className="text-center text-[11px] sm:px-2">
            Compare up to {more} more
          </span>
        </>
      )}
    </Dropdown>
  );
}

/** A small Video / Image switch for the card; the composer's toolbar has the full-size one. */
function MediaTypeSwitch({ type, onChange }: { type: MediaType; onChange: (type: MediaType) => void }) {
  return (
    <div role="radiogroup" aria-label="Generate" className="flex shrink-0 items-center rounded-full bg-black/30 p-0.5">
      {(["video", "image"] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={type === t}
          onClick={() => onChange(t)}
          className={`flex h-5 cursor-pointer items-center gap-1 rounded-full px-2 text-[10px] font-semibold transition outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
            type === t ? "bg-indigo-500/30 text-indigo-100" : "text-zinc-400 hover:text-white"
          }`}
        >
          <MediaIcon media={t} className="size-3" />
          {t === "video" ? "Video" : "Image"}
        </button>
      ))}
    </div>
  );
}

/**
 * The card's paperclip: a menu of the model's file slots (how full each is);
 * picking one opens the file picker for that slot, taking as many files as it has room for.
 */
function AttachButton({ slots, onAttach }: { slots: PreviewAttachSlot[]; onAttach: (files: File[], slot: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  /** The slot the open file picker is for. */
  const pickingRef = useRef<PreviewAttachSlot | null>(null);

  // Opened straight from the menu pick, so the browser still counts it as the user's click.
  function pick(key: string) {
    const slot = slots.find((s) => s.key === key);
    const input = fileRef.current;
    if (!slot || !input) return;
    pickingRef.current = slot;
    input.accept = slot.accept;
    input.multiple = slot.max - slot.count > 1;
    input.click();
  }

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        hidden
        onChange={(e) => {
          const slot = pickingRef.current;
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (slot && files.length > 0) onAttach(files.slice(0, slot.max - slot.count), slot.key);
        }}
      />
      <Dropdown
        label="Add media"
        value=""
        options={slots.map((s) => ({
          value: s.key,
          label: s.label,
          description: s.count >= s.max ? `Full · ${s.count}/${s.max}` : `${s.count}/${s.max} · upload from device`,
          disabled: s.count >= s.max,
        }))}
        onChange={pick}
        className="flex size-5 cursor-pointer items-center justify-center rounded-full bg-black/40 text-zinc-200 backdrop-blur transition outline-none hover:bg-black/60 hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/60"
        menuClassName="w-64"
      >
        {() => <PaperclipIcon className="size-3" />}
      </Dropdown>
    </>
  );
}
