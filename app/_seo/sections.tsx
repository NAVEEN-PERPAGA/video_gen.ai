import type { ReactNode } from "react";
import type { Faq } from "@/app/_seo/json-ld";
import { RichText } from "@/app/_seo/rich-text";

/** Shared building blocks for the article below a tool, and for guides. */

export function Section({
  id, title, children, split = false,
}: {
  id?: string;
  title: string;
  children: ReactNode;
  split?: boolean;
}) {
  return (
    <section
      aria-labelledby={id}
      className={split
        ? "grid min-w-0 items-start gap-5 lg:grid-cols-[30%_minmax(0,1fr)] lg:gap-x-[8%]"
        : "flex min-w-0 flex-col gap-5"}
    >
      <h2 id={id} className="scroll-mt-20 text-[clamp(1.5rem,2.25vw,2rem)] leading-[1.16] font-semibold tracking-[-0.035em] text-balance">
        {title}
      </h2>
      {split ? <div className="flex min-w-0 flex-col gap-4">{children}</div> : children}
    </section>
  );
}

export function Paragraphs({ items }: { items: string[] }) {
  return items.map((p, i) => (
    <p key={i} className="leading-7 text-zinc-700 dark:text-zinc-300">
      <RichText text={p} />
    </p>
  ));
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-3 pl-5 leading-7 text-zinc-700 marker:text-indigo-500 dark:text-zinc-300">
      {items.map((b, i) => (
        <li key={i}>
          <RichText text={b} />
        </li>
      ))}
    </ul>
  );
}

export function Steps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="grid gap-8 md:grid-cols-3 md:gap-12">
      {steps.map((s, i) => (
        <li key={s.title}>
          <div className="mb-4 flex items-center gap-4 after:grow after:border-t after:border-dashed after:border-zinc-300 dark:after:border-zinc-700">
            <span className="grid size-11 place-items-center rounded-2xl bg-indigo-500/10 font-mono text-lg font-semibold text-indigo-700 dark:text-indigo-300">
              {i + 1}
            </span>
          </div>
          <h3 className="mb-2 text-lg font-semibold tracking-tight">{s.title}</h3>
          <p className="text-[0.95rem] leading-7 text-zinc-600 dark:text-zinc-300">
            <RichText text={s.body} />
          </p>
        </li>
      ))}
    </ol>
  );
}

export function Cards({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ul className={items.length === 3 ? "grid gap-4 md:grid-cols-3" : "grid gap-4 sm:grid-cols-2"}>
      {items.map((c) => (
        <li key={c.title} className="rounded-2xl bg-zinc-50 p-6 dark:bg-zinc-900">
          <h3 className="mb-2 text-lg font-semibold tracking-tight">{c.title}</h3>
          <p className="text-[0.95rem] leading-7 text-zinc-600 dark:text-zinc-300">
            <RichText text={c.body} />
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Native <details>, so answers are in the HTML (for crawlers) but folded for readers. */
export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-white/10 dark:border-white/15 dark:bg-zinc-950">
      {faqs.map((f) => (
        <details key={f.q} className="group px-4 py-4 open:bg-indigo-50/50 sm:px-6 sm:py-5 dark:open:bg-indigo-400/5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium hover:text-indigo-700 dark:hover:text-indigo-300 [&::-webkit-details-marker]:hidden">
            <h3>{f.q}</h3>
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-lg leading-none text-indigo-700 motion-safe:transition-transform group-open:rotate-45 dark:text-indigo-300">
              +
            </span>
          </summary>
          <p className="mt-3 leading-7 text-zinc-700 dark:text-zinc-300">
            <RichText text={f.a} />
          </p>
        </details>
      ))}
    </div>
  );
}

/** A plain HTML table, so the comparison is crawlable (and eligible for table snippets). Cells may hold [links](/path). */
export function Table({ head, rows, caption }: { head: string[]; rows: string[][]; caption?: string }) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-[0_4px_24px_-16px_#28214f26] dark:border-white/15 dark:bg-zinc-950">
      <table className="w-full text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-black/[0.03] text-zinc-600 dark:bg-white/[0.04] dark:text-zinc-400">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-5 py-4 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-black/10 dark:divide-white/15">
          {rows.map((row) => (
            <tr key={row.join("|")}>
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-5 py-3.5 font-medium whitespace-nowrap">
                    <RichText text={cell} />
                  </th>
                ) : (
                  <td key={i} className="px-5 py-3.5 whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                    <RichText text={cell} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
