import type { ReactNode } from "react";
import { CheckIcon, SparklesIcon } from "@/app/generate/icons";
import { RichText } from "./rich-text";
import { FaqList, Paragraphs } from "./sections";
import { PromptBox, RelatedTools, ToolLayout, type ToolContent } from "./tool-page";
import styles from "./tool-showcase.module.css";

type ShowcaseProps = {
  tool: ToolContent;
  preview: ReactNode;
  placeholder?: string;
  promptHint?: ReactNode;
  stepIcons: (typeof SparklesIcon)[];
  useCaseIcons: (typeof SparklesIcon)[];
  children: ReactNode;
};

export function ToolShowcase({
  tool, preview, placeholder = tool.preset.placeholder, promptHint, stepIcons, useCaseIcons, children,
}: ShowcaseProps) {
  const { h1, intro, path } = tool;
  const nameEnd = h1.indexOf(":") + 1;

  return (
    <ToolLayout tool={tool}>
      <main className={styles.page}>
        <div className={styles.hero}>
          <div className="mx-auto grid max-w-7xl gap-y-5 px-5 py-8 max-lg:max-w-[43rem] sm:gap-y-6 sm:px-8 sm:py-10 lg:w-[90%] lg:grid-cols-2 lg:gap-x-[5%] lg:px-0 lg:py-[clamp(3rem,5vw,5rem)]">
            <div className="max-lg:contents lg:self-end">
              <h1 className={styles.title}>
                <span>{h1.slice(0, nameEnd)}</span>{h1.slice(nameEnd)}
              </h1>
              <p className="text-base leading-[1.7] text-pretty text-zinc-600 max-lg:order-last lg:mt-5 dark:text-zinc-300">
                <RichText text={intro} />
              </p>
            </div>
            {preview}
            <div className={styles.prompt}>
              <PromptBox
                hidden={{ tool: path.slice(1) }}
                placeholder={placeholder}
                submitIcon={<SparklesIcon className="mr-2 size-5" />}
              />
              {promptHint}
            </div>
          </div>
        </div>
        <article className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 lg:w-[90%] lg:px-0">
          <HowTo tool={tool} stepIcons={stepIcons} />
          {children}
          <UseCases tool={tool} useCaseIcons={useCaseIcons} />
          <section className={styles.row} aria-labelledby="faq">
            <h2 id="faq">Frequently asked questions</h2>
            <FaqList faqs={tool.faqs} />
          </section>
          <RelatedTools paths={tool.related} />
        </article>
      </main>
    </ToolLayout>
  );
}

export function GuideSection({ section, children }: {
  section: ToolContent["sections"][number];
  children?: ReactNode;
}) {
  return (
    <section className={styles.row}>
      <h2>{section.title}</h2>
      <div className="space-y-4">
        {section.paragraphs && <Paragraphs items={section.paragraphs} />}
        {section.bullets && (
          <ul className="space-y-4">
            {section.bullets.map(bullet => (
              <li key={bullet} className="flex gap-3 leading-7 text-zinc-700 dark:text-zinc-300">
                <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-300">
                  <CheckIcon className="size-3.5" strokeWidth={2.5} />
                </span>
                <span><RichText text={bullet} /></span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {children}
    </section>
  );
}

function HowTo({ tool, stepIcons }: Pick<ShowcaseProps, "tool" | "stepIcons">) {
  const { title, steps } = tool.howTo;
  return (
    <section className="py-14 sm:py-20" aria-labelledby="how-to">
      <h2 id="how-to" className="text-center">{title}</h2>
      <ol className="mt-9 grid gap-8 md:grid-cols-3 md:gap-12">
        {steps.map((step, i) => {
          const Icon = stepIcons[i] ?? SparklesIcon;
          return (
            <li key={step.title}>
              <div className="flex items-center gap-4">
                <span className={styles.stepIcon}>
                  <Icon className="size-6" />
                </span>
                <span className="grow border-t border-dashed border-zinc-300 dark:border-zinc-700" />
                <span aria-hidden="true" className="font-mono text-sm text-zinc-500 dark:text-zinc-400">0{i + 1}</span>
              </div>
              <h3>{step.title}</h3>
              <p><RichText text={step.body} /></p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function UseCases({ tool, useCaseIcons }: Pick<ShowcaseProps, "tool" | "useCaseIcons">) {
  const { title, items } = tool.useCases;
  return (
    <section className="border-t border-zinc-200 py-12 dark:border-zinc-800" aria-labelledby="use-cases">
      <h2 id="use-cases">{title}</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, i) => {
          const Icon = useCaseIcons[i] ?? SparklesIcon;
          return (
            <li key={item.title} className="rounded-2xl bg-zinc-50 p-6 dark:bg-zinc-900">
              <Icon className="size-6 text-indigo-600 dark:text-indigo-400" />
              <h3>{item.title}</h3>
              <p><RichText text={item.body} /></p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
