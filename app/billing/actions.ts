"use server";

import { redirect } from "next/navigation";
import { apiFetch, errorMessages } from "@/lib/api";
import { checkoutItem, MIN_TOP_UP_USD, type Interval, parsePlanId, type Tier, TIERS } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";

export type BillingActionState = { error?: string } | undefined;

const INTERVALS: readonly Interval[] = ["month", "once"];

/**
 * Starts a Dodo checkout for a plan or credit top-up and sends the browser to
 * it. Credits are added by the API when Dodo confirms the payment (webhook),
 * not by coming back from checkout. Signed out: sign in first, then back to
 * the pricing page.
 */
export async function startCheckout(_: BillingActionState, formData: FormData): Promise<BillingActionState> {
  const tier = TIERS.find((t) => t.id === formData.get("tier"));
  const interval = INTERVALS.find((i) => i === formData.get("interval"));
  let item;
  if (formData.get("interval") === "custom") {
    const raw = String(formData.get("amount") ?? "").trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) {
      return { error: "Enter a USD amount with up to two decimal places." };
    }
    const amountCents = Math.round(Number(raw) * 100);
    if (amountCents < MIN_TOP_UP_USD * 100 || !Number.isSafeInteger(amountCents * 10_000)) {
      return { error: `Enter a valid amount of at least $${MIN_TOP_UP_USD}.` };
    }
    item = { amountCents };
  } else {
    if (!tier || !interval) return { error: "Unknown plan." };
    item = checkoutItem(tier.id, interval);
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect(`/login?next=${encodeURIComponent("/pricing")}`);

  let checkoutUrl: string;
  try {
    ({ checkoutUrl } = await apiFetch<{ checkoutUrl: string }>("/me/credits/checkout", {
      method: "POST",
      body: JSON.stringify(item),
    }));
  } catch (err) {
    return { error: errorMessages(err, "Could not start the checkout.").join(" ") };
  }
  // redirect() throws, so it stays outside the try.
  redirect(checkoutUrl);
}

/** The caller's spendable credits (USD), or null when signed out or the API can't be reached. */
export async function getAvailableCredits(): Promise<number | null> {
  try {
    return (await apiFetch<{ available: number }>("/me/credits")).available;
  } catch {
    return null;
  }
}

/** The caller's subscribed tier, or null when signed out, not subscribed, or the API can't be reached. */
export async function getCurrentPlan(): Promise<{ tierId: Tier["id"] } | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return null;
  try {
    const subscription = await apiFetch<{ planId: string } | null>("/me/credits/subscription");
    const tier = subscription && parsePlanId(subscription.planId);
    return tier ? { tierId: tier.id } : null;
  } catch {
    return null;
  }
}

/** Sends the browser to Dodo's customer portal: cancel or change the plan, update the card, invoices. */
export async function openBillingPortal(): Promise<BillingActionState> {
  let url: string;
  try {
    ({ url } = await apiFetch<{ url: string }>("/me/credits/portal", { method: "POST" }));
  } catch (err) {
    return { error: errorMessages(err, "Could not open the billing portal.").join(" ") };
  }
  redirect(url);
}
