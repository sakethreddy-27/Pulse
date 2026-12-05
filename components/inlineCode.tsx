"use client";

import type { ReactNode } from "react";

const INLINE_CODE_REGEX =
  /(`[^`]+`|mid\s*=\s*floor\(\([^)]+\)\s*\/\s*2\)|floor\(\([^)]+\)\s*\/\s*2\)|array\[[^\]]+\]|(?:low|high|mid)\s*=\s*(?:mid\s*[+-]\s*1|[^\s.,;)]+)|O\([^)]+\)|\[\d+(?:,\s*\d+)+\])/g;

/** Renders text with normalized arrows and inline monospace code spans. */
export function renderWithInlineCode(text: string): ReactNode[] {
  const normalized = text.replace(/->/g, "→");
  const parts = normalized.split(INLINE_CODE_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (INLINE_CODE_REGEX.test(part)) {
      INLINE_CODE_REGEX.lastIndex = 0;
      const cleaned =
        part.startsWith("`") && part.endsWith("`") ? part.slice(1, -1) : part;
      return (
        <code
          key={idx}
          className="rounded bg-[var(--paper)] px-1 py-0.5 font-mono text-[14px] font-normal text-[var(--ink)]"
        >
          {cleaned}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}
