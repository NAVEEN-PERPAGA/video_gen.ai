"use client";

import { type ReactNode, useActionState, useEffect, useState } from "react";
import { type BillingActionState, getCurrentPlan, openBillingPortal, startCheckout } from "@/app/billing/actions";
import { formatUsd, MIN_TOP_UP_USD, type Interval, type Tier, TIERS } from "@/lib/plans";

export interface CurrentPlan {
  tierId: Tier["id"];
}

type PricingOption = Interval | "custom";

const INTERVAL_TABS: { id: PricingOption; label: string }[] = [
  { id: "month", label: "Monthly" },
  { id: "once", label: "One-time" },
  { id: "custom", label: "Pay What You Want" },
];

/**
 * Billing interval switch and the three tier cards. The page is static, so
 * the signed-in user's current plan is fetched after it loads.
 */
export function PlanPicker() {
  const [current, setCurrent] = useState<CurrentPlan | null>(null);
  const [interval, setBillingInterval] = useState<PricingOption>("month");

  useEffect(() => {
    let cancelled = false;
    getCurrentPlan().then((plan) => {
      if (cancelled || !plan) return;
      setCurrent(plan);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-10 [&_button[type=submit]]:h-12 [&_button[type=submit]]:rounded-xl [&_button[type=submit]]:font-semibold">
      <div
        role="radiogroup"
        aria-label="Billing"
        className="inline-flex max-w-full rounded-2xl border border-zinc-200 bg-zinc-100 p-1 dark:border-white/10 dark:bg-zinc-900"
      >
        {INTERVAL_TABS.map((tab) => {
          const selected = tab.id === interval;
          return (
            <button
              key={tab.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setBillingInterval(tab.id)}
              className={`flex min-h-10 cursor-pointer items-center justify-center rounded-xl px-2 text-xs font-medium transition sm:px-5 sm:text-sm ${
                selected
                  ? "bg-white text-indigo-700 shadow-sm dark:bg-white/10 dark:text-indigo-200"
                  : "text-zinc-600 hover:text-foreground dark:text-zinc-400"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {interval === "custom" ? (
        <CustomTopUp />
      ) : (
        <div className="grid w-full gap-7 md:grid-cols-3 md:gap-4 lg:gap-6">
          {TIERS.map((tier) => (
            <PlanCard key={tier.id} tier={tier} interval={interval} current={current} />
          ))}
        </div>
      )}
    </div>
  );
}

function PlanCard({ tier, interval, current }: { tier: Tier; interval: Interval; current: CurrentPlan | null }) {
  const price = tier.price[interval];
  const isCurrent = current?.tierId === tier.id && interval === "month";
  // One subscription at a time: switching plans goes through Dodo's portal.
  const changesPlan = current !== null && interval !== "once" && !isCurrent;

  return (
    <section
      aria-labelledby={`tier-${tier.id}`}
      className={`relative flex flex-col gap-6 rounded-3xl border bg-white p-6 md:px-5 lg:p-8 dark:bg-zinc-950 ${
        tier.highlight
          ? "border-indigo-500 bg-linear-to-b from-indigo-500/10 to-transparent shadow-xl shadow-indigo-600/10 ring-1 ring-indigo-500 dark:border-indigo-400"
          : "border-zinc-200 shadow-sm dark:border-white/15"
      }`}
    >
      {tier.highlight && (
        <p className="absolute -top-3 left-6 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white dark:bg-indigo-500">
          Most popular
        </p>
      )}

      <header className="flex flex-col gap-1.5">
        <h2 id={`tier-${tier.id}`} className="text-xl font-semibold tracking-tight">
          {tier.name}
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{tier.tagline}</p>
      </header>

      <div className="flex flex-col gap-1">
        <p className="flex items-baseline gap-1.5">
          <span className="text-[clamp(2rem,3.4vw,3rem)] leading-tight font-semibold tracking-[-0.045em] tabular-nums">
            {formatUsd(price)}
          </span>
          <span className="text-sm text-zinc-600 dark:text-zinc-400">
            {interval === "once" ? "one time" : "/ month"}
          </span>
        </p>
        <p className="h-5 text-sm text-zinc-600 dark:text-zinc-400">
          {interval === "month" ? "Billed monthly" : "No subscription"}
        </p>
      </div>

      <ul className="flex flex-1 flex-col gap-3 border-t border-black/10 pt-5 text-sm dark:border-white/10">
        <Feature>
          <strong className="font-semibold">{formatUsd(tier.monthlyCredits)} in credits</strong>{" "}
          {interval === "month" ? "every month" : "to use any time"}
        </Feature>
        <Feature>Every image and video model</Feature>
        <Feature>See the cost before each generation</Feature>
        <Feature>Credits never expire</Feature>
        <Feature>{interval === "once" ? "Top up again whenever you like" : "Cancel anytime"}</Feature>
      </ul>

      {isCurrent ? (
        <p className="flex h-10 items-center justify-center rounded-md border border-black/10 text-sm font-medium text-zinc-600 dark:border-white/15 dark:text-zinc-400">
          Your current plan
        </p>
      ) : changesPlan ? (
        <PortalButton label="Change plan" />
      ) : (
        <CheckoutButton tier={tier} interval={interval} />
      )}
    </section>
  );
}

function Feature({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-indigo-600 dark:text-indigo-400"
      >
        <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{children}</span>
    </li>
  );
}

const PRIMARY =
  "flex h-10 w-full cursor-pointer items-center justify-center rounded-md bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-wait disabled:opacity-70";

function CustomTopUp() {
  const [state, action, pending] = useActionState<BillingActionState, FormData>(startCheckout, undefined);
  const [amount, setAmount] = useState("");
  return (
    <form action={action} className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-zinc-200 bg-white p-7 shadow-lg shadow-indigo-500/5 dark:border-white/15 dark:bg-zinc-950">
      <input type="hidden" name="interval" value="custom" />
      <header className="space-y-1.5">
        <h2 className="text-lg font-semibold">Choose your credit amount</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Every $1 adds $1 in credits. Pay once and use them anytime.
        </p>
      </header>
      <div className="space-y-2">
        <label htmlFor="top-up" className="text-sm font-medium">Amount (USD)</label>
        <div className="flex items-center gap-2 rounded-lg border border-black/15 px-4 py-3 text-2xl focus-within:ring-2 focus-within:ring-indigo-500 dark:border-white/20">
          <span aria-hidden="true">$</span>
          <input
            id="top-up" name="amount" type="number" inputMode="decimal" required
            min={MIN_TOP_UP_USD} step="0.01" placeholder={MIN_TOP_UP_USD.toFixed(2)} aria-describedby="minimum"
            value={amount} onChange={(event) => setAmount(event.target.value)}
            className="min-w-0 flex-1 bg-transparent font-semibold tabular-nums outline-none"
          />
        </div>
        <p id="minimum" className="text-sm text-zinc-600 dark:text-zinc-400">{formatUsd(MIN_TOP_UP_USD)} minimum</p>
      </div>
      <button type="submit" disabled={pending} className={PRIMARY}>
        {pending ? "Opening checkout..." : "Continue to checkout"}
      </button>
      <ActionError state={state} />
    </form>
  );
}

function CheckoutButton({ tier, interval }: { tier: Tier; interval: Interval }) {
  const [state, action, pending] = useActionState<BillingActionState, FormData>(startCheckout, undefined);
  const label = interval === "once" ? `Buy ${tier.name}` : `Get ${tier.name}`;
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="tier" value={tier.id} />
      <input type="hidden" name="interval" value={interval} />
      <button type="submit" disabled={pending} className={PRIMARY}>
        {pending ? "Opening checkout…" : label}
      </button>
      <ActionError state={state} />
    </form>
  );
}

export function PortalButton({ label, className = PRIMARY }: { label: string; className?: string }) {
  const [state, action, pending] = useActionState<BillingActionState, FormData>(openBillingPortal, undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <button type="submit" disabled={pending} className={className}>
        {pending ? "Opening…" : label}
      </button>
      <ActionError state={state} />
    </form>
  );
}

function ActionError({ state }: { state: BillingActionState }) {
  if (!state?.error) return null;
  return (
    <p role="alert" className="text-sm text-red-600 dark:text-red-400">
      {state.error}
    </p>
  );
}
