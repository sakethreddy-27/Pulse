"use client";

import { renderWithInlineCode } from "./inlineCode";
import type { UnderstandingSummary } from "@/lib/types";

function splitEvidenceSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
}

/** Renders the end-of-run Understanding Summary and personalized next step inside the thread. */
export function SummaryFeedback({ summary }: { summary: UnderstandingSummary }) {
  return (
    <div className="space-y-6">
      <div className="border-l-2 border-[var(--rule)] pl-4">
        <div className="mb-2 inline-flex items-center rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[#9a3412]">
          {summary.label}
        </div>
        <div className="mb-1 text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
          {summary.label === "Getting Started"
            ? "Where to focus"
            : "What you got right"}
        </div>
        <ul className="max-w-[65ch] list-disc space-y-1.5 pl-5 text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
          {splitEvidenceSentences(summary.evidenceExplanation).map((line, i) => (
            <li key={i}>{renderWithInlineCode(line)}</li>
          ))}
        </ul>
      </div>

      <div className="border-l-2 border-[var(--rule)] pl-4">
        <div className="mb-1 text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
          Next step
        </div>
        <p className="max-w-[65ch] text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
          {renderWithInlineCode(summary.recommendedNextStep)}
        </p>
      </div>

      <p className="text-xs font-medium text-[var(--ink-soft)]">
        This run is complete.
      </p>
    </div>
  );
}
