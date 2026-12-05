"use client";

import { CONCEPT_CARD } from "@/lib/conceptCard";

interface ConceptCardPanelProps {
  highlightFoundIndex?: boolean;
}

export function ConceptCardPanel({
  highlightFoundIndex = false,
}: ConceptCardPanelProps) {
  return (
    <section
      aria-labelledby="problem-title"
      className="sticky top-14 z-10 border-b border-[var(--rule)] bg-[var(--paper)] pt-4 pb-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1
          id="problem-title"
          className="text-lg font-semibold text-[var(--ink)] sm:text-xl"
          style={{ fontFamily: "var(--serif)" }}
        >
          Binary search on a sorted array
        </h1>
        <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-sm text-[var(--accent)]">
          target <strong>{CONCEPT_CARD.practiceProblem.target}</strong>
        </span>
      </div>

      <p className="mt-1 text-sm text-[var(--ink-soft)]">
        Explain each iteration to find target 31, including bounds, midpoints, and elements inspected.
      </p>

      <div className="mt-3.5 pb-4" aria-label="Sorted array">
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
                className={`relative grid aspect-[5/4] place-items-center rounded-[10px] border text-base font-semibold transition-colors sm:text-lg ${
                  isFound
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-transparent bg-[var(--range)] text-[var(--ink)]"
                }`}
                style={{ fontFamily: "var(--serif)" }}
              >
                <span>{value}</span>
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono text-xs font-normal text-[var(--ink-soft)]">
                  {index}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
