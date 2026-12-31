/**
 * What the pricing page sells. The ids are the API's (node_scalable
 * CREDIT_PLANS / CREDIT_PACKS), which map them to Dodo product ids and decide
 * the credits actually granted: keep the prices and credits here in step
 * with the Dodo dashboard and the API's config.
 *
 * Every tier adds its monthly price in credits (USD) to the wallet: a monthly
 * plan each month, a one-time pack once. Credits never expire.
 */
export const MIN_TOP_UP_USD = 5;

export type Interval = "month" | "once";

export interface Tier {
  id: "lite" | "pro" | "premium";
  name: string;
  tagline: string;
  /** Credits (USD) per month of the plan. */
  monthlyCredits: number;
  /** What each option costs, in USD. */
  price: Record<Interval, number>;
  highlight?: boolean;
}

export const TIERS: readonly Tier[] = [
  {
    id: "lite",
    name: "Lite",
    tagline: "For trying models and the occasional clip.",
    monthlyCredits: 9,
    price: { month: 9, once: 9 },
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "For creators publishing every week.",
    monthlyCredits: 19,
    price: { month: 19, once: 19 },
    highlight: true,
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "For teams and high-resolution, long-form work.",
    monthlyCredits: 49,
    price: { month: 49, once: 49 },
  },
];

/** What the checkout endpoint takes for a tier at an interval. */
export function checkoutItem(tier: Tier["id"], interval: Interval): { planId: string } | { packId: string } {
  if (interval === "once") return { packId: tier };
  return { planId: `${tier}-monthly` };
}

/** The tier of an API plan id ("pro-monthly"), if it's one of ours. */
export function parsePlanId(planId: string): Tier | null {
  const match = /^(lite|pro|premium)-monthly$/.exec(planId);
  return (match && TIERS.find((t) => t.id === match[1])) ?? null;
}

export function formatUsd(n: number) {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}
