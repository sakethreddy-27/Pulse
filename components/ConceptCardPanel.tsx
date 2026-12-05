"use client";

import { useEffect, useState } from "react";
import { ArrayStrip } from "./ArrayStrip";
import { CONCEPT_CARD, REFERENCE_VALUES } from "@/lib/conceptCard";

interface ConceptCardPanelProps {
  highlightFoundIndex?: boolean;
  dockedLeft?: boolean;
  onToggleLayout?: () => void;
}

/** Renders the Binary Search Concept Card in either State 1 (top) or State 2 (left). */
export function ConceptCardPanel({
  highlightFoundIndex = false,
  dockedLeft = false,
  onToggleLayout,
}: ConceptCardPanelProps) {
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  useEffect(() => {
    if (!mobileDetailsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileDetailsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileDetailsOpen]);

  return (
    <aside
      aria-labelledby="problem-title"
      style={{ viewTransitionName: "question-card" }}
      className={`shrink-0 overflow-y-auto overscroll-contain transition-[background-color,border-color,padding,border-radius] duration-300 ease-out ${
        dockedLeft
          ? "rounded-[14px] border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-5 lg:h-full"
          : "border-b border-[var(--rule)] bg-[var(--paper)] pt-4 pb-5"
      }`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h1
          id="problem-title"
          className={`font-semibold text-[var(--ink)] ${
            dockedLeft ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"
          }`}
          style={{ fontFamily: "var(--serif)" }}
        >
          Binary search on a sorted array
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[14px] font-medium text-[#9a3412]">
            target {REFERENCE_VALUES.target}
          </span>
          {onToggleLayout && (
            <button
              type="button"
              onClick={onToggleLayout}
              aria-label={
                dockedLeft
                  ? "Move question to top"
                  : "Move question to left column"
              }
              className="hidden min-h-[44px] min-w-[44px] cursor-pointer rounded-md border border-[var(--rule)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--ink-soft)] transition hover:border-[var(--ink)] hover:text-[var(--ink)] lg:inline-flex lg:items-center"
            >
              {dockedLeft ? "Move to top" : "Dock left"}
            </button>
          )}
          <button
            type="button"
            aria-expanded={mobileDetailsOpen}
            aria-controls="trace-requirements"
            onClick={() => setMobileDetailsOpen((prev) => !prev)}
            className="min-h-[44px] min-w-[44px] cursor-pointer rounded-md border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs font-medium text-[var(--ink)] lg:hidden"
          >
            {mobileDetailsOpen ? "Hide" : "Details"}
          </button>
        </div>
      </div>

      <p
        className={`mt-2 text-sm font-normal text-[var(--ink-soft)] ${
          dockedLeft ? "" : "sm:truncate"
        }`}
      >
        Explain each iteration to find target {REFERENCE_VALUES.target}, including bounds, midpoints, and elements inspected.
      </p>

      <div className="mt-4">
        <ArrayStrip
          highlightTarget={highlightFoundIndex}
          ariaLabel="Sorted array values and 0-based indices"
        />
      </div>

      <div
        id="trace-requirements"
        className={`mt-2 border-t border-[var(--rule)] pt-4 ${
          mobileDetailsOpen ? "block" : dockedLeft ? "hidden lg:block" : "hidden"
        }`}
      >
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
