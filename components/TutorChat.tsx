"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { CONCEPT_CARD } from "@/lib/conceptCard";
import {
  getTutorMessageTemplate,
  type TutorMessageTemplate,
} from "@/lib/responseTemplates";
import type { ChatMessage, RunState } from "@/lib/types";

interface TutorChatProps {
  runState: RunState;
  inputValue: string;
  pendingMessage?: string | null;
  dockedLeft?: boolean;
  onInputChange: (value: string) => void;
  onSubmitMessage: () => void;
  onShowSolution: () => void;
  onStartNewRun: () => void;
  onScrollStateChange?: (shouldDockLeft: boolean) => void;
  isLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  isFallbackActive: boolean;
}

const INLINE_CODE_REGEX =
  /(`[^`]+`|mid\s*=\s*floor\(\([^)]+\)\s*\/\s*2\)|floor\(\([^)]+\)\s*\/\s*2\)|array\[[^\]]+\]|(?:low|high|mid)\s*=\s*(?:mid\s*[+-]\s*1|[^\s.,;)]+)|O\([^)]+\)|\[\d+(?:,\s*\d+)+\])/g;

function renderWithInlineCode(text: string): ReactNode[] {
  const normalized = text.replace(/->/g, "→");
  const parts = normalized.split(INLINE_CODE_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (INLINE_CODE_REGEX.test(part)) {
      INLINE_CODE_REGEX.lastIndex = 0;
      const cleaned = part.startsWith("`") && part.endsWith("`")
        ? part.slice(1, -1)
        : part;
      return (
        <code
          key={idx}
          className="rounded bg-[var(--paper)] px-1 py-0.5 font-mono text-[14px] font-normal text-[var(--ink)]"
        >
          {cleaned}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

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
    return {
      lead: content.trim(),
      steps: [],
      closingQuestion: null,
    };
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

function HintCard({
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

function WorkedSolutionCard({ message }: { message: ChatMessage }) {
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
        <div className="pb-5" aria-label="Reference array">
          <div className="grid grid-cols-9 gap-1.5">
            {CONCEPT_CARD.practiceProblem.array.map((value, index) => {
              const isTarget = index === finalIndex;
              return (
                <div
                  key={index}
                  className={`relative grid aspect-[5/4] place-items-center rounded-[8px] font-mono text-[14px] font-medium ${
                    isTarget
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
      </div>

      {/* Desktop Table */}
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

      {/* Mobile Stacked Key-Value Rows */}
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

      {/* Final Result Stat Tiles */}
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

function splitEvidenceSentences(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return sentences.slice(0, 3);
}
function StructuredStateCard({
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

function LearnerBubble({ content }: { content: string }) {
  const [expanded, setExpanded] = useState(false);
  const lines = content.split("\n");
  const isLong = content.length > 320 || lines.length > 6;

  const displayText =
    isLong && !expanded
      ? `${lines.slice(0, 5).join("\n").slice(0, 280).trimEnd()}…`
      : content;

  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-[14px_4px_14px_14px] bg-[var(--ink)] px-4 py-3 text-[15px] font-normal leading-[1.6] text-[var(--paper)] sm:text-base">
        <p className="whitespace-pre-wrap break-words">{displayText}</p>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-2 cursor-pointer text-xs font-medium text-[var(--paper)]/80 underline underline-offset-4 transition hover:text-[var(--paper)]"
          >
            {expanded ? "Show less" : "Show full answer"}
          </button>
        )}
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  isActiveHint,
}: {
  message: ChatMessage;
  isActiveHint: boolean;
}) {
  if (message.role === "learner") {
    return <LearnerBubble content={message.content} />;
  }

  const template = getTutorMessageTemplate(message);

  if (template.variant === "PARTIAL_HINT" || template.variant === "INCORRECT_HINT") {
    return (
      <HintCard
        message={message}
        isActive={isActiveHint}
        template={template}
      />
    );
  }

  if (template.variant === "WORKED_SOLUTION") {
    return <WorkedSolutionCard message={message} />;
  }

  return <StructuredStateCard message={message} template={template} />;
}

