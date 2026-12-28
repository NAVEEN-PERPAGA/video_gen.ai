"use client";

import Image from "next/image";
import { useState } from "react";
import { PreviewOptions, previewSizes } from "@/app/_seo/preview-options";
import before from "./before.webp";
import sunset from "./sunset.webp";
import snow from "./snow.webp";
import anime from "./anime.webp";
import styles from "./editor.module.css";

const edits = [
  { label: "Golden sunset", image: sunset, alt: "Warm sunlight over the ocean and a golden sky" },
  { label: "Snowfall", image: snow, alt: "Falling snow and white cliffs along the same road" },
  { label: "Anime style", image: anime, alt: "The car and coastline redrawn in a hand-painted anime style" },
];

const initialSplit = 46;

export function EditPreview() {
  const [edit, setEdit] = useState(edits[0]);
  const [split, setSplit] = useState(initialSplit);

  return (
    <figure aria-label="Example edits to a video frame" className="@container min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
      <div className={styles.preview}>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
          <Image src={edit.image} alt={edit.alt} fill sizes={previewSizes} loading="eager" className="object-cover" />
          <span className={`${styles.tag} right-4`}>After</span>
        </div>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
          <Image src={before} alt="A red sports car on a coastal highway under a grey sky" fill sizes={previewSizes} loading="eager" className="object-cover" />
          <span className={`${styles.tag} left-4`}>Before</span>
        </div>
        <div aria-hidden="true" className={styles.divider} style={{ left: `${split}%` }}>
          <span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
              <path d="m8 7-5 5 5 5m8-10 5 5-5 5" />
            </svg>
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          aria-label={`Compare original frame with ${edit.label}`}
          aria-valuetext={`${split}% original, ${100 - split}% edited`}
          onChange={event => setSplit(event.currentTarget.valueAsNumber)}
          className={styles.slider}
        />
      </div>
      <PreviewOptions
        label="Preview an edit"
        options={edits}
        selected={edit}
        onSelect={option => {
          setEdit(option);
          if (split > 85) setSplit(initialSplit);
        }}
      />
    </figure>
  );
}
