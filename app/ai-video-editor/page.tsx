import Link from "next/link";
import { toolMetadata } from "@/app/_seo/tool-page";
import { GuideSection, ToolShowcase } from "@/app/_seo/tool-showcase";
import { videoEditor } from "@/app/_seo/tools";
import {
  ArrowUpIcon, CameraIcon, CompareIcon, FilmIcon, ImageIcon, LayersIcon,
  PencilIcon, ScissorsIcon, UploadIcon,
} from "@/app/generate/icons";
import { EditPreview } from "./edit-preview";

export const metadata = toolMetadata(videoEditor);

const stepIcons = [UploadIcon, PencilIcon, CompareIcon];
const useCaseIcons = [CameraIcon, LayersIcon, ImageIcon, FilmIcon];

const editExamples = [
  {
    title: "Replace a grey sky with a sunset",
    prompt: "Put the setting sun low over the ocean on the right. Add a warm reflection to the red car’s rear window. Keep the coastline, road and camera movement unchanged.",
    check: "Watch the window as the car turns. The reflection should move across the glass.",
  },
  {
    title: "Make it snow in a video",
    prompt: "Add light snowfall and a layer of snow on the cliffs beside the road. Keep the asphalt clear, the car red and the sea visible.",
    check: "If the car disappears behind flakes, ask for fine snow in the distance only.",
  },
  {
    title: "Turn live footage into anime",
    prompt: "Draw the coastal drive as a hand-painted anime scene with crisp ink outlines, turquoise water and soft clouds. Follow the original bends in the road and the speed of the car.",
    check: "Look at the wheels and road markings. Their outlines should stay steady as the camera moves.",
  },
  {
    title: "Change the video background",
    prompt: "Replace the shelves behind the baker with pale green tiles. Keep her hands, the mixing bowl and the flour on the counter unchanged. Match the light from the left.",
    check: "Check the gaps between her fingers as she lifts the bowl. The old shelves can show through there.",
  },
  {
    title: "Remove an unwanted object",
    prompt: "Remove the orange cone beside the steps and its shadow. Continue the pattern of the paving stones through that spot. Keep the cyclist passing in front of it.",
    check: "Pause just after the cyclist passes. Look for a returning shadow or a break in the paving.",
  },
  {
    title: "Change the colour of an outfit",
    prompt: "Change only the runner’s blue jacket to forest green. Keep the white zip, reflective stripes and fabric folds. Leave the blue backpack unchanged.",
    check: "Follow the jacket sleeve as it crosses the backpack to catch colour spilling onto the bag.",
  },
];

export default function Page() {
  return (
    <ToolShowcase
      tool={videoEditor}
      preview={<EditPreview />}
      stepIcons={stepIcons}
      useCaseIcons={useCaseIcons}
      placeholder="Describe the change you want. Attach your clip in the studio…"
      promptHint={
        <p className="mt-4 text-[0.8125rem] leading-5 text-pretty text-zinc-600 dark:text-zinc-400">
          <ScissorsIcon className="mr-1.5 inline size-4" />
          Want to cut clips together, add captions or music?{" "}
          <Link href="/edit" className="font-medium whitespace-nowrap text-indigo-700 underline-offset-4 hover:underline dark:text-indigo-300">
            Open the timeline editor
          </Link>.
        </p>
      }
    >
      <PromptExamples />
      {videoEditor.sections.map(section => (
        <GuideSection key={section.title} section={section} />
      ))}
    </ToolShowcase>
  );
}

function PromptExamples() {
  return (
    <section aria-labelledby="editing-prompts" className="border-t border-zinc-200 py-12 dark:border-zinc-800">
      <h2 id="editing-prompts">AI video editing prompts for existing footage</h2>
      <p className="mt-4 max-w-3xl leading-7 text-zinc-700 dark:text-zinc-300">
        Name the part of the shot you want to change, describe the result and say what should stay
        the same. The first three examples follow the coastal drive above. Choose a prompt to open
        it in the studio, then adapt it to your clip before generating.
      </p>
      <form action="/generate" method="get" className="mt-7">
        <input type="hidden" name="tool" value={videoEditor.path.slice(1)} />
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {editExamples.map(({ title, prompt, check }) => (
            <li key={title} className="flex flex-col rounded-2xl border border-zinc-200 px-5 pb-3 dark:border-zinc-800">
              <h3>{title}</h3>
              <blockquote className="mb-4 border-l-2 border-indigo-400 pl-4 leading-7">“{prompt}”</blockquote>
              <p className="mb-3">{check}</p>
              <button
                type="submit"
                name="prompt"
                value={prompt}
                className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start rounded text-sm font-semibold text-indigo-700 underline-offset-4 hover:underline dark:text-indigo-300"
              >
                Use this prompt<span className="sr-only"> — {title}</span>
                <ArrowUpIcon className="size-4 rotate-45" />
              </button>
            </li>
          ))}
        </ul>
      </form>
    </section>
  );
}
