"use client";

import { renderWithInlineCode } from "./inlineCode";
import type { TutorMessageTemplate } from "@/lib/responseTemplates";
import type { ChatMessage } from "@/lib/types";

function splitHintIntoBlocks(content: string): {
  lead: string;
  steps: string[];
  closingQuestion: string | null;
} {
  const sentences = content
    .split(/(?<=[.?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 1) {
    return { lead: content.trim(), steps: [], closingQuestion: null };
  }

  let closingQuestion: string | null = null;
  const remaining = [...sentences];
  if (remaining[remaining.length - 1]?.endsWith("?")) {
    closingQuestion = remaining.pop() ?? null;
  }

  const lead = remaining.shift() ?? "";
  const steps = remaining.flatMap((s) =>
    s.includes(", then ")
      ? s.split(/,\s*then\s+/i).map((p) => p.trim())
      : [s]
  );

  return { lead, steps, closingQuestion };
}

/** Renders a structured progressive Hint card with lead, numbered steps, and closing question. */
export function HintCard({
  message,
  isActive,
  template,
}: {
  message: ChatMessage;
  isActive: boolean;
  template: TutorMessageTemplate;
}) {
  const { lead, steps, closingQuestion } = splitHintIntoBlocks(message.content);

  return (
    <div
      className={`rounded-[12px] border border-[var(--rule)] border-l-[3px] bg-[var(--card)] p-4 sm:p-6 ${
        isActive ? template.accentBorderClass : "border-l-[var(--rule)]"
      }`}
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-[var(--ink)] sm:text-base">
          {template.heading}
        </h3>
        <span className="text-xs font-medium text-[var(--ink-soft)]">
          {template.sublabel}
        </span>
      </div>

      <div className="max-w-[65ch] space-y-4 text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
        {lead && <p>{renderWithInlineCode(lead)}</p>}
        {steps.length > 0 && (
          <ol className="list-decimal space-y-2 pl-5">
            {steps.map((step, idx) => (
              <li key={idx}>{renderWithInlineCode(step)}</li>
            ))}
          </ol>
        )}
        {closingQuestion && (
          <p className="font-semibold text-[var(--ink)]">
            {renderWithInlineCode(closingQuestion)}
          </p>
        )}
      </div>
    </div>
  );
}
