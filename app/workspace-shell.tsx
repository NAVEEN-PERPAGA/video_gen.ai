import { cookies } from "next/headers";
import Link from "next/link";
import { getAvailableCredits } from "@/app/billing/actions";
import { CreditsBadge } from "@/app/credits-badge";
import { getComposerSetup, listGenerations } from "@/app/generate/actions";
import { Studio } from "@/app/generate/studio";
import type { ComposerPreset } from "@/app/generate/video-composer";
import { GoogleSignInButton } from "@/app/google-sign-in-button";
import { SiteLogo } from "@/app/site-logo";
import { UserMenu } from "@/app/user-menu";
import {
  SIDEBAR_COLLAPSED_COOKIE,
  SidebarProvider,
  SidebarToggle,
  type WorkspaceRole,
  WorkspaceSidebar,
} from "@/app/workspace-sidebar";
import { apiFetchAll } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

const SITE_NAV = [
  { href: "/text-to-video", label: "Text to Video" },
  { href: "/image-to-video", label: "Image to Video" },
  { href: "/explore", label: "Explore" },
  { href: "/models", label: "Models" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Guides" },
];

interface Workspace {
  id: number;
  name: string;
  createdAt: string;
  role: WorkspaceRole;
}

/**
 * The studio (/generate): header, the sidebar of workspaces (signed in), the
 * selected workspace's generations with the composer (no site footer). `path` is the
 * page's own URL and `query` the parameters to come back to after signing in
 * (e.g. the tool preset). Switching workspaces drops them, so the composer
 * opens with that workspace's own setup.
 */
export async function WorkspaceShell({
  path,
  query = {},
  searchParams,
  preset,
}: {
  path: string;
  query?: Record<string, string>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
  preset?: ComposerPreset;
}) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  // Signed-out visitors get the studio too, so they can see what they could make.
  const signedIn = Boolean(auth?.claims);
  const email = auth?.claims.email;
  // Google (and most OAuth providers) put the profile photo and name in user_metadata.
  const meta = auth?.claims.user_metadata;
  const avatarUrl: string | undefined = meta?.avatar_url ?? meta?.picture;
  const displayName: string | undefined = meta?.full_name ?? meta?.name;

  let workspaces: Workspace[] = [];
  let apiError: string | null = null;
  let credits: number | null = null;
  if (signedIn) {
    try {
      [workspaces, credits] = await Promise.all([apiFetchAll<Workspace>("/workspaces"), getAvailableCredits()]);
    } catch (err) {
      apiError = err instanceof Error ? err.message : String(err);
    }
  }
  // Newest first, so a just-created workspace sits right under the + button.
  workspaces.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id);

  // Videos are generated in the workspace picked in the sidebar (?workspace=<id>), else the first one.
  // ?open=<id>: a generation to open in the viewer (the sidebar links other workspaces' generations so).
  const { workspace, open } = await searchParams;
  const active = workspaces.find((ws) => String(ws.id) === workspace) ?? workspaces[0];
  // Signed in with workspaces loaded (even none yet: the sidebar is where they're created).
  const sidebar = signedIn && !apiError;
  const sidebarCollapsed = (await cookies()).get(SIDEBAR_COLLAPSED_COOKIE)?.value === "1";
  const [generations, composerSetup] = active
    ? await Promise.all([listGenerations(active.id), getComposerSetup(active.id)])
    : [null, null];

  return (
    <SidebarProvider enabled={sidebar} initialCollapsed={sidebarCollapsed}>
      <header className="sticky top-0 z-10 bg-background">
        <div className="flex h-11 items-center gap-3 px-4">
          {sidebar && <SidebarToggle />}
          <SiteLogo className="text-sm font-semibold tracking-tight" />
          <div className="flex-1" />
          {/* Signed out, the header links the main pages instead of workspaces. */}
          {!signedIn && (
            <nav aria-label="Site" className="hidden items-center gap-1 sm:flex">
              {SITE_NAV.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={l.href === path ? "page" : undefined}
                  className="flex h-8 items-center rounded-md px-3 text-sm font-medium text-zinc-600 transition hover:text-foreground aria-[current=page]:text-foreground dark:text-zinc-400"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          )}

          {signedIn ? (
            <>
              <Link
                href={active ? { pathname: "/edit", query: { workspace: active.id } } : "/edit"}
                className="hidden h-8 shrink-0 items-center rounded-md px-3 text-sm font-medium text-zinc-600 transition hover:bg-black/[0.04] hover:text-foreground sm:flex dark:text-zinc-400 dark:hover:bg-white/[0.06]"
              >
                Editor
              </Link>
              <CreditsBadge initial={credits} />
              <UserMenu email={email} displayName={displayName} avatarUrl={avatarUrl} />
            </>
          ) : (
            <GoogleSignInButton next={Object.keys(query).length ? `${path}?${new URLSearchParams(query)}` : path} />
          )}
        </div>
      </header>

      {sidebar && (
        <WorkspaceSidebar
          workspaces={workspaces.map(({ id, name, role }) => ({ id, name, role }))}
          activeId={active?.id ?? null}
          path={path}
        />
      )}

      {/*
        No site footer here. The composer is pinned to the bottom of the window, so pb-80 leaves room for it.
        Nearly full width, so the gallery fits more cards in a row; capped only on very wide screens.
      */}
      {/* Beside the sidebar from md up (--sidebar-w is set by SidebarProvider). */}
      <div className="flex flex-1 flex-col pl-[var(--sidebar-w,0px)] transition-[padding] duration-200">
        <main className="mx-auto flex w-full max-w-[1920px] flex-1 flex-col gap-8 px-3 pt-4 pb-80 sm:px-4">
          <h1 className="sr-only">Studio</h1>
          {!signedIn ? null : apiError ? (
            <p className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
              Could not load your workspaces: {apiError}
            </p>
          ) : (
            workspaces.length === 0 && (
              <p className="rounded-lg border border-dashed border-black/15 p-10 text-center text-sm text-zinc-600 dark:border-white/20 dark:text-zinc-400">
                You don&apos;t belong to any workspaces yet. Create one with the{" "}
                <span className="font-medium">+</span> button in the workspaces sidebar.
              </p>
            )
          )}

          {/* Keyed so switching workspaces starts from that workspace's first page. */}
          <Studio
            key={active?.id ?? "none"}
            workspaceId={active?.id ?? null}
            initial={generations}
            signedIn={signedIn}
            preset={preset}
            setup={composerSetup}
            openGenerationId={typeof open === "string" && /^\d+$/.test(open) ? Number(open) : null}
          />
        </main>
      </div>
    </SidebarProvider>
  );
}
