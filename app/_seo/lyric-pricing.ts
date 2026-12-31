import { perSecond, usd } from "./models";

export const LTX_23_FAST = "lightricks:ltx@2.3-fast";

/** One background, before extra takes or comparisons. */
export function lyricCost(seconds: number, tier: "720p" | "1080p" = "720p") {
  return usd(seconds * perSecond(LTX_23_FAST, tier));
}
