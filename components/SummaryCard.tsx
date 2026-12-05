"use client";

import type { RunState } from "@/lib/types";

interface SummaryCardProps {
  runState: RunState;
  onStartNewRun: () => void;
}

const LABEL_STYLES = {
  "Demonstrated Understanding":
    "bg-emerald-100 text-emerald-900 ring-1 ring-inset ring-emerald-300",
  Developing: "bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300",
  "Getting Started":
    "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-inset ring-[var(--accent)]/30",
} as const;

export function SummaryCard({ runState, onStartNewRun }: SummaryCardProps) {
  if (runState.status !== "COMPLETED" || !runState.summary) {
    return null;
  }

  const { label, evidenceExplanation, recommendedNextStep } = runState.summary;

  return (
    <section
      aria-label="Understanding Summary"
      className="my-3 max-h-[240px] shrink-0 overflow-y-auto rounded-[12px] border border-[var(--rule)] bg-[var(--paper)]/70 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className="text-lg font-semibold text-[var(--ink)]"
          style={{ fontFamily: "var(--serif)" }}
        >
          Understanding Summary
        </h2>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${LABEL_STYLES[label]}`}
        >
          {label}
        </span>
      </div>

      <div className="mt-4 grid gap-3 text-sm text-[var(--ink)]">
        <div className="rounded-[10px] bg-[var(--paper)] px-4 py-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            Evidence
          </div>
          <p className="mt-1 leading-relaxed">{evidenceExplanation}</p>
        </div>

        <div className="rounded-[10px] bg-[var(--paper)] px-4 py-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            Next Step
          </div>
          <p className="mt-1 leading-relaxed">{recommendedNextStep}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4">
        <span className="text-xs text-[var(--ink-soft)]">
          {runState.turnCount} / {runState.maxTurns} turns · {runState.hintsUsed}{" "}
          / {runState.maxHints} hints used
        </span>
        <button
          type="button"
          onClick={onStartNewRun}
          className="cursor-pointer rounded-full border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 text-sm font-medium text-[var(--paper)] transition hover:bg-[#2d3a5c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Start New Run
        </button>
      </div>
    </section>
  );
}
