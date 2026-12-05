import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ConceptCardPanel } from "@/components/ConceptCardPanel";
import { TutorChat } from "@/components/TutorChat";
import { createInitialRunState } from "@/lib/stateMachine";
import type { RunState } from "@/lib/types";

function renderTutor(runState: RunState) {
  return renderToStaticMarkup(
    <TutorChat
      runState={runState}
      inputValue=""
      onInputChange={vi.fn()}
      onSubmitMessage={vi.fn()}
      onShowSolution={vi.fn()}
      onStartNewRun={vi.fn()}
      isLoading={false}
      errorMessage={null}
      onDismissError={vi.fn()}
      isFallbackActive={false}
    />
  );
}

describe("Stable Layout & State Presentation", () => {
  it("renders opening card, What to include, and active footer in empty state", () => {
    const initial = createInitialRunState();
    const leftHtml = renderToStaticMarkup(<ConceptCardPanel runState={initial} />);
    const rightHtml = renderTutor(initial);

    expect(leftHtml).toContain("Binary search on a sorted array");
    expect(leftHtml).toContain("What to include");
    expect(leftHtml).toContain('aria-expanded="false"');

    expect(rightHtml).toContain(
      "Walk me through how binary search finds"
    );
    expect(rightHtml).toContain("Turn 0 of 3 · Hints used: 0");
    expect(rightHtml).toContain("Show solution");
    expect(rightHtml).toContain("Send");
    expect(rightHtml).toContain('h-[84px]');
  });

  it("replaces What to include with Your result and collapses worked solution on CORRECT completion", () => {
    const completedCorrect: RunState = {
      status: "COMPLETED",
      turnCount: 1,
      maxTurns: 3,
      hintsUsed: 0,
      maxHints: 2,
      clarificationUsed: false,
      lastHintLevel: 0,
      messages: [
        {
          id: "l1",
          role: "learner",
          content: "Full trace",
          turn: 1,
          timestamp: "2026-01-01T00:00:00Z",
        },
        {
          id: "t1",
          role: "tutor",
          content: "Great trace!",
          turn: 1,
          actionBadge: "Correct",
          classification: "CORRECT",
          timestamp: "2026-01-01T00:00:01Z",
        },
      ],
      summary: {
        label: "Demonstrated Understanding",
        evidenceExplanation: "You traced mid 4, 6, 5 accurately. Final index is 5.",
        recommendedNextStep: "Try tracing absent target 25.",
        completedBy: "CORRECT",
      },
    };

    const leftHtml = renderToStaticMarkup(
      <ConceptCardPanel runState={completedCorrect} />
    );
    const rightHtml = renderTutor(completedCorrect);

    expect(leftHtml).toContain("Your result");
    expect(leftHtml).toContain("Demonstrated Understanding");
    expect(leftHtml).not.toContain("What to include");

    // Order check: label badge -> What you got right -> Next step -> Show worked solution button (collapsed)
    const badgePos = rightHtml.indexOf("Demonstrated Understanding");
    const rightPos = rightHtml.indexOf("What you got right");
    const nextPos = rightHtml.indexOf("Next step");
    const togglePos = rightHtml.indexOf("Show worked solution");
    expect(badgePos).toBeGreaterThan(-1);
    expect(rightPos).toBeGreaterThan(badgePos);
    expect(nextPos).toBeGreaterThan(rightPos);
    expect(togglePos).toBeGreaterThan(nextPos);
    expect(rightHtml).not.toContain("Middle elements inspected");

    // Footer reserves same h-[84px] slot with Run complete + Start new run
    expect(rightHtml).toContain("Run complete");
    expect(rightHtml).toContain("Start new run");
    expect(rightHtml).toContain("Turn 1 of 3 · Hints used: 0");
    expect(rightHtml).toContain("h-[84px]");
  });

  it("expands worked solution automatically when learner needed solution", () => {
    const completedFail: RunState = {
      status: "COMPLETED",
      turnCount: 3,
      maxTurns: 3,
      hintsUsed: 2,
      maxHints: 2,
      clarificationUsed: false,
      lastHintLevel: 2,
      messages: [
        {
          id: "t3",
          role: "tutor",
          content: "Worked solution",
          turn: 3,
          actionBadge: "Worked Solution",
          classification: "INCORRECT",
          timestamp: "2026-01-01T00:00:03Z",
        },
      ],
      summary: {
        label: "Getting Started",
        evidenceExplanation: "You started with mid = 4.",
        recommendedNextStep: "Trace target 12 next.",
        completedBy: "MAX_TURNS_EXCEEDED",
      },
    };

    const rightHtml = renderTutor(completedFail);
    expect(rightHtml).toContain("Getting Started");
    expect(rightHtml).toContain("Worked solution");
    expect(rightHtml).toContain("Middle elements inspected");
    expect(rightHtml).not.toContain("Show worked solution");
    expect(rightHtml).toContain("Turn 3 of 3 · Hints used: 2");
  });
});