export function TutorChat({
  runState,
  inputValue,
  pendingMessage = null,
  dockedLeft = false,
  onInputChange,
  onSubmitMessage,
  onShowSolution,
  onStartNewRun,
  onScrollStateChange,
  isLoading,
  errorMessage,
  onDismissError,
  isFallbackActive,
}: TutorChatProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const lastTransitionAtRef = useRef(0);
  const [scrollState, setScrollState] = useState({
    scrollable: false,
    progress: 0,
  });
  const isCompleted = runState.status === "COMPLETED";
  const hintsLeft = Math.max(0, runState.maxHints - runState.hintsUsed);
  const isSendDisabled = isLoading || inputValue.trim().length === 0;

  const latestTutorIndex = runState.messages.reduce(
    (lastIdx, msg, idx) => (msg.role === "tutor" ? idx : lastIdx),
    -1
  );

  const updateScrollIndicator = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const currentTop = el.scrollTop;
    const prevTop = lastScrollTopRef.current;
    lastScrollTopRef.current = currentTop;

    const now = Date.now();
    const cooldownActive = now - lastTransitionAtRef.current < 900;

    // Only transition State 1 -> State 2 when actively scrolling DOWN past 100px.
    // State 2 -> State 1 is handled exclusively by upward wheel intent at scrollTop <= 1.
    if (
      !cooldownActive &&
      onScrollStateChange &&
      !dockedLeft &&
      currentTop > 100 &&
      currentTop > prevTop
    ) {
      lastTransitionAtRef.current = now;
      onScrollStateChange(true);
    }

    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 4) {
      setScrollState({ scrollable: false, progress: 0 });
      return;
    }
    setScrollState({
      scrollable: true,
      progress: Math.min(1, Math.max(0, currentTop / maxScroll)),
    });
  }, [dockedLeft, onScrollStateChange]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const el = scrollRef.current;
      if (!el || !dockedLeft || !onScrollStateChange) return;
      const now = Date.now();
      if (now - lastTransitionAtRef.current < 900) return;

      // In State 2, an intentional upward wheel at the very top restores State 1
      if (el.scrollTop <= 1 && e.deltaY < -30) {
        lastTransitionAtRef.current = now;
        el.scrollTop = 0;
        lastScrollTopRef.current = 0;
        onScrollStateChange(false);
      }
    },
    [dockedLeft, onScrollStateChange]
  );

  // Auto-scroll to latest message ONLY when messages/loading change (never on layout state change)
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [runState.messages.length, pendingMessage, isLoading, isCompleted]);

  // Recompute scrollbar indicator after layout or message changes without scrolling
  useEffect(() => {
    const timer = setTimeout(updateScrollIndicator, 150);
    window.addEventListener("resize", updateScrollIndicator);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updateScrollIndicator);
    };
  }, [runState.messages.length, isLoading, isCompleted, dockedLeft, updateScrollIndicator]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSendDisabled || isCompleted) return;
    textareaRef.current?.blur();
    onSubmitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isSendDisabled && !isCompleted) {
        textareaRef.current?.blur();
        onSubmitMessage();
      }
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Custom Left-Indicator Scrollable Chat Thread */}
      <div className="relative min-h-0 flex-1">
        {scrollState.scrollable && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 bottom-4 left-0 w-[2px] rounded-full bg-[var(--rule)]"
          >
            <div
              className="w-full rounded-full bg-[var(--accent)] transition-[top] duration-150 ease-out"
              style={{
                height: "28%",
                position: "relative",
                top: `${scrollState.progress * 72}%`,
              }}
            />
          </div>
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollIndicator}
          onWheel={handleWheel}
          role="log"
          aria-live="polite"
          aria-label="Tutor conversation history"
          className={`no-scrollbar h-full space-y-8 overflow-y-auto pt-6 pb-8 ${
            scrollState.scrollable ? "pl-4" : ""
          }`}
        >
          {runState.messages.length === 0 && !pendingMessage ? (
            <div className="max-w-[65ch] text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
              <p>
                Walk me through how binary search finds{" "}
                <code className="rounded bg-[var(--card)] px-1.5 py-0.5 font-mono text-[14px]">
                  31
                </code>{" "}
                in this array. You have up to 3 turns.
              </p>
            </div>
          ) : (
            runState.messages.map((msg, idx) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isActiveHint={!isCompleted && idx === latestTutorIndex}
              />
            ))
          )}

          {pendingMessage && <LearnerBubble content={pendingMessage} />}

          {isCompleted && runState.summary && (
            <div className="space-y-6">
              <div className="border-l-2 border-[var(--rule)] pl-4">
                <div className="mb-2 inline-flex items-center rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)]">
                  {runState.summary.label}
                </div>
                <div className="mb-1 text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
                  {runState.summary.label === "Getting Started"
                    ? "Where to focus"
                    : "What you got right"}
                </div>
                <ul className="max-w-[65ch] list-disc space-y-1.5 pl-5 text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
                  {splitEvidenceSentences(
                    runState.summary.evidenceExplanation
                  ).map((line, i) => (
                    <li key={i}>{renderWithInlineCode(line)}</li>
                  ))}
                </ul>
              </div>

              <div className="border-l-2 border-[var(--rule)] pl-4">
                <div className="mb-1 text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
                  Next step
                </div>
                <p className="max-w-[65ch] text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
                  {renderWithInlineCode(runState.summary.recommendedNextStep)}
                </p>
              </div>

              <p className="text-xs font-medium text-[var(--ink-soft)]">
                This run is complete.
              </p>
            </div>
          )}

          {isLoading && (
            <div className="flex items-center gap-2 text-[15px] font-normal text-[var(--ink-soft)] sm:text-base">
              <span
                aria-hidden="true"
                className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]"
              />
              <span>Thinking…</span>
            </div>
          )}
          <div ref={feedEndRef} />
        </div>
      </div>

      {/* Inline Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-900"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onDismissError}
            className="font-medium text-rose-800 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Pinned Bottom Input Area */}
      <div className="shrink-0 border-t border-[var(--rule)] bg-[var(--paper)] pt-4 pb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--ink-soft)]">
          <span>
            Turn {runState.turnCount} of {runState.maxTurns} · Hints left:{" "}
            {hintsLeft}
          </span>
          {isFallbackActive && (
            <span className="font-medium text-[var(--accent)]">
              Fallback mode
            </span>
          )}
        </div>

        {isCompleted ? (
          <button
            type="button"
            onClick={onStartNewRun}
            className="w-full cursor-pointer rounded-full bg-[var(--ink)] px-5 py-2.5 text-[15px] font-medium text-[var(--paper)] transition hover:bg-[#2d3a5c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:w-auto"
          >
            Start new run
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-3">
            <label htmlFor="learner-response-input" className="sr-only">
              Your trace
            </label>
            <textarea
              ref={textareaRef}
              id="learner-response-input"
              rows={3}
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="Walk through your trace, step by step."
              className="max-h-[180px] min-h-[84px] w-full resize-y overflow-y-auto rounded-[10px] border border-[var(--rule)] bg-[var(--card)] px-4 py-3 text-[15px] font-normal leading-[1.6] text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus:border-transparent focus:outline-3 focus:outline-[var(--accent)] disabled:opacity-60 sm:text-base"
            />
            <div className="flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={onShowSolution}
                disabled={isLoading}
                className="cursor-pointer bg-transparent px-1 py-1 text-sm font-medium text-[var(--ink-soft)] underline underline-offset-4 transition hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Show solution
              </button>
              <button
                type="submit"
                disabled={isSendDisabled}
                className="cursor-pointer rounded-full bg-[var(--ink)] px-5 py-2 text-[15px] font-medium text-[var(--paper)] transition hover:bg-[#2d3a5c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isLoading ? "Sending…" : "Send"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
