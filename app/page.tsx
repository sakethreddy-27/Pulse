"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { ConceptCardPanel } from "@/components/ConceptCardPanel";
import { TutorChat } from "@/components/TutorChat";
import { TutorApiResponseSchema } from "@/lib/schemas";
import { createInitialRunState } from "@/lib/stateMachine";
import type { LearnerAction, RunState } from "@/lib/types";

export default function HomePage() {
  const [runState, setRunState] = useState<RunState>(() =>
    createInitialRunState()
  );
  const [inputValue, setInputValue] = useState("");
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFallbackActive, setIsFallbackActive] = useState(false);
  const [isQuestionDockedLeft, setIsQuestionDockedLeft] = useState(false);

  async function submitTurn(action: LearnerAction) {
    if (isLoading || runState.status === "COMPLETED") return;

    const messageToSend = action === "SHOW_SOLUTION" ? "" : inputValue;
    if (action === "SUBMIT_MESSAGE") {
      setPendingMessage(messageToSend.trim() || "[Empty message]");
      setInputValue("");
    } else {
      setPendingMessage("[Clicked Show Solution]");
    }
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runState,
          learnerMessage: messageToSend,
          action,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (action === "SUBMIT_MESSAGE") {
          setInputValue(messageToSend);
        }
        setErrorMessage(
          typeof data?.error === "string"
            ? data.error
            : "Something went wrong while contacting the tutor."
        );
        return;
      }

      const parsedApi = TutorApiResponseSchema.safeParse(data);
      if (!parsedApi.success) {
        if (action === "SUBMIT_MESSAGE") {
          setInputValue(messageToSend);
        }
        setErrorMessage("Received an unexpected response from the tutor service.");
        return;
      }

      setRunState(parsedApi.data.runState);
      setIsFallbackActive(parsedApi.data.isFallback);
    } catch {
      if (action === "SUBMIT_MESSAGE") {
        setInputValue(messageToSend);
      }
      setErrorMessage(
        "Network error: unable to reach the tutor service. Your progress is preserved—please try again."
      );
    } finally {
      setPendingMessage(null);
      setIsLoading(false);
    }
  }

  function switchQuestionLayout(nextDocked: boolean) {
    if (nextDocked === isQuestionDockedLeft) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (
      !reducedMotion &&
      typeof document !== "undefined" &&
      typeof document.startViewTransition === "function"
    ) {
      document.startViewTransition(() => {
        flushSync(() => {
          setIsQuestionDockedLeft(nextDocked);
        });
      });
      return;
    }
    setIsQuestionDockedLeft(nextDocked);
  }

  function handleStartNewRun() {
    setRunState(createInitialRunState());
    setInputValue("");
    setPendingMessage(null);
    setErrorMessage(null);
    setIsFallbackActive(false);
    setIsLoading(false);
    switchQuestionLayout(false);
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[var(--paper)] text-[var(--ink)]">
      <a
        href="#conversation-thread"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[var(--ink)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--paper)]"
      >
        Skip to conversation
      </a>

      {/* Fixed Top Bar */}
      <header className="shrink-0 border-b border-[var(--rule)] bg-[var(--paper)]">
        <div
          style={{ viewTransitionName: "top-bar-inner" }}
          className={`mx-auto flex h-14 items-center justify-between px-4 sm:px-6 ${
            isQuestionDockedLeft ? "max-w-[1120px]" : "max-w-[720px]"
          }`}
        >
          <span
            className="text-xl font-semibold tracking-tight text-[var(--ink)]"
            style={{ fontFamily: "var(--serif)" }}
          >
            Pulse
          </span>
          <button
            type="button"
            onClick={handleStartNewRun}
            className="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border border-[var(--ink)] bg-transparent px-4 py-1 text-sm font-medium text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Start Over
          </button>
        </div>
      </header>

      {/* Two-State Responsive Layout: State 1 (question at top) <-> State 2 (question on left) */}
      <main
        className={`mx-auto grid min-h-0 w-full flex-1 grid-cols-1 grid-rows-[auto_1fr] gap-4 px-4 py-4 sm:px-6 ${
          isQuestionDockedLeft
            ? "max-w-[1120px] lg:grid-cols-[380px_1fr] lg:grid-rows-1 lg:gap-8 lg:py-6"
            : "max-w-[720px]"
        }`}
      >
        <ConceptCardPanel
          highlightFoundIndex={runState.status === "COMPLETED"}
          dockedLeft={isQuestionDockedLeft}
          onToggleLayout={() => switchQuestionLayout(!isQuestionDockedLeft)}
        />
        <div
          style={{ viewTransitionName: "tutor-thread" }}
          className="flex h-full min-h-0 flex-col"
        >
          <TutorChat
            runState={runState}
            inputValue={inputValue}
            pendingMessage={pendingMessage}
            dockedLeft={isQuestionDockedLeft}
            onLayoutChange={switchQuestionLayout}
            onInputChange={setInputValue}
            onSubmitMessage={() => void submitTurn("SUBMIT_MESSAGE")}
            onShowSolution={() => void submitTurn("SHOW_SOLUTION")}
            onStartNewRun={handleStartNewRun}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onDismissError={() => setErrorMessage(null)}
            isFallbackActive={isFallbackActive}
          />
        </div>
      </main>
    </div>
  );
}
