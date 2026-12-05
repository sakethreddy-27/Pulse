// @vitest-environment jsdom
import axe from "axe-core";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ConceptCardPanel } from "@/components/ConceptCardPanel";
import { TutorChat } from "@/components/TutorChat";
import { CONCEPT_CARD } from "@/lib/conceptCard";
import { createInitialRunState } from "@/lib/stateMachine";
import type { RunState } from "@/lib/types";

async function runAxeOnHtml(html: string) {
  document.body.innerHTML = `<main>${html}</main>`;
  const results = await axe.run(document.body, {
    rules: {
      "color-contrast": { enabled: false }, // JSDOM does not compute CSS custom properties
    },
  });
  return results.violations;
}

describe("Accessibility (axe-core) across all run states", () => {
  it("reports zero axe violations in empty state and labels target cell", async () => {
    const state = createInitialRunState();
    const html =
      renderToStaticMarkup(<ConceptCardPanel />) +
      renderToStaticMarkup(
        <TutorChat
          runState={state}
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

    expect(html).toContain('aria-label="Index 5, value 31, target"');
    expect(html).not.toContain(">Active<");
    const violations = await runAxeOnHtml(html);
    expect(violations).toEqual([]);
  });

  it("reports zero axe violations in active hint state", async () => {
    const activeState: RunState = {
      status: "IN_PROGRESS",
      turnCount: 1,
      maxTurns: 3,
      hintsUsed: 1,
      maxHints: 2,
      clarificationUsed: false,
      lastHintLevel: 1,
      messages: [
        {
          id: "l1",
          role: "learner",
          content: "i think it is 12",
          turn: 1,
          timestamp: "2026-01-01T00:00:00Z",
        },
        {
          id: "t1",
          role: "tutor",
          content: CONCEPT_CARD.hints.hint1,
          turn: 1,
          actionBadge: "Hint 1",
          classification: "INCORRECT",
          timestamp: "2026-01-01T00:00:01Z",
        },
      ],
      summary: null,
    };

    const html = renderToStaticMarkup(
      <TutorChat
        runState={activeState}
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

    expect(html).toContain("Hint 1 of 2");
    expect(html).not.toContain(">Active<");
    const violations = await runAxeOnHtml(html);
    expect(violations).toEqual([]);
  });

  it("reports zero axe violations in completed state with worked solution", async () => {
    const completedState: RunState = {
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
          content: CONCEPT_CARD.referenceSolution.formattedText,
          turn: 3,
          actionBadge: "Worked Solution",
          classification: "INCORRECT",
          timestamp: "2026-01-01T00:00:03Z",
        },
      ],
      summary: {
        label: "Getting Started",
        evidenceExplanation: "After 3 turns, your trace was still missing steps.",
        recommendedNextStep: "Trace target 12 in [3, 8, 12, 17, 23, 31, 38, 42, 56].",
        completedBy: "MAX_TURNS_EXCEEDED",
      },
    };

    const html = renderToStaticMarkup(
      <TutorChat
        runState={completedState}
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

    expect(html).toContain("Start new run");
    expect(html).toContain("Worked solution");
    const violations = await runAxeOnHtml(html);
    expect(violations).toEqual([]);
  });
});
