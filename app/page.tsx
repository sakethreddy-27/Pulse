"use client";

import { useState } from "react";
import { ConceptCardPanel } from "@/components/ConceptCardPanel";
import { TutorChat } from "@/components/TutorChat";
import { createInitialRunState } from "@/lib/stateMachine";
import type { LearnerAction, RunState, TutorApiResponse } from "@/lib/types";

export default function HomePage() {
  const [runState, setRunState] = useState<RunState>(() =>
    createInitialRunState()
  );
  const [inputValue, setInputValue] = useState("");
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFallbackActive, setIsFallbackActive] = useState(false);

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

      const apiResult = data as TutorApiResponse;
      setRunState(apiResult.runState);
      setIsFallbackActive(apiResult.isFallback);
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

  function handleStartNewRun() {
    setRunState(createInitialRunState());
    setInputValue("");
    setPendingMessage(null);
    setErrorMessage(null);
    setIsFallbackActive(false);
    setIsLoading(false);
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--paper)] text-[var(--ink)]">
      {/* Fixed Top Bar */}
      <header className="shrink-0 border-b border-[var(--rule)] bg-[var(--paper)]">
        <div className="mx-auto flex h-14 max-w-[1132px] items-center justify-between px-4 sm:px-6">
          <span
            className="text-xl font-semibold tracking-tight text-[var(--ink)]"
            style={{ fontFamily: "var(--serif)" }}
          >
            Pulse
          </span>
          <button
            type="button"
            onClick={handleStartNewRun}
            className="cursor-pointer rounded-full border border-[var(--ink)] bg-transparent px-3.5 py-1 text-sm font-medium text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Start Over
          </button>
        </div>
      </header>

      {/* Stable Two-Column Desktop Layout (stacked with compact collapsible header on mobile) */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1132px] flex-1 flex-col gap-4 px-4 pt-4 sm:px-6 lg:grid lg:grid-cols-[380px_minmax(0,720px)] lg:justify-center lg:gap-8 lg:pt-6">
        <div className="shrink-0 lg:h-[calc(100dvh-88px)]">
          <ConceptCardPanel runState={runState} />
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <TutorChat
            runState={runState}
            inputValue={inputValue}
            pendingMessage={pendingMessage}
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
