"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { HintCard } from "./HintCard";
import { renderWithInlineCode } from "./inlineCode";
import { StructuredStateCard } from "./StructuredStateCard";
import { WorkedSolutionCard } from "./WorkedSolutionCard";
import { REFERENCE_VALUES } from "@/lib/conceptCard";
import { getTutorMessageTemplate } from "@/lib/responseTemplates";
import type { ChatMessage, RunState } from "@/lib/types";

interface TutorChatProps {
  runState: RunState;
  inputValue: string;
  pendingMessage?: string | null;
  dockedLeft?: boolean;
  onLayoutChange?: (dockLeft: boolean) => void;
  onInputChange: (value: string) => void;
  onSubmitMessage: () => void;
  onShowSolution: () => void;
  onStartNewRun: () => void;
  isLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  isFallbackActive: boolean;
}

function splitEvidenceSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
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
            className="mt-2 min-h-[44px] cursor-pointer text-xs font-medium text-[var(--paper)]/90 underline underline-offset-4 transition hover:text-[var(--paper)]"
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
    return <HintCard message={message} isActive={isActiveHint} template={template} />;
  }
  if (template.variant === "WORKED_SOLUTION") {
    return <WorkedSolutionCard message={message} />;
  }
  return <StructuredStateCard message={message} template={template} />;
}

/** Renders the accessible conversation thread, live announcements, and pinned composer. */
export function TutorChat({
  runState,
  inputValue,
  pendingMessage = null,
  dockedLeft = false,
  onLayoutChange,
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
  const startNewRunRef = useRef<HTMLButtonElement | null>(null);
  const prevMessageCountRef = useRef(runState.messages.length);
  const lastLayoutSwitchAtRef = useRef(0);
  const isCompleted = runState.status === "COMPLETED";
  const hintsLeft = Math.max(0, runState.maxHints - runState.hintsUsed);
  const isSendDisabled = isLoading || inputValue.trim().length === 0;

  const latestTutorMessage = [...runState.messages]
    .reverse()
    .find((m) => m.role === "tutor");

  useEffect(() => {
    if (runState.messages.length > prevMessageCountRef.current) {
      feedEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      if (isCompleted) {
        startNewRunRef.current?.focus();
      } else {
        textareaRef.current?.focus();
      }
    }
    prevMessageCountRef.current = runState.messages.length;
  }, [runState.messages.length, isCompleted]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || !onLayoutChange) return;
    const now = Date.now();
    if (now - lastLayoutSwitchAtRef.current < 1000) return;

    const maxScroll = el.scrollHeight - el.clientHeight;
    // State 1 -> State 2: scrolling down deeply inside a scrollable thread
    if (!dockedLeft && maxScroll > 40 && el.scrollTop > 60 && e.deltaY > 20) {
      lastLayoutSwitchAtRef.current = now;
      onLayoutChange(true);
      return;
    }

    // State 2 -> State 1: deliberate upward wheel at the very top of the thread
    if (dockedLeft && el.scrollTop <= 2 && e.deltaY < -30) {
      lastLayoutSwitchAtRef.current = now;
      el.scrollTop = 0;
      onLayoutChange(false);
    }
  };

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
    <div className="flex h-full min-h-0 flex-col">
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {latestTutorMessage ? latestTutorMessage.content : ""}
      </div>

      <div
        ref={scrollRef}
        onWheel={handleWheel}
        id="conversation-thread"
        tabIndex={-1}
        role="log"
        aria-label="Tutor conversation history"
        className="flex-1 space-y-8 overflow-y-auto overscroll-contain pt-4 pb-8 pr-1 focus:outline-none"
      >
        {runState.messages.length === 0 && !pendingMessage ? (
          <div className="max-w-[65ch] text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
            <p>
              Walk me through how binary search finds{" "}
              <code className="rounded bg-[var(--card)] px-1.5 py-0.5 font-mono text-[14px]">
                {REFERENCE_VALUES.target}
              </code>{" "}
              in this array. You have up to 3 turns.
            </p>
          </div>
        ) : (
          runState.messages.map((msg, idx) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isActiveHint={
                !isCompleted &&
                idx ===
                  runState.messages.reduce(
                    (lastIdx, m, i) => (m.role === "tutor" ? i : lastIdx),
                    -1
                  )
              }
            />
          ))
        )}

        {pendingMessage && <LearnerBubble content={pendingMessage} />}

        {isCompleted && runState.summary && (
          <div className="space-y-6">
            <div className="border-l-2 border-[var(--rule)] pl-4">
              <div className="mb-2 inline-flex items-center rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[#9a3412]">
                {runState.summary.label}
              </div>
              <div className="mb-1 text-xs font-medium uppercase tracking-wider text-[var(--ink-soft)]">
                {runState.summary.label === "Getting Started"
                  ? "Where to focus"
                  : "What you got right"}
              </div>
              <ul className="max-w-[65ch] list-disc space-y-1.5 pl-5 text-[15px] font-normal leading-[1.6] text-[var(--ink)] sm:text-base">
                {splitEvidenceSentences(runState.summary.evidenceExplanation).map(
                  (line, i) => (
                    <li key={i}>{renderWithInlineCode(line)}</li>
                  )
                )}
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

      {errorMessage && (
        <div
          role="alert"
          className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-900"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onDismissError}
            className="min-h-[44px] px-2 font-medium text-rose-800 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="shrink-0 border-t border-[var(--rule)] bg-[var(--paper)] pt-4 pb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--ink-soft)]">
          <span>
            Turn {runState.turnCount} of {runState.maxTurns} · Hints left:{" "}
            {hintsLeft}
          </span>
          {isFallbackActive && (
            <span className="font-medium text-[#9a3412]">Fallback mode</span>
          )}
        </div>

        {isCompleted ? (
          <button
            ref={startNewRunRef}
            type="button"
            onClick={onStartNewRun}
            className="min-h-[44px] w-full cursor-pointer rounded-full bg-[var(--ink)] px-5 py-2.5 text-[15px] font-medium text-[var(--paper)] transition hover:bg-[#2d3a5c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:w-auto"
          >
            Start new run
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-3">
            <label htmlFor="learner-response-input" className="sr-only">
              Your Binary Search trace explanation
            </label>
            <textarea
              ref={textareaRef}
              id="learner-response-input"
              aria-label="Your Binary Search trace explanation"
              rows={3}
              maxLength={500}
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="Walk through your trace, step by step."
              className="max-h-[180px] min-h-[84px] w-full resize-y overflow-y-auto rounded-[10px] border border-[var(--rule)] bg-[var(--card)] px-4 py-3 text-[15px] font-normal leading-[1.6] text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:border-transparent focus:outline-3 focus:outline-[var(--accent)] disabled:opacity-60 sm:text-base"
            />
            <div className="flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={onShowSolution}
                disabled={isLoading}
                className="min-h-[44px] cursor-pointer bg-transparent px-2 py-1 text-sm font-medium text-[var(--ink-soft)] underline underline-offset-4 transition hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Show solution
              </button>
              <button
                type="submit"
                disabled={isSendDisabled}
                className="min-h-[44px] min-w-[44px] cursor-pointer rounded-full bg-[var(--ink)] px-5 py-2 text-[15px] font-medium text-[var(--paper)] transition hover:bg-[#2d3a5c] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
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
