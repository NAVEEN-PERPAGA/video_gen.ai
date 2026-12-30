import type { ReactNode } from "react";
import { CheckIcon, SparklesIcon } from "@/app/generate/icons";
import { RichText } from "./rich-text";
import { Paragraphs } from "./sections";
import type { ToolContent } from "./tool-page";
import styles from "./tool-showcase.module.css";

type ShowcaseProps = {
  tool: ToolContent;
  stepIcons: (typeof SparklesIcon)[];
  useCaseIcons: (typeof SparklesIcon)[];
};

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

export function HowTo({ tool, stepIcons }: Pick<ShowcaseProps, "tool" | "stepIcons">) {
  const { title, steps } = tool.howTo;
  return (
    <section aria-labelledby="how-to">
      <h2 id="how-to">{title}</h2>
      <ol className={styles.steps}>
        {steps.map((step, i) => {
          const Icon = stepIcons[i] ?? SparklesIcon;
          return (
            <li key={step.title}>
              <div className="flex items-center justify-between gap-4">
                <span className={styles.stepIcon}>
                  <Icon className="size-6" />
                </span>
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

export function UseCases({ tool, useCaseIcons }: Pick<ShowcaseProps, "tool" | "useCaseIcons">) {
  const { title, items } = tool.useCases;
  return (
    <section aria-labelledby="use-cases">
      <h2 id="use-cases">{title}</h2>
      <ul className={styles.cases}>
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
