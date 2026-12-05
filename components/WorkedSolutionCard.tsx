"use client";

import { renderWithInlineCode } from "./inlineCode";
import { CONCEPT_CARD } from "@/lib/conceptCard";
import type { ChatMessage } from "@/lib/types";

/** Renders the structured Worked Solution with reference array, iteration table, and stat tiles. */
export function WorkedSolutionCard({ message }: { message: ChatMessage }) {
  const leadText = message.content.split("Worked Solution —")[0]?.trim() || "";
  const { iterations, finalIndex, middleElementsInspected, searchSuccessful } =
    CONCEPT_CARD.referenceSolution;

  return (
    <div className="space-y-6 rounded-[12px] border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-6">
      <div className="space-y-4">
        <h3 className="text-[15px] font-semibold text-[var(--ink)] sm:text-base">
          Worked solution
        </h3>
        {leadText && (
          <p className="max-w-[65ch] text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
            {renderWithInlineCode(leadText)}
          </p>
        )}
        <div className="pb-5">
          <ul
            className="grid grid-cols-9 gap-1.5"
            aria-label="Reference array highlighting target index"
          >
            {CONCEPT_CARD.practiceProblem.array.map((value, index) => {
              const isTarget = index === finalIndex;
              return (
                <li
                  key={index}
                  aria-label={
                    isTarget
                      ? `Index ${index}, value ${value}, target`
                      : `Index ${index}, value ${value}`
                  }
                  className={`relative grid aspect-[5/4] place-items-center rounded-[8px] font-mono text-[14px] font-medium ${
                    isTarget
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--range)] text-[var(--ink)]"
                  }`}
                >
                  <span aria-hidden="true">{value}</span>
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
      </div>

      <div className="hidden sm:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--rule)] text-xs font-medium text-[var(--ink-soft)]">
              <th className="py-2 pr-3">Step</th>
              <th className="py-2 pr-3">low</th>
              <th className="py-2 pr-3">high</th>
              <th className="py-2 pr-3">mid</th>
              <th className="py-2 pr-3">array[mid]</th>
              <th className="py-2 pr-3">Comparison</th>
              <th className="py-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]/60 font-mono text-[14px] font-normal text-[var(--ink)]">
            {iterations.map((row) => (
              <tr key={row.iteration}>
                <td className="py-2.5 pr-3">{row.iteration}</td>
                <td className="py-2.5 pr-3">{row.low}</td>
                <td className="py-2.5 pr-3">{row.high}</td>
                <td className="py-2.5 pr-3">{row.mid}</td>
                <td className="py-2.5 pr-3">{row.midValue}</td>
                <td className="py-2.5 pr-3 font-sans text-[14px]">
                  {row.comparison}
                </td>
                <td className="py-2.5">→ {row.update}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-4 sm:hidden">
        {iterations.map((row) => (
          <div
            key={row.iteration}
            className="space-y-1.5 rounded-[10px] bg-[var(--paper)] p-3 font-mono text-[14px]"
          >
            <div className="font-sans text-[14px] font-semibold text-[var(--ink)]">
              Step {row.iteration}
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-soft)]">low / high</span>
              <span>
                {row.low} / {row.high}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-soft)]">mid / array[mid]</span>
              <span>
                {row.mid} / {row.midValue}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-soft)]">Comparison</span>
              <span className="text-right font-sans">{row.comparison}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-soft)]">Action</span>
              <span className="text-right">→ {row.update}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[10px] bg-[var(--paper)] px-3.5 py-2.5">
          <div className="text-xs font-medium text-[var(--ink-soft)]">
            Final index
          </div>
          <div className="mt-0.5 font-mono text-[14px] font-medium text-[var(--ink)]">
            {finalIndex}
          </div>
        </div>
        <div className="rounded-[10px] bg-[var(--paper)] px-3.5 py-2.5">
          <div className="text-xs font-medium text-[var(--ink-soft)]">
            Middle elements inspected
          </div>
          <div className="mt-0.5 font-mono text-[14px] font-medium text-[var(--ink)]">
            {middleElementsInspected}
          </div>
        </div>
        <div className="rounded-[10px] bg-[var(--paper)] px-3.5 py-2.5">
          <div className="text-xs font-medium text-[var(--ink-soft)]">
            Search successful
          </div>
          <div className="mt-0.5 font-mono text-[14px] font-medium text-[var(--ink)]">
            {searchSuccessful ? "Yes" : "No"}
          </div>
        </div>
      </div>
    </div>
  );
}
