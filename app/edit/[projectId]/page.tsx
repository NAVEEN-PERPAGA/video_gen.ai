import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getProject, resolveSources } from "@/app/edit/actions";
import { apiFetchAll } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { Editor, type EditorWorkspace } from "./editor";

export const metadata: Metadata = {
  title: "Video editor",
  robots: { index: false, follow: false },
};

/**
 * The video editor for one of the user's projects. Projects belong to the
 * user, not a workspace: the media panel browses any of their workspaces
 * (starting with ?workspace=<id> when a link names one, e.g. from the
 * studio), and each export picks the workspace it's saved to. The media the
 * timeline uses is resolved to fresh URLs here, so the preview can start
 * right away.
 */
export default async function EditorPage({ params, searchParams }: PageProps<"/edit/[projectId]">) {
  const [{ projectId }, { workspace }] = await Promise.all([params, searchParams]);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect(`/login?next=${encodeURIComponent(`/edit/${projectId}`)}`);

  const id = Number(projectId);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const [project, workspaces] = await Promise.all([
    getProject(id),
    apiFetchAll<EditorWorkspace>("/workspaces").then((list) => list.map(({ id, name }) => ({ id, name }))),
  ]);
  if (!project) notFound();

  const media = [...project.timeline.clips.map((c) => c.media), ...project.timeline.audio.map((a) => a.media)];
  const sources = await resolveSources(media);
  const hint = workspaces.find((ws) => String(ws.id) === workspace);

  // Keyed: opening another project starts the editor from scratch.
  return (
    <Editor
      key={project.id}
      project={project}
      initialSources={sources}
      workspaces={workspaces}
      initialWorkspaceId={(hint ?? workspaces[0])?.id ?? null}
    />
  );
}
