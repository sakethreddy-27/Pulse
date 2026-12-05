"use client";

import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import type { ChatMessage, RunState } from "@/lib/types";

interface TutorChatProps {
  runState: RunState;
  inputValue: string;
  onInputChange: (value: string) => void;
  onSubmitMessage: () => void;
  onShowSolution: () => void;
  onStartNewRun: () => void;
  isLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  isFallbackActive: boolean;
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isLearner = message.role === "learner";

  if (isLearner) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-[14px_4px_14px_14px] bg-[var(--ink)] px-4 py-3 text-[15px] leading-relaxed text-[var(--paper)]">
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[90%] text-[15px] leading-relaxed text-[var(--ink)]">
        {message.actionBadge && message.actionBadge !== "Redirect" && (
          <p className="mb-1 font-semibold text-[var(--ink)]">
            {message.actionBadge}
          </p>
        )}
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  );
}

export function TutorChat({
  runState,
  inputValue,
  onInputChange,
  onSubmitMessage,
  onShowSolution,
  onStartNewRun,
  isLoading,
  errorMessage,
  onDismissError,
  isFallbackActive,
}: TutorChatProps) {
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const isCompleted = runState.status === "COMPLETED";
  const hintsLeft = Math.max(0, runState.maxHints - runState.hintsUsed);
  const isSendDisabled = isLoading || inputValue.trim().length === 0;

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [runState.messages.length, isLoading, isCompleted]);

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
    <div className="flex flex-1 flex-col">
      {/* Normal-flow Chat Thread */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Tutor conversation history"
        className="flex-1 space-y-6 py-5"
      >
        {runState.messages.length === 0 ? (
          <div className="text-[15px] leading-relaxed text-[var(--ink)]">
            <p>
              Walk me through how binary search finds 31 in this array. You have
              up to 3 turns.
            </p>
          </div>
        ) : (
          runState.messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))
        )}

        {isCompleted && runState.summary && (
          <>
            <div className="max-w-[90%] text-[15px] leading-relaxed text-[var(--ink)]">
              <p className="mb-1 font-semibold text-[var(--ink)]">
                {runState.summary.label}
              </p>
              <p className="whitespace-pre-wrap">
                {runState.summary.evidenceExplanation}
              </p>
            </div>
            <div className="max-w-[90%] text-[15px] leading-relaxed text-[var(--ink)]">
              <p className="mb-1 font-semibold text-[var(--ink)]">Next step</p>
              <p className="whitespace-pre-wrap">
                {runState.summary.recommendedNextStep}
              </p>
            </div>
          </>
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-[15px] text-[var(--ink-soft)]">
            <span
              aria-hidden="true"
              className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]"
            />
            <span>Evaluating your trace…</span>
          </div>
        )}
        <div ref={feedEndRef} />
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
            className="font-semibold text-rose-800 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Pinned Bottom Input Area */}
      <div className="sticky bottom-0 z-10 mt-auto border-t border-[var(--rule)] bg-[var(--paper)] pt-3 pb-5">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--ink-soft)]">
          <span>
            Turn {runState.turnCount} of {runState.maxTurns} · {hintsLeft}{" "}
            {hintsLeft === 1 ? "hint" : "hints"} left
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
          <form onSubmit={handleSubmit} className="grid gap-2.5">
            <label htmlFor="learner-response-input" className="sr-only">
              Your trace
            </label>
            <textarea
              id="learner-response-input"
              rows={3}
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="Walk through your trace, step by step."
              className="min-h-[84px] w-full resize-y rounded-[10px] border border-[var(--rule)] bg-[var(--card)] px-3.5 py-2.5 text-[15px] leading-normal text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus:border-transparent focus:outline-3 focus:outline-[var(--accent)] disabled:opacity-60"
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
