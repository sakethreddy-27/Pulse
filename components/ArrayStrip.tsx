"use client";

import { REFERENCE_VALUES } from "@/lib/conceptCard";

interface ArrayStripProps {
  array?: readonly number[];
  targetIndex?: number;
  highlightTarget?: boolean;
  ariaLabel: string;
  compact?: boolean;
}

/** Renders a 0-indexed array row with per-cell accessible labels and target markers. */
export function ArrayStrip({
  array = REFERENCE_VALUES.array,
  targetIndex = REFERENCE_VALUES.finalIndex,
  highlightTarget = false,
  ariaLabel,
  compact = false,
}: ArrayStripProps) {
  return (
    <div className="pb-5">
      <ul className="grid grid-cols-9 gap-1.5" aria-label={ariaLabel}>
        {array.map((value, index) => {
          const isTarget = index === targetIndex;
          const isHighlighted = highlightTarget && isTarget;
          const cellLabel = isTarget
            ? `Index ${index}, value ${value}, target`
            : `Index ${index}, value ${value}`;

          return (
            <li
              key={index}
              aria-label={cellLabel}
              className={`relative grid aspect-[5/4] place-items-center font-mono text-[14px] font-medium transition-colors ${
                compact ? "rounded-[8px]" : "rounded-[10px] sm:text-base"
              } ${
                isHighlighted
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--range)] text-[var(--ink)]"
              }`}
            >
              <span aria-hidden="true">{value}</span>
              {isTarget && <span className="sr-only">target</span>}
              <span
                aria-hidden="true"
                className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono text-[12px] font-normal text-[var(--ink-soft)]"
              >
                {index}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
