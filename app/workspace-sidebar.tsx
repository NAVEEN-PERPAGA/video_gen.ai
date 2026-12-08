"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { type Generation, listGenerations } from "@/app/generate/actions";
import { AlertIcon } from "@/app/generate/icons";
import { DeleteWorkspaceButton } from "@/app/workspaces/delete-workspace-button";
import { NewWorkspaceButton } from "@/app/workspaces/new-workspace-button";
import { RenameWorkspaceButton } from "@/app/workspaces/rename-workspace-button";
import { getModel } from "@/lib/runware/models";
import {
  requestLoadMoreGenerations,
  requestOpenGeneration,
  type StudioGenerations,
  subscribeGenerations,
} from "@/lib/studio-events";

export type WorkspaceRole = "owner" | "admin" | "member";

/** A workspace as the sidebar lists it. */
export interface SidebarWorkspace {
  id: number;
  name: string;
  role: WorkspaceRole;
}

/**
 * `open`: shown as a drawer (small screens). `collapsed`: narrowed to a rail of
 * workspace tiles (md up, where it's always shown).
 */
const SidebarContext = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
} | null>(null);

function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) throw new Error("Wrap the page in <SidebarProvider>.");
  return context;
}

/** The cookie that remembers a collapsed sidebar, read on the server so the page renders that way. */
export const SIDEBAR_COLLAPSED_COOKIE = "sidebar_collapsed";

/** The sidebar's width from md up, expanded and collapsed. The composer and the page read it as --sidebar-w. */
const SIDEBAR_WIDTH = {
  expanded: "md:[--sidebar-w:16rem]",
  collapsed: "md:[--sidebar-w:4.25rem]",
};

/** Hidden while the sidebar is collapsed (md up only: the drawer always shows everything). */
const hideCollapsed = "md:group-data-[collapsed=true]/sidebar:hidden";
/** The opposite: only on the collapsed rail (md up), hidden in the full list and the drawer. */
const onlyCollapsed = "hidden md:group-data-[collapsed=true]/sidebar:flex";

/**
 * Holds the sidebar's state for the header's toggle and the sidebar itself.
 * `enabled` (signed in, workspaces loaded) sets --sidebar-w from md up, so the page
 * and the pinned composer make room for the sidebar; unset, both span the window.
 * `initialCollapsed` comes from {@link SIDEBAR_COLLAPSED_COOKIE}.
 */
