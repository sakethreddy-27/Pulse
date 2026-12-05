"use client";

import { CONCEPT_CARD } from "@/lib/conceptCard";

interface ConceptCardPanelProps {
  highlightFoundIndex?: boolean;
}

export function ConceptCardPanel({
  highlightFoundIndex = false,
}: ConceptCardPanelProps) {
  return (
    <aside
      aria-labelledby="problem-title"
      className="shrink-0 overflow-y-auto overscroll-contain rounded-[14px] border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-5 lg:h-full"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h1
          id="problem-title"
          className="text-lg font-semibold text-[var(--ink)] sm:text-xl"
          style={{ fontFamily: "var(--serif)" }}
        >
          Binary search on a sorted array
        </h1>
        <span className="shrink-0 rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[14px] font-medium text-[var(--accent)]">
          target {CONCEPT_CARD.practiceProblem.target}
        </span>
      </div>

      <p className="mt-2 text-sm font-normal text-[var(--ink-soft)]">
        Explain each iteration to find target 31, including bounds, midpoints, and elements inspected.
      </p>

      <div className="mt-4 pb-5" aria-label="Sorted array">
        <div
          className="grid grid-cols-9 gap-1.5"
          role="table"
          aria-label="Sorted array values and 0-based indices"
        >
          {CONCEPT_CARD.practiceProblem.array.map((value, index) => {
            const isFound = highlightFoundIndex && index === 5;
            return (
              <div
                key={index}
                role="cell"
                className={`relative grid aspect-[5/4] place-items-center rounded-[10px] font-mono text-[14px] font-medium transition-colors sm:text-base ${
                  isFound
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

      <div className="mt-2 hidden border-t border-[var(--rule)] pt-4 lg:block">
        <div className="mb-2 text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
          Required in your trace
        </div>
        <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--ink-soft)]">
          {CONCEPT_CARD.requiredItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
