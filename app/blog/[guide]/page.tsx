import Link from "next/link";
import { notFound } from "next/navigation";
import { Article, articleMetadata } from "@/app/_seo/article";
import { lyricGuides } from "@/app/_seo/lyric-guides";
import { extraBackgrounds, lyricDemos } from "@/app/_seo/lyric-prompts";
import { comparisons } from "@/app/_seo/articles";
import { modelPageBySlug } from "@/app/_seo/model-pages";
import { priceTiers, videoModel } from "@/app/_seo/models";
import { Section, Table, Paragraphs } from "@/app/_seo/sections";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 5 });

type Props = { params: Promise<{ guide:string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return [...comparisons, ...lyricGuides].map(g => ({ guide: g.slug }));
}

async function getGuide({params}:Props) {
  const {guide} = await params;
  return comparisons.find(g => g.slug === guide) ?? lyricGuides.find(g => g.slug === guide) ?? notFound();
}

export async function generateMetadata(props:Props) {
  return articleMetadata(await getGuide(props));
}

export default async function Guide(props:Props) {
  const guide = await getGuide(props);
  if ("sections" in guide) {
    return (
      <Article article={guide} faqs={guide.faqs} lyricGuide>
        <Paragraphs items={[guide.intro]} />
        {guide.slug === "lyric-video-background-prompts" && <PromptLibrary />}
        {guide.sections.map(section => (
          <Section key={section.heading} title={section.heading}>
            <Paragraphs items={section.text} />
          </Section>
        ))}
      </Article>
    );
  }
  const models = guide.models.map(slug => modelPageBySlug(slug)!);
  const rows = models.flatMap(m => priceTiers(videoModel(m.id)).map(t => [
    `[${m.name}](/models/${m.slug})`, t.tier, dollars.format(t.perSecond), dollars.format(t.perSecond * 5), dollars.format(t.perSecond * 15)
  ]));
  return <Article article={guide} faqs={[
    {q:"What do the prices include?",a:"These estimates multiply the listed per-second rate by the total duration. Check the [generator](/) for supported lengths and your exact settings before you spend credits."},
    {q:"How can I make a fair comparison?",a:"Use identical inputs, duration, aspect ratio and resolution when supported. Record the settings, actual spend and number of retries. Review several takes before choosing a model."}
  ]}>
    <p className="leading-7">{guide.description} The prices below come from the studio catalog. The exercise is a test you can run yourself.</p>
    <Section title="Estimated cost by output tier">
      <Table head={["Model","Tier","Per second","5 seconds","15 seconds"]} rows={rows} caption="Estimated USD for total generated time across one or more clips" />
      <p>These totals are examples of billable time. Individual clip lengths vary by model. See <Link className="underline" href="/pricing">credit plans</Link>.</p>
    </Section>
    <Section title="Run the same prompt">
      <blockquote className="rounded-xl bg-indigo-500/10 p-5">{guide.prompt}</blockquote>
      <div className="flex flex-wrap gap-4">{models.map(m => <Link key={m.id} prefetch={false} className="underline"
        href={{pathname:"/generate",query:{model:m.slug,prompt:guide.prompt}}}>Try {m.name}</Link>)}</div>
    </Section>
    <Section title="What to check">
      <Paragraphs items={[guide.inspect,guide.change]} />
    </Section>
    <Section title={guide.followUp.title}>
      <Paragraphs items={guide.followUp.paragraphs} />
    </Section>
  </Article>;
}

function PromptLibrary() {
  const prompts = [...lyricDemos.map(demo => demo.prompt), ...extraBackgrounds];
  return (
    <Section title="20 scenes with room for lyrics">
      <ol className="grid list-decimal gap-6 pl-6">
        {prompts.map((prompt, i) => (
          <li key={prompt} className="pl-2 leading-7">
            {prompt}
            <Link prefetch={false} className="mt-1 block font-medium text-(--accent) hover:underline"
              href={{ pathname: "/generate", query: { tool: "lyric-video-generator", prompt } }}>
              Try prompt {i + 1} in the studio →
            </Link>
          </li>
        ))}
      </ol>
    </Section>
  );
}
