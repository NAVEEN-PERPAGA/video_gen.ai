import Link from "next/link";
import type { ReactNode } from "react";
import { modelPages } from "@/app/_seo/model-pages";
import { blogLinks, companyLinks, toolLinks } from "@/lib/site";

const modelLinks = modelPages.map((m) => ({ href: `/models/${m.slug}`, label: m.name }));

/** Links every tool page, model page, guide and company page, so each is reachable (and crawlable) from every other. */
export function SiteFooter({ className = "", wide = false }: { className?: string; wide?: boolean }) {
  return (
    <footer className={`border-t border-black/10 dark:border-white/15 ${className}`}>
      <div className={`mx-auto grid w-full gap-8 px-4 py-10 text-sm sm:grid-cols-2 lg:grid-cols-4 ${wide ? "lg:px-[4%]" : "max-w-5xl"}`}>
        <LinkColumn label="Tools" title="Tools" links={toolLinks} />
        <LinkColumn
          label="Models"
          title={
            <Link href="/models" className="hover:underline">
              Models
            </Link>
          }
          links={modelLinks}
        />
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
  title,
  links,
}: {
  label: string;
  title: ReactNode;
  links: readonly { href: string; label: string }[];
}) {
  return (
    <nav aria-label={label}>
      <h2 className="mb-3 font-medium">{title}</h2>
      <ul className="flex flex-col gap-2 text-zinc-600 dark:text-zinc-400">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-foreground">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
