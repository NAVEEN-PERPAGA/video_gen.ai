import Link from "next/link";
import type { ReactNode } from "react";
import { ComparisonForm } from "./comparison-form";
import layout from "./home-page.module.css";
import type { Faq } from "./json-ld";
import { modelPageBySlug } from "./model-pages";
import { modelSpecs, usd } from "./models";
import { FaqList, Section } from "./sections";
import type { ToolContent } from "./tool-page";
import { organisationLogos } from "@/lib/runware/models";

const defaultModels = ["seedance-2-5", "kling-video-4-0", "happywan", "gemini-omni-flash-1-2"];

function comparisonModel(slug: string) {
  const model = modelPageBySlug(slug)!;
  const rate = modelSpecs.find(spec => spec.id === model.id)?.fromPerSecond;
  return {
    slug,
    name: model.name,
    logo: organisationLogos[model.maker]?.src,
    rate: rate == null ? null : usd(rate),
  };
}

export function ModelComparison({ tool, children }: { tool?: ToolContent; children?: ReactNode }) {
  const [heading, emphasis] = tool?.comparison?.headline ?? ["One prompt.", "Up to four models."];
  const models = (tool?.comparison?.models ?? defaultModels).map(comparisonModel);
  const pricingGuide = tool?.comparison?.pricingGuide ?? (
    models.some(m => m.slug === "seedance-2-5") && models.some(m => m.slug === "kling-video-4-0")
      ? { href: "/blog/seedance-vs-kling", label: "Seedance vs. Kling pricing guide" }
      : { href: "/blog/ai-video-generation-cost", label: "Video generation pricing guide" }
  );
  return (
    <section aria-labelledby="compare" className="grid min-w-0 gap-6">
      <div className={layout.comparison}>
        <div>
          <h2 id="compare">
            {heading} <span>{emphasis}</span>
          </h2>
          <p className="mt-4 max-w-md leading-7">
            {tool?.comparison?.description ?? "Compare motion, lighting and camera work side by side. Check the estimated cost for each model in the studio before you generate."}
          </p>
          <Link href={pricingGuide.href} className="inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline">
            {pricingGuide.label} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <ComparisonForm models={models} examples={tool?.examples} tool={tool?.path.slice(1)} />
      </div>
      {children}
    </section>
  );
}

export function LandingFaq({ faqs }: { faqs: Faq[] }) {
  const faqSplit = Math.ceil(faqs.length / 2);
  return (
    <Section id="faq" title="Frequently asked questions">
      <div className={layout.questions}>
        <FaqList faqs={faqs.slice(0, faqSplit)} />
        <FaqList faqs={faqs.slice(faqSplit)} />
      </div>
    </Section>
  );
}
