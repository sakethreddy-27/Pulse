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
import type { ChatMessage, RunState, UnderstandingLabel } from "@/lib/types";

interface TutorChatProps {
  runState: RunState;
  inputValue: string;
  pendingMessage?: string | null;
  onInputChange: (value: string) => void;
  onSubmitMessage: () => void;
  onShowSolution: () => void;
  onStartNewRun: () => void;
  isLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  isFallbackActive: boolean;
}

const INLINE_CODE_REGEX =
  /(`[^`]+`|mid\s*=\s*floor\(\([^)]+\)\s*\/\s*2\)|floor\(\([^)]+\)\s*\/\s*2\)|array\[[^\]]+\]|(?:low|high|mid)\s*=\s*(?:mid\s*[+-]\s*1|[^\s.,;)]+)|O\([^)]+\)|\[\d+(?:,\s*\d+)+\])/g;

function renderWithInlineCode(text: string): ReactNode[] {
  const parts = text.split(INLINE_CODE_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (INLINE_CODE_REGEX.test(part)) {
      INLINE_CODE_REGEX.lastIndex = 0;
      const cleaned =
        part.startsWith("`") && part.endsWith("`")
          ? part.slice(1, -1)
          : part;
      return (
        <code
          key={idx}
          className="rounded bg-[var(--paper)] px-1.5 py-0.5 font-mono text-[14px] font-normal text-[var(--ink)]"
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

function splitEvidenceSentences(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return sentences.slice(0, 3);
}

const SUMMARY_BADGE_STYLES: Record<UnderstandingLabel, string> = {
  "Demonstrated Understanding":
    "bg-emerald-100 text-emerald-900 ring-1 ring-inset ring-emerald-300",
  Developing: "bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300",
  "Getting Started":
    "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-inset ring-[var(--accent)]/30",
};

function TutorCardFrame({
  isLatest,
  children,
}: {
  isLatest: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`animate-pulse-fade rounded-[12px] border border-[var(--rule)] border-l-[3px] bg-[var(--card)] p-4 sm:p-6 ${
        isLatest ? "border-l-[var(--accent)]" : "border-l-[var(--rule)]"
      }`}
    >
      {children}
    </div>
  );
}

function HintCard({
  message,
  isLatest,
  template,
}: {
  message: ChatMessage;
  isLatest: boolean;
  template: TutorMessageTemplate;
}) {
  const { lead, steps, closingQuestion } = splitHintIntoBlocks(message.content);

  return (
    <TutorCardFrame isLatest={isLatest}>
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
    </TutorCardFrame>
  );
}

function WorkedSolutionContent() {
  const { iterations, finalIndex, middleElementsInspected, searchSuccessful } =
    CONCEPT_CARD.referenceSolution;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-[15px] font-semibold text-[var(--ink)] sm:text-base">
          Worked solution
        </h3>
        <p className="max-w-[65ch] text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
          You start with <code className="rounded bg-[var(--paper)] px-1.5 py-0.5 font-mono text-[14px]">low = 0</code> and{" "}
          <code className="rounded bg-[var(--paper)] px-1.5 py-0.5 font-mono text-[14px]">high = 8</code>. Here is your complete step-by-step trace:
        </p>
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

function StructuredStateCard({
  message,
  isLatest,
  template,
}: {
  message: ChatMessage;
  isLatest: boolean;
  template: TutorMessageTemplate;
}) {
  return (
    <TutorCardFrame isLatest={isLatest}>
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
    </TutorCardFrame>
  );
}

function MessageBubble({
  message,
  isLatestTutor,
}: {
  message: ChatMessage;
  isLatestTutor: boolean;
}) {
  if (message.role === "learner") {
    return (
      <div className="animate-pulse-fade flex justify-end">
        <div className="max-w-[85%] rounded-[14px_4px_14px_14px] bg-[var(--ink)] px-4 py-3 text-[15px] font-normal leading-[1.6] text-[var(--paper)] sm:text-base">
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    );
  }

  const template = getTutorMessageTemplate(message);

  if (
    template.variant === "PARTIAL_HINT" ||
    template.variant === "INCORRECT_HINT"
  ) {
    return (
      <HintCard
        message={message}
        isLatest={isLatestTutor}
        template={template}
      />
    );
  }

  if (template.variant === "WORKED_SOLUTION") {
    // Worked solution content renders in the completion summary block below
    return null;
  }

  return (
    <StructuredStateCard
      message={message}
      isLatest={isLatestTutor}
      template={template}
    />
  );
}

export function TutorChat({
  runState,
  inputValue,
  pendingMessage = null,
  onInputChange,
  onSubmitMessage,
  onShowSolution,
  onStartNewRun,
  isLoading,
  errorMessage,
  onDismissError,
  isFallbackActive,
}: TutorChatProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const startNewRunBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasLoadingRef = useRef(false);

  const [showWorkedOnCorrect, setShowWorkedOnCorrect] = useState(false);
  const [scrollState, setScrollState] = useState({
    scrollable: false,
    scrolledFromTop: false,
    progress: 0,
  });

  const isCompleted = runState.status === "COMPLETED";
  const isSendDisabled = isLoading || inputValue.trim().length === 0;
  const reachedCorrect = runState.summary?.completedBy === "CORRECT";

  const latestTutorIndex = runState.messages.reduce(
    (lastIdx, msg, idx) => (msg.role === "tutor" ? idx : lastIdx),
    -1
  );

  const handleStartNewRunClick = () => {
    setShowWorkedOnCorrect(false);
    onStartNewRun();
  };

  // Accessible focus management after replies and completion
  useEffect(() => {
    if (wasLoadingRef.current && !isLoading) {
      if (isCompleted) {
        startNewRunBtnRef.current?.focus();
      } else {
        textareaRef.current?.focus();
      }
    }
    wasLoadingRef.current = isLoading;
  }, [isLoading, isCompleted]);

  const updateScrollIndicator = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 4) {
      setScrollState({
        scrollable: false,
        scrolledFromTop: false,
        progress: 0,
      });
      return;
    }
    setScrollState({
      scrollable: true,
      scrolledFromTop: el.scrollTop > 8,
      progress: Math.min(1, Math.max(0, el.scrollTop / maxScroll)),
    });
  }, []);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    const timer = setTimeout(updateScrollIndicator, 150);
    return () => clearTimeout(timer);
  }, [
    runState.messages.length,
    pendingMessage,
    isLoading,
    isCompleted,
    showWorkedOnCorrect,
    updateScrollIndicator,
  ]);

  useEffect(() => {
    updateScrollIndicator();
    window.addEventListener("resize", updateScrollIndicator);
    return () => window.removeEventListener("resize", updateScrollIndicator);
  }, [updateScrollIndicator]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSendDisabled || isCompleted) return;
    onSubmitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isSendDisabled && !isCompleted) {
        onSubmitMessage();
      }
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Scrollable Conversation Thread with subtle top fade and left indicator */}
      <div className="relative min-h-0 flex-1">
        {scrollState.scrolledFromTop && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 left-0 z-10 h-6 bg-gradient-to-b from-[var(--paper)] to-transparent"
          />
        )}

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
          role="log"
          aria-live="polite"
          aria-label="Tutor conversation history"
          className={`no-scrollbar h-full space-y-6 overflow-y-auto pt-4 pb-6 ${
            scrollState.scrollable ? "pl-4" : ""
          }`}
        >
          {runState.messages.length === 0 && !pendingMessage ? (
            <TutorCardFrame isLatest={true}>
              <p className="max-w-[65ch] text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
                Walk me through how binary search finds{" "}
                <code className="rounded bg-[var(--paper)] px-1.5 py-0.5 font-mono text-[14px]">
                  31
                </code>{" "}
                in this array. You have up to 3 turns.
              </p>
            </TutorCardFrame>
          ) : (
            runState.messages.map((msg, idx) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isLatestTutor={!isCompleted && idx === latestTutorIndex}
              />
            ))
          )}

          {pendingMessage && (
            <div className="animate-pulse-fade flex justify-end">
              <div className="max-w-[85%] rounded-[14px_4px_14px_14px] bg-[var(--ink)] px-4 py-3 text-[15px] font-normal leading-[1.6] text-[var(--paper)] sm:text-base">
                <p className="whitespace-pre-wrap">{pendingMessage}</p>
              </div>
            </div>
          )}

          {/* Complete state: Label badge -> What you got right -> Next step -> Worked solution */}
          {isCompleted && runState.summary && (
            <TutorCardFrame isLatest={true}>
              <div className="space-y-6">
                <div>
                  <span
                    className={`inline-flex items-center rounded-full px-3.5 py-1 text-base font-semibold sm:text-lg ${
                      SUMMARY_BADGE_STYLES[runState.summary.label]
                    }`}
                  >
                    {runState.summary.label}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
                    What you got right
                  </h3>
                  <ul className="max-w-[65ch] list-disc space-y-1.5 pl-5 text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
                    {splitEvidenceSentences(
                      runState.summary.evidenceExplanation
                    ).map((line, i) => (
                      <li key={i}>{renderWithInlineCode(line)}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
                    Next step
                  </h3>
                  <p className="max-w-[65ch] text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
                    {renderWithInlineCode(
                      splitEvidenceSentences(
                        runState.summary.recommendedNextStep
                      )[0] ?? runState.summary.recommendedNextStep
                    )}
                  </p>
                </div>

                {reachedCorrect ? (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => setShowWorkedOnCorrect((prev) => !prev)}
                      className="cursor-pointer rounded-full border border-[var(--rule)] bg-[var(--paper)] px-4 py-1.5 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {showWorkedOnCorrect
                        ? "Hide worked solution"
                        : "Show worked solution"}
                    </button>
                    {isCompleted && showWorkedOnCorrect && (
                      <WorkedSolutionContent />
                    )}
                  </div>
                ) : (
                  <WorkedSolutionContent />
                )}
              </div>
            </TutorCardFrame>
          )}

          {isLoading && (
            <div className="animate-pulse-fade flex items-center gap-2 text-[15px] font-normal text-[var(--ink-soft)] sm:text-base">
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

      {/* Fixed Footer (identical height in active & complete states) */}
      <footer className="shrink-0 border-t border-[var(--rule)] bg-[var(--paper)] pt-4 pb-5">
        {isCompleted ? (
          <div className="grid gap-3">
            <div
              aria-label="Run completed"
              className="flex h-[84px] items-center rounded-[10px] border border-[var(--rule)] bg-[var(--excluded)]/60 px-4 text-[15px] font-normal text-[var(--ink-soft)] sm:text-base"
            >
              Run complete
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-[var(--ink-soft)]">
                Turn {runState.turnCount} of {runState.maxTurns} · Hints used:{" "}
                {runState.hintsUsed}
                {isFallbackActive ? " · Fallback mode" : ""}
              </span>
              <button
                ref={startNewRunBtnRef}
                type="button"
                onClick={handleStartNewRunClick}
                className="cursor-pointer rounded-full bg-[var(--ink)] px-5 py-2 text-[15px] font-medium text-[var(--paper)] transition hover:bg-[#2d3a5c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                Start new run
              </button>
            </div>
          </div>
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
              className="h-[84px] w-full resize-none rounded-[10px] border border-[var(--rule)] bg-[var(--card)] px-4 py-3 text-[15px] font-normal leading-[1.6] text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus:border-transparent focus:outline-3 focus:outline-[var(--accent)] disabled:opacity-60 sm:text-base"
            />
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-[var(--ink-soft)]">
                Turn {runState.turnCount} of {runState.maxTurns} · Hints used:{" "}
                {runState.hintsUsed}
                {isFallbackActive ? " · Fallback mode" : ""}
              </span>
              <div className="flex items-center gap-4">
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
            </div>
          </form>
        )}
      </footer>
    </div>
  );
}
