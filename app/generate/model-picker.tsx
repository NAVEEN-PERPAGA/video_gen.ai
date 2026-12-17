"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon, MediaIcon } from "@/app/generate/icons";
import { modelsByOrganisation, organisationLogos, type RunwareModel } from "@/lib/runware/models";
import { assetKinds, assetLimit } from "@/lib/runware/request";
import { useDismiss } from "@/lib/use-dismiss";

export function OrgLogo({ organisation, className = "size-5" }: { organisation: string; className?: string }) {
  const logo = organisationLogos[organisation];
  const tile = logo?.tile === "dark" ? "bg-zinc-900 ring-white/10" : "bg-white ring-black/10";
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-md p-[3px] ring-1 ${tile} ${className}`}>
      {logo ? (
        <Image
          src={logo.src}
          alt=""
          className={`size-full object-contain ${logo.invert ? "invert" : ""}`}
        />
      ) : (
        <span className="text-[10px] font-semibold text-zinc-700">{organisation[0]}</span>
      )}
    </span>
  );
}

/**
 * The "fal" tag on a model fal runs, which also tells apart two copies of one
 * model (HappyWan on Runware and on fal).
 */
function FalBadge({ model }: { model: RunwareModel }) {
  if (model.provider !== "fal") return null;
  return (
    <span
      title="Runs on fal"
      className="shrink-0 rounded-full bg-amber-400/15 px-1.5 py-px text-[10px] font-semibold tracking-wide text-amber-200 ring-1 ring-amber-300/25"
    >
      fal
    </span>
  );
}

/** Short names for a model's capabilities, as the model lists show them. */
export const CAPABILITY_LABELS: Record<string, string> = {
  "text-to-video": "Text",
  "image-to-video": "Image",  
  "video-to-video": "Video",
  "audio-to-video": "Audio",
  "text-to-image": "Text",
  "image-to-image": "Image",
  "video-to-image": "Video",
  edit: "Edit",
  inpaint: "Inpaint",
  upscale: "Upscale",
  extend: "Extend",
  transparency: "Transparent",
};

/** How many of each input the model takes, e.g. "30 reference images · 2 frame images". */
function MediaLimits({ model }: { model: RunwareModel }) {
  const kinds = assetKinds(model);
  if (kinds.length === 0) return null;
  return (
    <span className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-slate-400">
      {kinds.map((k) => (
        <span key={k.key} className="flex items-center gap-1">
          <MediaIcon media={k.media} className="size-3.5 text-indigo-300/80" />
          <span className="tabular-nums">{assetLimit(k)}</span>
        </span>
      ))}
    </span>
  );
}

/**
 * Lists the models of the current model's type; the composer's mode switch changes type.
 * The list opens above the button (`placement="up"`, for the docked composer) or below it.
 */
export function ModelPicker({
  model,
  onChange,
  placement = "up",
}: {
  model: RunwareModel;
  onChange: (id: string) => void;
  placement?: "up" | "down";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useDismiss(rootRef, open, useCallback(() => setOpen(false), []));

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-9 cursor-pointer items-center gap-2 rounded-xl pr-2.5 pl-1.5 text-sm font-semibold text-slate-100 transition duration-150 hover:bg-white/[0.07] hover:text-white active:scale-[0.97] ${open ? "bg-white/[0.07]" : ""}`}
      >
        <OrgLogo organisation={model.organisation} className="size-6 rounded-full" />
        <span className="max-w-40 truncate">{model.name}</span>
        <FalBadge model={model} />
        <ChevronDownIcon className={`size-4 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>


      {open && (
        <div
          role="listbox"
          aria-label={model.type === "image" ? "Image model" : "Video model"}
          className={`scroll-inset absolute ${placement === "up" ? "bottom-full mb-2" : "top-full mt-2"} left-0 z-30 max-h-[min(28rem,70vh)] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-white/10 bg-[#232842]/95 p-1.5 text-slate-100 shadow-2xl backdrop-blur-xl`}
        >
          {modelsByOrganisation(model.type).map(([organisation, models]) => (
            <div key={organisation} className="py-1">
              <div className="flex items-center gap-2 px-2.5 pt-1 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                <OrgLogo organisation={organisation} className="size-4 rounded" />
                {organisation}
              </div>
              {models.map((m) => {
                const selected = m.value === model.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    title={m.description}
                    onClick={() => {
                      onChange(m.value);
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                      selected ? "bg-indigo-500/15 hover:bg-indigo-500/20" : "hover:bg-white/[0.06]"
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium">{m.name}</span>
                        <FalBadge model={m} />
                      </span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {m.capabilities.map((c) => (
                          <span
                            key={c}
                            className="rounded-full bg-white/[0.08] px-1.5 py-px text-[10px] text-slate-400"
                          >
                            {CAPABILITY_LABELS[c] ?? c}
                          </span>
                        ))}
                      </span>
                      <MediaLimits model={m} />
                    </span>
                    {selected && <CheckIcon className="mt-0.5 size-4 shrink-0 text-indigo-300" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
