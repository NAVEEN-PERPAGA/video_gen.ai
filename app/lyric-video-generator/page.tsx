import Link from "next/link";
import { lyricGuides } from "@/app/_seo/lyric-guides";
import { lyricCost } from "@/app/_seo/lyric-pricing";
import { lyricDemos } from "@/app/_seo/lyric-prompts";
import { Section } from "@/app/_seo/sections";
import { ToolPage, toolMetadata } from "@/app/_seo/tool-page";
import { GuideSection } from "@/app/_seo/tool-showcase";
import { lyricVideo } from "@/app/_seo/tools";
import { ASPECTS } from "@/lib/editor/timeline";
import styles from "./lyrics.module.css";

export const metadata = toolMetadata(lyricVideo);

function Examples() {
  return (
    <Section id="lyric-examples" title="Six lyric video examples">
      <p className={styles.note}>
        Watch two lines change over six seconds in each silent illustration.
        Try the prompts to generate similar backgrounds. Each estimate covers one 720p take.
      </p>
      <div className={styles.gallery}>
        {lyricDemos.map(({ id, name, prompt, lines }) => (
          <figure key={id} className="min-w-0">
            <video controls playsInline preload="none" width={640} height={360}
              className="aspect-video w-full rounded-2xl bg-black"
              poster={`/lyrics/${id}.webp`} src={`/lyrics/${id}.webm`}
              aria-label={`${name} lyric preview. ${lines.join(". ")}.`} />
            <figcaption>
              <h3 className="mt-4">{name}</h3>
              <p className="mt-1 text-sm text-(--muted)">6s · Est. {lyricCost(6)} with LTX-2.3 Fast</p>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-medium">Background prompt</summary>
                <p className="mt-2 text-sm leading-6 text-(--muted)">{prompt}</p>
              </details>
              <Link prefetch={false} className={styles.link} aria-label={`Try this prompt for ${name}`}
                href={{ pathname: "/generate", query: { tool: lyricVideo.path.slice(1), prompt } }}>
                Try this prompt <span aria-hidden="true">→</span>
              </Link>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

const platforms = [
  ["YouTube", "16:9", "Landscape"],
  ["Shorts, Reels and TikTok", "9:16", "Portrait"],
  ["Instagram feed", "1:1", "Square"],
] as const;

function Formats() {
  return (
    <Section id="lyric-formats" title="Create lyric videos for YouTube, Reels and TikTok">
      <div className="grid gap-4 md:grid-cols-3">
        {platforms.map(([platform, ratio, name]) => {
          const { width, height } = ASPECTS[ratio];
          return <div key={ratio} className="flex items-center gap-5 rounded-2xl bg-(--tint) p-6">
            <span className="grid size-14 shrink-0 place-items-center" aria-hidden="true">
              <span className="rounded-md border-2 border-(--accent) bg-indigo-400/10"
                style={{ width: 52 * width / Math.max(width, height), height: 52 * height / Math.max(width, height) }} />
            </span>
            <div>
              <h3>{platform}</h3>
              <p className="mt-2 text-sm leading-6 text-(--muted)">{name} · {ratio}<br/>{width} × {height} px</p>
            </div>
          </div>;
        })}
      </div>
      <p className={styles.note}>
        These are the editor’s export sizes. Set the project shape before placing text.
        Export uses MP4 when the browser can encode H.264, with WebM as a fallback.
      </p>
    </Section>
  );
}

function Budget() {
  return (
    <Section id="lyric-cost" title="How much does a lyric video cost?">
      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-16">
        <div className={styles.note}>
          <p>With <Link href="/models/ltx-2-3-fast">LTX-2.3 Fast</Link>, a second of new footage costs {lyricCost(1)} at 720p or {lyricCost(1, "1080p")} at 1080p. Each generation produces up to 20 seconds. Longer totals combine several clips.</p>
          <p className="mt-4">A three-minute song with a 20-second chorus that plays three times only needs 140 seconds of new footage if you reuse the chorus. That comes to {lyricCost(140)} at 720p before retries.</p>
          <p className="mt-4">The table assumes one take per shot. Each extra take or model adds to the total. Check the studio estimate before you spend <Link href="/pricing">credits</Link>.</p>
        </div>
        <table className={styles.rates}>
          <caption className="sr-only">Estimated LTX-2.3 Fast generation costs in USD</caption>
          <thead><tr><th scope="col">Footage</th><th scope="col">720p</th><th scope="col">1080p</th></tr></thead>
          <tbody>
            {[5,10,20,60,180].map(seconds => (
              <tr key={seconds}>
                <th scope="row">{seconds < 60 ? `${seconds} sec` : `${seconds / 60} min`}</th>
                <td>{lyricCost(seconds)}</td><td>{lyricCost(seconds, "1080p")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function MoreGuides() {
  return <Section id="lyric-guides" title="Lyric video guides">
    <div className="grid gap-x-10 gap-y-3 md:grid-cols-2">
      {lyricGuides.map(g => <Link className={styles.link} href={g.path} key={g.slug}>
        {g.title} <span aria-hidden="true">→</span>
      </Link>)}
    </div>
  </Section>;
}

export default function Page() {
  return (
    <ToolPage tool={lyricVideo} showcase={<Examples />} guides={<MoreGuides />}>
      {lyricVideo.sections.map(section => <GuideSection key={section.title} section={section} />)}
      <Formats />
      <Budget />
    </ToolPage>
  );
}