export function SidebarProvider({
  enabled,
  initialCollapsed = false,
  children,
}: {
  enabled: boolean;
  initialCollapsed?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsedState] = useState(initialCollapsed);
  const setCollapsed = useCallback((next: boolean) => {
    setCollapsedState(next);
    // A year; the server reads it on the next visit.
    document.cookie = `${SIDEBAR_COLLAPSED_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  }, []);
  const value = useMemo(() => ({ open, setOpen, collapsed, setCollapsed }), [open, collapsed, setCollapsed]);
  return (
    <SidebarContext value={value}>
      <div className={`flex flex-1 flex-col ${enabled ? SIDEBAR_WIDTH[collapsed ? "collapsed" : "expanded"] : ""}`}>
        {children}
      </div>
    </SidebarContext>
  );
}

/** Opens the sidebar as a drawer on small screens; hidden from md up, where it's always shown. */
export function SidebarToggle() {
  const { open, setOpen } = useSidebar();
  return (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      aria-label={open ? "Close workspaces" : "Open workspaces"}
      aria-expanded={open}
      aria-controls="workspace-sidebar"
      className="-ml-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-600 transition hover:bg-black/[0.06] hover:text-foreground md:hidden dark:text-zinc-400 dark:hover:bg-white/[0.1]"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
        <path d="M2.5 4h11M2.5 8h11M2.5 12h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

/** Tile colours for workspace initials on the collapsed rail, picked by id so each workspace keeps its own. */
const TILE_COLOURS = [
  "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  "bg-violet-500/15 text-violet-700 dark:text-violet-300",
];

/**
 * Every workspace the user belongs to, down the left of the studio: pick one to
 * switch to it, or create one. One at a time expands to list its generations (the
 * selected one starts expanded); picking one opens it in the studio's viewer. The selected workspace offers rename (owners and
 * admins) and delete (owners); the API enforces both too. Pinned from md up, where
 * it collapses to a rail of workspace tiles and expands again; a drawer opened from
 * the header's {@link SidebarToggle} below that.
 * `path` is the page the links stay on, with ?workspace=<id>.
 */
export function WorkspaceSidebar({
  workspaces,
  activeId,
  path,
}: {
  workspaces: SidebarWorkspace[];
  activeId: number | null;
  path: string;
}) {
  const { open, setOpen, collapsed, setCollapsed } = useSidebar();
  const close = useCallback(() => setOpen(false), [setOpen]);
  const router = useRouter();

  /**
   * The one workspace showing its generations, if any: opening another closes
   * it. The selected workspace opens up whenever the selection changes.
   */
  const [expandedId, setExpandedId] = useState<number | null>(activeId);
  const [expandedFor, setExpandedFor] = useState(activeId);
  if (expandedFor !== activeId) {
    setExpandedFor(activeId);
    if (activeId !== null) setExpandedId(activeId);
  }
  const toggle = (id: number) => setExpandedId((current) => (current === id ? null : id));

  /** The selected workspace's studio opens it in place; another workspace's opens there, via ?open=. */
  function pick(workspaceId: number, generation: Generation) {
    close();
    if (workspaceId === activeId) requestOpenGeneration(workspaceId, generation.id);
    else router.push(`${path}?${new URLSearchParams({ workspace: String(workspaceId), open: String(generation.id) })}`);
  }

  // Escape closes the drawer (unless a dialog inside it has focus: it closes itself).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !(e.target instanceof Element && e.target.closest("dialog"))) close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          onClick={close}
          className="fixed inset-x-0 top-11 bottom-0 z-20 bg-black/40 md:hidden"
        />
      )}
      <aside
        id="workspace-sidebar"
        aria-label="Workspaces"
        data-collapsed={collapsed}
        className={`group/sidebar fixed top-11 bottom-0 left-0 z-30 flex w-64 flex-col border-r border-black/5 bg-background transition-[translate,width] duration-200 md:w-[var(--sidebar-w)] md:translate-x-0 dark:border-white/10 ${
          open ? "translate-x-0 shadow-2xl md:shadow-none" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-1.5 md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-2">
          <h2
            className={`${hideCollapsed} flex items-baseline gap-1.5 text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400`}
          >
            Workspaces
            <span className="font-medium tabular-nums opacity-70">{workspaces.length}</span>
          </h2>
          <NewWorkspaceButton />
        </div>

        <nav className="flex-1 overflow-x-hidden overflow-y-auto px-2 pb-4">
          {workspaces.length === 0 ? (
            <p className={`${hideCollapsed} px-2 py-3 text-sm text-zinc-500 dark:text-zinc-400`}>
              No workspaces yet. Create one with the <span className="font-medium">+</span> button.
            </p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {workspaces.map((ws) => {
                const active = ws.id === activeId;
                const isExpanded = expandedId === ws.id;
                return (
                  <li key={ws.id} className="flex flex-col">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => toggle(ws.id)}
                        aria-expanded={isExpanded}
                        aria-controls={`workspace-generations-${ws.id}`}
                        aria-label={`${isExpanded ? "Hide" : "Show"} generations in ${ws.name}`}
                        title={isExpanded ? "Hide generations" : "Show generations"}
                        className={`${hideCollapsed} flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition hover:bg-black/[0.06] hover:text-foreground dark:hover:bg-white/[0.1]`}
                      >
                        <svg
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                          className={`size-3.5 transition-transform duration-150 ${isExpanded ? "rotate-90" : ""}`}
                        >
                          <path
                            d="m6 4 4 4-4 4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <Link
                        href={{ pathname: path, query: { workspace: ws.id } }}
                        aria-current={active ? "page" : undefined}
                        // Collapsed, only the tile shows: the name comes up on hover.
                        title={collapsed ? ws.name : undefined}
                        onClick={close}
                        className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition md:group-data-[collapsed=true]/sidebar:justify-center md:group-data-[collapsed=true]/sidebar:px-1.5 ${
                          active
                            ? "bg-indigo-600/10 text-foreground dark:bg-indigo-500/15"
                            : "text-zinc-600 hover:bg-black/[0.04] hover:text-foreground dark:text-zinc-400 dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        {/* The initial tile is the rail's only label, so it shows there alone. */}
                        <span
                          aria-hidden="true"
                          className={`${onlyCollapsed} size-7 shrink-0 items-center justify-center rounded-lg text-[13px] font-semibold ${
                            active
                              ? "bg-indigo-600 text-white dark:bg-indigo-500"
                              : TILE_COLOURS[ws.id % TILE_COLOURS.length]
                          }`}
                        >
                          {ws.name.trim().charAt(0).toUpperCase() || "#"}
                        </span>
                        <span
                          className={`${hideCollapsed} block min-w-0 flex-1 truncate ${active ? "font-semibold" : "font-medium"}`}
                        >
                          {ws.name}
                        </span>
                      </Link>
                      {/* Only on the selected workspace, so the list stays calm; not on the collapsed rail. */}
                      {active && ws.role !== "member" && (
                        <span className={`${hideCollapsed} contents`}>
                          <RenameWorkspaceButton key={`rename-${ws.id}`} workspaceId={ws.id} name={ws.name} />
                        </span>
                      )}
                      {active && ws.role === "owner" && (
                        <span className={`${hideCollapsed} contents`}>
                          <DeleteWorkspaceButton key={`delete-${ws.id}`} workspaceId={ws.id} name={ws.name} />
                        </span>
                      )}
                    </div>
                    {isExpanded && (
                      <div id={`workspace-generations-${ws.id}`} className={hideCollapsed}>
                        <WorkspaceGenerations
                          workspaceId={ws.id}
                          active={active}
                          onPick={(generation) => pick(ws.id, generation)}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        {/* Collapse / expand: md up only (the drawer closes instead). */}
        <div className="hidden border-t border-black/5 p-2 md:block dark:border-white/10">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed}
            aria-controls="workspace-sidebar"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-zinc-600 transition hover:bg-black/[0.04] hover:text-foreground md:group-data-[collapsed=true]/sidebar:justify-center dark:text-zinc-400 dark:hover:bg-white/[0.06]"
          >
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className={`size-4 shrink-0 transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`}
            >
              <rect x="2" y="2.5" width="12" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M6 2.5v11M10.5 6.5 9 8l1.5 1.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className={hideCollapsed}>Collapse</span>
          </button>
        </div>
      </aside>
    </>
  );
}

/** How many more generations "Show more" reveals. */
const GENERATIONS_STEP = 10;

/** The studio's live list for `workspaceId` (see {@link subscribeGenerations}); null until it publishes one. */
function useStudioGenerations(workspaceId: number) {
  const [live, setLive] = useState<StudioGenerations | null>(null);
  useEffect(
    () =>
      subscribeGenerations((value) => {
        if (value.workspaceId === workspaceId) setLive(value);
      }),
    [workspaceId],
  );
  return live;
}

function promptOf(g: Generation) {
  const { request, project } = g.videoMetadata ?? {};
  return request?.positivePrompt?.trim() || (project ? `Edited video: ${project.name}` : "Untitled");
}

/**
 * A workspace's generations under its row, newest first, a few at a time. The
 * selected workspace's come from its studio, so they follow the gallery live
 * (new ones, finished ones); another workspace's are loaded when it's expanded.
 */
function WorkspaceGenerations({
  workspaceId,
  active,
  onPick,
}: {
  workspaceId: number;
  active: boolean;
  onPick: (generation: Generation) => void;
}) {
  const live = useStudioGenerations(workspaceId);
  const [fetched, setFetched] = useState<{
    generations: Generation[];
    nextCursor: number | null;
  } | null>(null);
  const [error, setError] = useState<string>();
  const [loading, startLoading] = useTransition();
  const [shown, setShown] = useState(GENERATIONS_STEP);

  const load = useCallback(
    (cursor: number | null) =>
      startLoading(async () => {
        const page = await listGenerations(workspaceId, cursor);
        if (page.error !== undefined) {
          setError(page.error);
          return;
        }
        setError(undefined);
        setFetched((current) => ({
          generations: [
            ...(cursor === null ? [] : (current?.generations ?? [])),
            ...page.generations.filter((g) => !current?.generations.some((c) => c.id === g.id) || cursor === null),
          ],
          nextCursor: page.nextCursor,
        }));
      }),
    [workspaceId],
  );

  // Not the selected workspace: load its first page (its studio isn't on screen to publish one).
  useEffect(() => {
    if (!active && !fetched) load(null);
  }, [active, fetched, load]);

  const items = active ? live?.generations : fetched?.generations;
  const hasMore = active ? (live?.hasMore ?? false) : fetched?.nextCursor != null;
  const more = items ? items.length > shown || hasMore : false;

  function showMore() {
    if (!items) return;
    // Past what's loaded: fetch the next page. The selected workspace's studio holds
    // its list, so it's asked to load it (and the new page comes back published).
    if (shown + GENERATIONS_STEP > items.length && hasMore) {
      if (active) requestLoadMoreGenerations(workspaceId);
      else if (fetched?.nextCursor != null) load(fetched.nextCursor);
    }
    setShown((n) => n + GENERATIONS_STEP);
  }

  const note = "px-2 py-1.5 text-xs text-zinc-500 dark:text-zinc-400";
  return (
    <div className="mt-0.5 mb-1.5 ml-3 border-l border-black/10 pl-2 dark:border-white/10">
      {error ? (
        <p className={`${note} text-red-600 dark:text-red-400`}>{error}</p>
      ) : !items ? (
        <p className={note}>Loading…</p>
      ) : items.length === 0 ? (
        <p className={note}>No generations yet.</p>
      ) : (
        <ul className="flex flex-col gap-px">
          {items.slice(0, shown).map((g) => (
            <li key={g.id}>
              <GenerationRow generation={g} onPick={() => onPick(g)} />
            </li>
          ))}
        </ul>
      )}
      {more && !error && (
        <button
          type="button"
          onClick={showMore}
          disabled={loading}
          className="mt-0.5 cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-indigo-600 transition hover:bg-black/[0.04] disabled:cursor-wait disabled:opacity-60 dark:text-indigo-300 dark:hover:bg-white/[0.06]"
        >
          {loading ? "Loading…" : "Show more"}
        </button>
      )}
    </div>
  );
}

/** One generation in a workspace's list: a thumbnail (or its status), the prompt, the model and the date. */
function GenerationRow({ generation: g, onPick }: { generation: Generation; onPick: () => void }) {
  const prompt = promptOf(g);
  const url = (g.mediaType === "image" ? g.imageUrls : g.videoUrls)[0];
  const model = g.model ? (getModel(g.model)?.name ?? g.model) : null;
  const date = new Date(g.createdAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  return (
    <button
      type="button"
      onClick={onPick}
      title={prompt}
      className="flex w-full cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-left transition hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
    >
      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
        {g.status === "processing" ? (
          <span className="size-3.5 animate-spin rounded-full border-2 border-indigo-400/30 border-t-indigo-500" />
        ) : url && g.mediaType === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element -- generated image on our storage
          <img src={url} alt="" loading="lazy" className="size-full object-cover" />
        ) : url ? (
          // The first frame stands in for a thumbnail.
          <video src={`${url}#t=0.1`} muted playsInline preload="metadata" className="size-full object-cover" />
        ) : (
          <AlertIcon className="size-3.5 text-red-500" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs text-zinc-800 dark:text-zinc-200">{prompt}</span>
        <span className="block truncate text-[10px] text-zinc-500 dark:text-zinc-400" suppressHydrationWarning>
          {g.status === "failed" ? "Failed" : model}
          {(g.status === "failed" || model) && " · "}
          {date}
        </span>
      </span>
    </button>
  );
}
