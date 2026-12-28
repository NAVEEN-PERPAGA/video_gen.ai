"use client";

import Image from "next/image";
import { useState } from "react";
import { PreviewOptions, previewSizes } from "@/app/_seo/preview-options";
import { PencilIcon } from "@/app/generate/icons";
import canal from "./canal.webp";
import citrus from "./citrus.webp";
import fox from "./fox.webp";

const scenes = [
  {
    label: "Cinematic",
    image: canal,
    alt: "A cyclist in a yellow jacket racing past the lights of an Amsterdam canal",
    prompt: "Track a red-haired cyclist in a yellow rain jacket through Amsterdam at dusk. Her front wheel splashes through a puddle. A bicycle bell rings.",
  },
  {
    label: "Animation",
    image: fox,
    alt: "A fox wearing goggles on the back of a flying golden koi",
    prompt: "A tiny fox rides a flying koi through cherry blossoms. Sweep up alongside them as Mount Fuji appears above the clouds. Bright 3D animation.",
  },
  {
    label: "Product",
    image: citrus,
    alt: "A chilled orange can surrounded by citrus slices and sparkling water",
    prompt: "Slowly orbit a chilled orange soda can as a wave of sparkling water lifts two orange slices into the air. Use bright studio lighting.",
  },
];

export function ScenePreview() {
  const [scene, setScene] = useState(scenes[0]);

  function loadPrompt() {
    const field = document.getElementById("prompt");
    if (field instanceof HTMLTextAreaElement) {
      field.setRangeText(scene.prompt, 0, field.value.length, "end");
      field.focus();
    }
  }

  return (
    <figure aria-label="Example prompts and frames" className="@container min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
      <div className="relative isolate flex aspect-[4/3] items-end overflow-hidden rounded-[clamp(1rem,1.8vw,1.625rem)] bg-zinc-800 text-white shadow-[0_18px_44px_-20px_#28214f55]">
        <Image src={scene.image} alt={scene.alt} fill sizes={previewSizes} loading="eager" className="-z-10 object-cover" />
        <div className="flex w-full flex-col items-start gap-3 bg-linear-to-t from-black/90 via-black/65 via-65% to-transparent px-4 pt-14 pb-4 @md:px-6 @md:pt-20 @md:pb-6">
          <p aria-live="polite" className="text-sm leading-snug font-medium text-pretty @max-[20rem]:text-xs @md:text-base">
            {scene.prompt}
          </p>
          <button
            type="button"
            aria-controls="prompt"
            onClick={loadPrompt}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-zinc-950 transition-colors hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <PencilIcon className="size-4" />
            Use prompt
          </button>
        </div>
      </div>
      <PreviewOptions label="Choose a prompt style" options={scenes} selected={scene} onSelect={setScene} />
    </figure>
  );
}
