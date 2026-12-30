import Link from "next/link";
import type { ReactNode } from "react";
import { modelPages } from "@/app/_seo/model-pages";
import { getModel } from "@/lib/runware/models";
import { blogLinks, companyLinks, toolLinks } from "@/lib/site";
import styles from "./site-footer.module.css";

const modelColumns = (["video", "image"] as const).map((type) => ({
  type,
  label: type === "video" ? "Video Models" : "Image Models",
  links: modelPages
    .filter((page) => getModel(page.id)?.type === type)
    .map((page) => ({ href: `/models/${page.slug}`, label: page.name })),
}));

/** Links every tool page, model page, guide and company page, so each is reachable (and crawlable) from every other. */
export function SiteFooter({ className = "", wide = false }: { className?: string; wide?: boolean }) {
  return (
    <footer className={`border-t border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 ${className}`}>
      <div className={`${styles.links} ${wide ? styles.wide : ""} text-sm`}>
        <LinkColumn area="tools" label="Tools" title="Tools" links={toolLinks} />
        {modelColumns.map(({ type, label, links }) => (
          <LinkColumn
            key={label}
            area={type}
            label={label}
            title={<Link href="/models" className="hover:underline">{label}</Link>}
            links={links}
          />
        ))}
        <LinkColumn
          area="guides"
          label="Guides"
          title={
            <Link href="/blog" className="hover:underline">
              Guides
            </Link>
          }
          links={blogLinks}
        />
        <LinkColumn area="company" label="Company" title="Company" links={companyLinks} />
      </div>
    </footer>
  );
}

function LinkColumn({
  label,
  area,
  title,
  links,
}: {
  label: string;
  area: "tools" | "video" | "image" | "guides" | "company";
  title: ReactNode;
  links: readonly { href: string; label: string }[];
}) {
  return (
    <nav aria-label={label} className={styles[area]}>
      <h2 className="font-semibold tracking-tight">{title}</h2>
      <ul className="text-zinc-600 dark:text-zinc-400">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="transition-colors hover:text-indigo-700 dark:hover:text-indigo-300">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
