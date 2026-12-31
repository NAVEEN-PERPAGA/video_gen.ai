import { Clause, CompanyPage, companyMetadata } from "@/app/_seo/company-page";
import { JsonLd } from "@/app/_seo/json-ld";
import { absoluteUrl, COMPANY, SITE_NAME } from "@/lib/site";

export const metadata = companyMetadata(
  "/about",
  "About Us",
  `${SITE_NAME} is a browser studio that puts the best AI video models side by side, with the price of every clip shown before you make it.`,
);


export default function AboutPage() {
  return (
    <CompanyPage
      title={`About ${SITE_NAME}`}
      intro={`${SITE_NAME} is an AI video studio that runs in your browser. We put the leading video models behind one prompt box, so you can turn an idea, a photo or a song into video, try it on a few models, and keep the shot you love. Then you can cut it together and export it, all in the same tab.`}
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          url: absoluteUrl("/"),
          email: COMPANY.supportEmail,
        }}
      />
      <Clause
        title="Why we built it"
        paragraphs={[
          "AI video moves fast. A new model takes the lead every few months, and each one has its own strengths: one holds a character steady across a long scene, another nails camera motion, another renders in 4K. Yet most tools lock you into a single model and a monthly subscription.",
          "That felt backwards to us. If you're making something, you should be able to use whichever model gets the shot right, and only pay for what you actually make. So we built the studio we wanted: every serious model in one place, an honest price on every clip, and no credits that vanish at the end of the month.",
        ]}
      />
      <Clause
        title="What you get"
        bullets={[
          "The leading models in one place: Seedance, Kling, Wan, LTX, MiniMax, Gemini Omni Flash, FLUX, Grok and more. Send one prompt to up to four at once.",
          "Every way to start: [text to video](/text-to-video), [image to video](/image-to-video), audio-driven [music videos](/ai-music-video-generator), plus an [AI video editor](/ai-video-editor) and [extender](/ai-video-extender).",
          "A [timeline editor](/edit) to cut your clips together, add captions and music, and export an MP4.",
          "Upfront pricing: the estimated cost of every clip is shown before you generate it. You only pay for successful generations.",
          "Workspaces, so teams and clients can keep projects organised and shared.",
        ]}
      />
      <Clause
        title="How to compare models in the studio"
        paragraphs={[
          "Start with the part of your project that has to work. For a product demo, that could be the moment a hand picks up a bottle. Choose models that accept your photo in the [model directory](/models), give each the same brief and compare how the label looks as the bottle turns.",
          "Our [video guides](/blog) include prompts you can try on your own material. You can also [browse example videos](/explore) to see how a written direction translates into a moving shot.",
        ]}
      />
      <Clause
        title="What we care about"
        bullets={[
          "Being transparent. You should know what a video costs and which model made it.",
          "Staying model-neutral. We add new models as they come out and let the results speak for themselves.",
          "Creating responsibly. AI video is powerful, so we don't allow deceptive deepfakes, non-consensual content or impersonation. Read our [Acceptable Use Policy](/acceptable-use).",
          "Respecting your work. Your prompts and videos belong to you, and we don't use them to train AI models. See our [Privacy Policy](/privacy).",
        ]}
      />
      <Clause
        title="Say hello"
        paragraphs={[
          `We genuinely like hearing from the people who use the studio, whether it's a bug, a feature you wish we had, or a video you're proud of. Email [${COMPANY.supportEmail}](mailto:${COMPANY.supportEmail}) or visit our [contact page](/contact).`,
        ]}
      />
    </CompanyPage>
  );
}
