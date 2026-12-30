"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import styles from "./home-page.module.css";

const defaultExamples = [
  "Track a cyclist from street level as she rides through a puddle at dusk. Neon signs ripple in the water.",
  "Follow a red fox through fresh snow as it leaps over a log. Sunlight filters through the pine trees.",
  "Orbit a glass of iced coffee as milk swirls around the ice cubes in soft morning light.",
];

type ModelOption = { slug: string; name: string; logo?: StaticImageData; rate: string | null };

export function ComparisonForm({ models, examples = defaultExamples, tool }: {
  models: ModelOption[];
  examples?: readonly string[];
  tool?: string;
}) {
  const [prompt, setPrompt] = useState(examples[0]);
  const [selected, setSelected] = useState(() => models.slice(0, 2).map(m => m.slug));
  const [primary, ...others] = selected;

  return (
    <form action="/generate" method="get" className={styles.compareForm}>
      {tool && <input type="hidden" name="tool" value={tool} />}
      <input type="hidden" name="model" value={primary ?? ""} />
      <input type="hidden" name="compare" value={others.join(",")} />
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label htmlFor="compare-prompt" className="text-sm font-semibold">Your prompt</label>
          <button type="button" className="flex cursor-pointer items-center gap-1.5 text-sm font-medium hover:underline"
            onClick={() => setPrompt(examples[(examples.indexOf(prompt) + 1) % examples.length])}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 10a8 8 0 0 0-14-3L3 10m0-6v6h6M4 14a8 8 0 0 0 14 3l3-3m0 6v-6h-6" />
            </svg>
            Try another
          </button>
        </div>
        <textarea id="compare-prompt" name="prompt" required value={prompt} onChange={e => setPrompt(e.target.value)}
          placeholder="Describe the shot you want to compare"
          className="block w-full resize-y rounded-xl px-4 py-3 leading-6" />
      </div>
      <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold">Choose 2–4 models</legend>
        {models.map(({ slug, name, logo, rate }) => (
          <label key={slug} className={styles.modelChoice}>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white">
              {logo ? (
                <Image src={logo} alt="" width={24} height={24} className="size-6 object-contain" />
              ) : (
                <span aria-hidden="true" className="font-semibold text-zinc-700">{name[0]}</span>
              )}
            </span>
            <span className="flex-1 text-sm font-semibold">
              {name}
              {rate && <span className="block text-xs leading-5 font-normal">From {rate}/s</span>}
            </span>
            <input type="checkbox" className="size-4 shrink-0 cursor-pointer"
              checked={selected.includes(slug)}
              onChange={e => setSelected(e.target.checked ? [...selected, slug] : selected.filter(id => id !== slug))} />
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span aria-live="polite" className="text-sm">
          {selected.length < 2 ? "Select at least 2 models" : `${selected.length} models selected`}
        </span>
        <button type="submit" disabled={selected.length < 2 || !prompt.trim()}
          className="inline-flex items-center justify-center gap-3 rounded-full px-5 text-sm font-semibold">
          Open in studio <span aria-hidden="true" className="text-lg">→</span>
        </button>
      </div>
    </form>
  );
}
