"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@/app/generate/icons";

/** Copies `text` to the clipboard, then shows "Copied" for a moment. Styled for the dark viewers. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  // Which text was copied, so moving to another item drops the old "Copied".
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copied = copiedText === text;

  useEffect(() => {
    if (copiedText === null) return;
    const t = setTimeout(() => setCopiedText(null), 2000);
    return () => clearTimeout(t);
  }, [copiedText]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
    } catch {
      // Clipboard blocked (insecure origin or denied permission): nothing to show.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : label}
      title={label}
      className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-zinc-400 transition hover:bg-white/10 hover:text-white"
    >
      {copied ? <CheckIcon className="size-3.5 text-emerald-400" /> : <CopyIcon className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
