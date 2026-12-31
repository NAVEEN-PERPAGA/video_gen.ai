import { videoModels } from "@/lib/runware/models";

// List each model once, preferring the fal version when both providers offer it.
const falAlternatives = new Set(videoModels.filter((m) => m.provider === "fal").map((m) => m.sameModelAs));
export const uploadModels = videoModels
  .filter((m) => m.provider !== "runware" || !falAlternatives.has(m.value))
  .map(({ value, name, organisation }) => ({ value, name, organisation }));
