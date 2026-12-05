"use client";

import { useState } from "react";
import { CONCEPT_CARD } from "@/lib/conceptCard";
import type { RunState } from "@/lib/types";

interface ConceptCardPanelProps {
  runState: RunState;
}

export function ConceptCardPanel({ runState }: ConceptCardPanelProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const isCompleted = runState.status === "COMPLETED";

  return (
    <section
      aria-labelledby="problem-title"
      className="relative shrink-0 rounded-[14px] border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-6 lg:flex lg:h-full lg:flex-col lg:overflow-y-auto"
    >
      {/* Top row: Title + neutral target chip + mobile collapse toggle */}
      <div className="flex items-baseline justify-between gap-3">
        <h1
          id="problem-title"
          className="text-lg font-semibold text-[var(--ink)] sm:text-xl"
          style={{ fontFamily: "var(--serif)" }}
        >
          Binary search on a sorted array
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-md border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-0.5 font-mono text-[14px] font-medium text-[var(--ink)]">
            target {CONCEPT_CARD.practiceProblem.target}
          </span>
          <button
            type="button"
            aria-expanded={mobileExpanded}
            aria-controls="mobile-question-details"
            onClick={() => setMobileExpanded((prev) => !prev)}
            className="cursor-pointer rounded-md border border-[var(--rule)] bg-[var(--paper)] px-2 py-0.5 text-xs font-medium text-[var(--ink-soft)] lg:hidden"
          >
            {mobileExpanded ? "Hide" : "Details"}
          </button>
        </div>
      </div>

      {/* Desktop one-line description */}
      <p className="mt-2 hidden text-[15px] font-normal leading-[1.6] text-[var(--ink-soft)] lg:block lg:truncate">
        Explain each iteration to find target 31, including bounds, midpoints, and elements inspected.
      </p>

      {/* Array row (target cell is the only element with --accent) */}
      <div className="mt-4 pb-5" aria-label="Sorted array">
        <div
          className="grid grid-cols-9 gap-1.5"
          role="table"
          aria-label="Sorted array values and 0-based indices"
        >
          {CONCEPT_CARD.practiceProblem.array.map((value, index) => {
            const isTargetCell = index === 5;
            return (
              <div
                key={index}
                role="cell"
                className={`relative grid aspect-[5/4] place-items-center rounded-[10px] font-mono text-[14px] font-medium ${
                  isTargetCell
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--range)] text-[var(--ink)]"
                }`}
              >
                <span>{value}</span>
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono text-[12px] font-normal text-[var(--ink-soft)]">
                  {index}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Desktop body: "What to include" during run, or "Your result" when completed */}
      <div className="mt-6 hidden border-t border-[var(--rule)] pt-4 lg:block">
        {isCompleted && runState.summary ? (
          <div className="space-y-3">
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
              Your result
            </div>
            <div className="text-base font-semibold text-[var(--ink)]">
              {runState.summary.label}
            </div>
            <p className="text-[15px] font-normal leading-[1.6] text-[var(--ink-soft)] sm:text-base">
              Completed in {runState.turnCount} of {runState.maxTurns} turns with{" "}
              {runState.hintsUsed} {runState.hintsUsed === 1 ? "hint" : "hints"}{" "}
              used.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
              What to include
            </div>
            <ol className="list-decimal space-y-2 pl-5 text-[15px] font-normal leading-[1.6] text-[var(--ink-soft)] sm:text-base">
              {CONCEPT_CARD.requiredItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Mobile collapsible overlay details (expands without moving the thread below) */}
      {mobileExpanded && (
        <div
          id="mobile-question-details"
          className="absolute top-full right-0 left-0 z-20 mt-2 rounded-[14px] border border-[var(--rule)] bg-[var(--card)] p-4 shadow-md lg:hidden"
        >
          <p className="text-[15px] font-normal leading-[1.6] text-[var(--ink-soft)]">
            Explain each iteration to find target 31, including bounds, midpoints, and elements inspected.
          </p>
          {isCompleted && runState.summary ? (
            <div className="mt-4 border-t border-[var(--rule)] pt-3">
              <div className="text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
                Your result
              </div>
              <p className="mt-1 text-[15px] font-semibold text-[var(--ink)]">
                {runState.summary.label}
              </p>
            </div>
          ) : (
            <div className="mt-4 border-t border-[var(--rule)] pt-3">
              <div className="mb-2 text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
                What to include
              </div>
              <ol className="list-decimal space-y-1.5 pl-4 text-[15px] font-normal leading-[1.6] text-[var(--ink-soft)]">
                {CONCEPT_CARD.requiredItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
