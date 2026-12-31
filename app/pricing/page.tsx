import styles from "@/app/_seo/public.module.css";
import { PlainHeader } from "@/app/_seo/article";
import { companyMetadata } from "@/app/_seo/company-page";
import { type Faq, faqPageLd, JsonLd } from "@/app/_seo/json-ld";
import { FaqList, Paragraphs, Section } from "@/app/_seo/sections";
import { SiteFooter } from "@/app/site-footer";
import { MIN_TOP_UP_USD, TIERS } from "@/lib/plans";
import { absoluteUrl, SITE_NAME } from "@/lib/site";
import { PlanPicker } from "./plan-picker";

export const metadata = companyMetadata(
  "/pricing",
  "Pricing: AI Video & Image Generator Plans",
  `${SITE_NAME} plans from $9 a month: credits for every leading AI video and image model. Subscribe monthly, or buy credits once with no subscription.`,
);

const FAQS: Faq[] = [
  {
    q: "How do credits work?",
    a: "Think of credits as dollars in your account: one credit buys one dollar of generation. Each clip uses credits based on the model, length, resolution and settings you pick, and you see the estimate before you press Generate. If a generation fails, you aren't charged.",
  },
  {
    q: "What's the difference between monthly and one-time?",
    a: "Monthly plans add the plan's credits every month until you cancel. One-time purchases add the same credits once, with no subscription. Monthly suits regular creators; one-time suits a single project.",
  },
  {
    q: "How does Pay What You Want work?",
    a: `Choose any amount from $${MIN_TOP_UP_USD} and get the same amount in credits. A $12.50 payment adds $12.50 in credits with no subscription.`,
  },
  {
    q: "Do unused credits expire?",
    a: "Never. Unused credits stay in your account and roll over, even after you cancel.",
  },
  {
    q: "Do I get fewer models on a cheaper plan?",
    a: "No. Every plan works with every image and video model and every tool, including the timeline editor. Bigger plans simply give you more credits each month.",
  },
  {
    q: "Can I cancel or change my plan?",
    a: "Yes. Open [Billing](/billing) and choose Manage subscription to cancel, switch plans or update your card. A cancelled plan stops renewing at the end of the period you've paid for.",
  },
  {
    q: "Can I get a refund?",
    a: "Unused purchases can be refunded within 14 days. See our [Refund Policy](/refund-policy) for the details.",
  },
];

export default function PricingPage() {
  return (
    <>
      <PlainHeader />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: `${SITE_NAME} credits`,
          url: absoluteUrl("/pricing"),
          offers: TIERS.map((t) => ({
            "@type": "Offer",
            name: `${t.name} monthly`,
            price: t.price.month,
            priceCurrency: "USD",
          })),
        }}
      />
      <JsonLd data={faqPageLd(FAQS)} />

      <main className={styles.page}>
        <div className={`${styles.shell} ${styles.stack}`}>
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-9">
            <header className="text-center">
              <h1 className={styles.title}>Simple pricing for <span>every model</span></h1>
            </header>
            <PlanPicker />
          </div>

          <Section split title="How many AI videos can I make with my credits?">
            <Paragraphs items={[
              "Use the estimate for one generation in the studio. If a five-second clip costs $0.50 with your settings, $9 in credits covers 18 attempts at that price. Allowing three attempts for each finished shot gives you six shots, or 30 seconds of footage before trimming.",
              "Your total changes with the model, length and settings. For a project with several scenes, [estimate the cost of drafts and final takes](/blog/ai-video-generation-cost) separately. Include any extra input charges shown in the studio.",
            ]} />
          </Section>

          <Section split id="faq" title="Frequently asked questions">
            <FaqList faqs={FAQS} />
          </Section>
        </div>
      </main>
      <SiteFooter wide className="pb-12" />
    </>
  );
}
