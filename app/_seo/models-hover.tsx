"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function ModelsHover({ children }: { children: ReactNode }) {
  const closeTimer = useRef<number | undefined>(undefined);
  const hovered = useRef(false);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  return (
    <div
      className="relative has-[:popover-open]:after:absolute has-[:popover-open]:after:inset-x-0 has-[:popover-open]:after:top-full has-[:popover-open]:after:h-5"
      onPointerEnter={event => {
        if (event.pointerType !== "mouse") return;
        window.clearTimeout(closeTimer.current);
        const panel = event.currentTarget.querySelector<HTMLElement>("[popover]");
        if (panel && !panel.matches(":popover-open")) {
          panel.showPopover();
          hovered.current = true;
        }
      }}
      onPointerLeave={event => {
        if (event.pointerType !== "mouse") return;
        const panel = event.currentTarget.querySelector<HTMLElement>("[popover]");
        closeTimer.current = window.setTimeout(() => {
          if (!panel?.matches(":focus-within")) panel?.hidePopover();
          hovered.current = false;
        }, 180);
      }}
      onClick={event => {
        // A mouse click following hover should leave the already-open list visible.
        if (hovered.current && event.detail && (event.target as Element).closest("button") &&
          event.currentTarget.querySelector(":popover-open")) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </div>
  );
}
