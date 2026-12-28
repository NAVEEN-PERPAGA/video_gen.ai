import Link from "next/link";
import type { ReactNode } from "react";
import { modelPages } from "@/app/_seo/model-pages";
import { getModel } from "@/lib/runware/models";
import { blogLinks, companyLinks, toolLinks } from "@/lib/site";

const modelColumns = (["video", "image"] as const).map((type) => ({
  label: type === "video" ? "Video Models" : "Image Models",
  links: modelPages
    .filter((page) => getModel(page.id)?.type === type)
    .map((page) => ({ href: `/models/${page.slug}`, label: page.name })),
}));

/** Links every tool page, model page, guide and company page, so each is reachable (and crawlable) from every other. */
export function SiteFooter({ className = "", wide = false }: { className?: string; wide?: boolean }) {
  return (
    <footer className={`border-t border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 ${className}`}>
      <div className={`mx-auto grid w-[90%] grid-cols-2 gap-x-5 gap-y-10 pt-12 pb-8 text-sm md:grid-cols-3 lg:gap-x-7 ${wide ? "max-w-7xl xl:grid-cols-6" : "max-w-5xl lg:grid-cols-5"}`}>
        <LinkColumn label="Tools" title="Tools" links={toolLinks} />
        {modelColumns.map(({ label, links }) => (
          <LinkColumn
            key={label}
            double={wide && label === "Video Models"}
            label={label}
            title={<Link href="/models" className="hover:underline">{label}</Link>}
            links={links}
          />
        ))}
        <LinkColumn
          label="Guides"
          title={
            <Link href="/blog" className="hover:underline">
              Guides
            </Link>
          }
          links={blogLinks}
        />
        <LinkColumn label="Company" title="Company" links={companyLinks} />
      </div>
    </footer>
  );
}

function LinkColumn({
  label,
  double,
  title,
  links,
}: {
  label: string;
  double?: boolean;
  title: ReactNode;
  links: readonly { href: string; label: string }[];
}) {
  return (
    <nav aria-label={label} className={double ? "xl:col-span-2" : undefined}>
      <h2 className="mb-4 font-semibold tracking-tight">{title}</h2>
      <ul className={`space-y-2.5 text-zinc-600 dark:text-zinc-400 ${double ? "xl:columns-2 xl:gap-7" : ""}`}>
        {links.map((l) => (
          <li key={l.href} className="break-inside-avoid [overflow-wrap:anywhere]">
            <Link href={l.href} className="transition-colors hover:text-indigo-700 dark:hover:text-indigo-300">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
