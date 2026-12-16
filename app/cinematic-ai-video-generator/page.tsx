import { ToolPage, toolMetadata } from "@/app/_seo/tool-page";
import { workflows } from "@/app/_seo/tools";

const tool = workflows.find(t => t.path === "/cinematic-ai-video-generator")!;
export const metadata = toolMetadata(tool);

export default function Page() {
  return <ToolPage tool={tool} />;
}
