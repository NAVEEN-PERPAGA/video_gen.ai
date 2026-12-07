"use client";

import { createContext, useContext, useEffect, useState, useTransition, type ReactNode } from "react";
import { deleteExploreVideo, isSiteAdmin } from "@/app/admin/upload/actions";
import { TrashIcon } from "@/app/generate/icons";

const AdminContext = createContext(false);

/**
 * Asks once, after load, whether the viewer is a site admin. The page itself
 * stays static and cached for everyone; only admins see the extra controls.
 */
export function ExploreAdminProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let cancelled = false;
    isSiteAdmin().then((yes) => !cancelled && setAdmin(yes));
    return () => {
      cancelled = true;
    };
  }, []);
  return <AdminContext.Provider value={admin}>{children}</AdminContext.Provider>;
}

/**
 * Delete (database row and R2 file) for site admins, as a red icon button over a
 * gallery card's top-left corner, shown on hover; nothing for everyone else.
 */
export function AdminDeleteVideo({ videoId, title }: { videoId: number; title: string }) {
  const admin = useContext(AdminContext);
  const [pending, startTransition] = useTransition();
  if (!admin) return null;

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Delete “${title}” from Explore? This also deletes the file.`)) return;
        startTransition(async () => {
          const result = await deleteExploreVideo(videoId);
          if (!result.ok) alert(result.error);
        });
      }}
      aria-label={pending ? `Deleting “${title}”` : `Delete “${title}”`}
      title={pending ? "Deleting…" : "Delete"}
      className="absolute top-2 left-2 z-20 flex size-8 cursor-pointer items-center justify-center rounded-full bg-red-600/90 text-white opacity-0 shadow-sm backdrop-blur transition duration-200 outline-none group-hover/card:-translate-y-1 group-hover/card:opacity-100 hover:bg-red-600 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-wait disabled:opacity-100"
    >
      {pending ? (
        <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      ) : (
        <TrashIcon className="size-4" />
      )}
    </button>
  );
}
