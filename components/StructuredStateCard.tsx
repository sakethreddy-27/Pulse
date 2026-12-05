"use client";

import { renderWithInlineCode } from "./inlineCode";
import type { TutorMessageTemplate } from "@/lib/responseTemplates";
import type { ChatMessage } from "@/lib/types";

/** Renders a structured card for Correct, Clarifying Question, Redirect, and Guardrail states. */
export function StructuredStateCard({
  message,
  template,
}: {
  message: ChatMessage;
  template: TutorMessageTemplate;
}) {
  return (
    <div
      className={`rounded-[12px] border border-[var(--rule)] border-l-[3px] bg-[var(--card)] p-4 sm:p-6 ${template.accentBorderClass}`}
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-[var(--ink)] sm:text-base">
          {template.heading}
        </h3>
        <span className="text-xs font-medium text-[var(--ink-soft)]">
          {template.sublabel}
        </span>
      </div>
      <p className="max-w-[65ch] whitespace-pre-wrap text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
        {renderWithInlineCode(message.content)}
      </p>
    </div>
  );
}
