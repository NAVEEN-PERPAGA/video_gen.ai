import Image from "next/image";
import { toolMetadata } from "@/app/_seo/tool-page";
import { GuideSection, ToolShowcase } from "@/app/_seo/tool-showcase";
import { textToVideo } from "@/app/_seo/tools";
import {
  ArrowUpIcon, AspectIcon, CameraIcon, FilmIcon, LayersIcon, PencilIcon, PlayIcon, SparklesIcon,
} from "@/app/generate/icons";
import bridge from "./bridge.webp";
import canal from "./canal.webp";
import { ScenePreview } from "./scene-preview";
import wheel from "./wheel.webp";

export const metadata = toolMetadata(textToVideo);

export default function Page() {
  return (
    <ToolShowcase
      tool={textToVideo}
      preview={<ScenePreview />}
      stepIcons={[PencilIcon, AspectIcon, SparklesIcon]}
      useCaseIcons={[PlayIcon, LayersIcon, CameraIcon, FilmIcon]}
    >
      {textToVideo.sections.map((section, index) => (
        <GuideSection key={section.title} section={section}>
          {index === 0 && <Storyboard />}
        </GuideSection>
      ))}
    </ToolShowcase>
  );
}

const shots = [
  {
    title: "Wide shot",
    image: bridge,
    prompt: "At dusk in Amsterdam, a red-haired cyclist in a yellow rain jacket crosses a canal bridge from left to right. Hold the camera still as the bridge lights ripple in the water.",
  },
  {
    title: "Close-up",
    image: wheel,
    prompt: "Track the front wheel of a red-haired cyclist in a yellow rain jacket at street level. The tyre hits a puddle and sends a fan of water through the golden light of a streetlamp.",
  },
  {
    title: "Reaction shot",
    image: canal,
    prompt: "Ride alongside a red-haired cyclist in a yellow rain jacket on an Amsterdam canal at dusk. As the spray reaches her face, she breaks into a smile. Keep her eyes in focus.",
  },
];

function Storyboard() {
  return (
    <form action="/generate" method="get" className="col-span-full mt-3" aria-label="Cyclist storyboard prompts">
      <input type="hidden" name="tool" value={textToVideo.path.slice(1)} />
      <ol className="grid gap-7 md:grid-cols-3 md:gap-5 lg:gap-7">
        {shots.map(({ title, image, prompt }, index) => (
          <li key={title} className="flex flex-col">
            <div className="relative aspect-[2/1] overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">
              <Image
                src={image}
                alt=""
                fill
                className="object-cover object-top"
                sizes="(min-width: 1440px) 408px, (min-width: 768px) 30vw, 94vw"
              />
              <span aria-hidden="true" className="absolute top-3 left-3 rounded-md bg-black/65 px-2 py-1 font-mono text-xs text-white">
                0{index + 1}
              </span>
            </div>
            <h3>{title}</h3>
            <p className="mb-2">{prompt}</p>
            <button
              type="submit"
              name="prompt"
              value={prompt}
              className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start rounded text-sm font-semibold text-indigo-700 underline-offset-4 hover:underline dark:text-indigo-300"
            >
              Try in studio<span className="sr-only"> ({title})</span>
              <ArrowUpIcon className="size-4 rotate-45" />
            </button>
          </li>
        ))}
      </ol>
    </form>
  );
}
