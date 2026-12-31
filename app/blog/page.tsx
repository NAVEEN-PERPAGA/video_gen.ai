import styles from "@/app/_seo/public.module.css";
import type { Metadata } from "next";
import Link from "next/link";
import { PlainHeader } from "@/app/_seo/article";
import { articles } from "@/app/_seo/articles";
import { RichText } from "@/app/_seo/rich-text";
import { SiteFooter } from "@/app/site-footer";

export const metadata: Metadata = {
  title: "AI Video Guides",
  description: "Hands-on guides to making videos with AI: prompts that work, picking the right model, managing costs and step-by-step walkthroughs.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndex() {
  return (
    <>
      <PlainHeader />
      <main className={styles.page}>
        <div className={styles.shell}>
          <h1 className={styles.title}>AI video <span>guides</span></h1>
          <div className="mt-5">
            <p className={styles.intro}>
              <RichText text="Making your first clip? Follow the [step-by-step video guide](/blog/how-to-make-ai-video) from the opening frame to the final edit. If you already have a prompt, use the comparisons below to test camera movement, product detail and sound, then [estimate the cost of your shots](/blog/ai-video-generation-cost). For music releases, start with [how to make a lyric video](/blog/how-to-make-a-lyric-video)." />
            </p>
          </div>
          <ul className="mt-9 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {articles.map((a, index) => (
              <li key={a.path} className="first:col-span-full">
                <Link href={a.path} className={index === 0 ? styles.feature : styles.collection}>
                  <h2 className="text-xl leading-tight font-semibold tracking-tight text-balance">{a.h1}</h2>
                  <p className="text-[0.975rem] leading-7 text-(--muted)">{a.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <SiteFooter wide className="pb-12" />
    </>
  );
}
