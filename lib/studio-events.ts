"use client";

import type { Generation } from "@/app/generate/actions";

/**
 * How the studio and the workspaces sidebar talk: they're separate client trees
 * (the sidebar sits outside the studio), so they use window events.
 *
 * - The studio publishes its workspace's generations whenever they change, so the
 *   sidebar's list for that workspace shows new and finished generations live.
 * - The sidebar asks the studio to open one of its workspace's generations in the viewer.
 * - The sidebar asks the studio to load its next page, since the studio holds
 *   the selected workspace's list (and its gallery may be hidden).
 */

const GENERATIONS_EVENT = "studio:generations";
const OPEN_EVENT = "studio:open-generation";
const LOAD_MORE_EVENT = "studio:load-more-generations";

/** One workspace's generations, as the studio has them loaded (newest first). */
export interface StudioGenerations {
  workspaceId: number;
  generations: Generation[];
  /** Whether older generations are still to load (see {@link requestLoadMoreGenerations}). */
  hasMore: boolean;
}

/** The last list published, for a sidebar list that subscribes after it went out. */
let latest: StudioGenerations | null = null;

export function publishGenerations(value: StudioGenerations) {
  latest = value;
  window.dispatchEvent(new CustomEvent<StudioGenerations>(GENERATIONS_EVENT, { detail: value }));
}

/** Calls `listener` with the last published list (if any) and every later one. Returns the unsubscribe. */
export function subscribeGenerations(listener: (value: StudioGenerations) => void) {
  if (latest) listener(latest);
  const onEvent = (e: Event) => listener((e as CustomEvent<StudioGenerations>).detail);
  window.addEventListener(GENERATIONS_EVENT, onEvent);
  return () => window.removeEventListener(GENERATIONS_EVENT, onEvent);
}

/** Asks the studio showing `workspaceId` to open a generation in its viewer. */
export function requestOpenGeneration(workspaceId: number, generationId: number) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { workspaceId, generationId } }));
}

/** Asks the studio showing `workspaceId` to load its next page of generations. */
export function requestLoadMoreGenerations(workspaceId: number) {
  window.dispatchEvent(new CustomEvent(LOAD_MORE_EVENT, { detail: { workspaceId } }));
}

/** Hears {@link requestLoadMoreGenerations}. Returns the unsubscribe. */
export function onLoadMoreGenerations(listener: (request: { workspaceId: number }) => void) {
  const onEvent = (e: Event) => listener((e as CustomEvent<{ workspaceId: number }>).detail);
  window.addEventListener(LOAD_MORE_EVENT, onEvent);
  return () => window.removeEventListener(LOAD_MORE_EVENT, onEvent);
}

/** Hears {@link requestOpenGeneration}. Returns the unsubscribe. */
export function onOpenGeneration(listener: (request: { workspaceId: number; generationId: number }) => void) {
  const onEvent = (e: Event) => listener((e as CustomEvent<{ workspaceId: number; generationId: number }>).detail);
  window.addEventListener(OPEN_EVENT, onEvent);
  return () => window.removeEventListener(OPEN_EVENT, onEvent);
}
