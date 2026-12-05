// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { POST } from "@/app/api/tutor/route";
import * as geminiTutorModule from "@/lib/geminiTutor";
import { resetRateLimiter } from "@/lib/rateLimiter";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

describe("Keyboard-Only End-to-End Run", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);

    // Mock scrollIntoView for jsdom
    Element.prototype.scrollIntoView = vi.fn();

    vi.spyOn(geminiTutorModule, "callGeminiTutor")
      .mockResolvedValueOnce({
        classification: "INCORRECT",
        detectedMisconception: "Guessed wrong value",
        tutorReply:
          "Start with low = 0 and high = 8. Compute mid = floor((low + high) / 2). What index do you check first?",
        evidenceExplanation: null,
        recommendedNextStep: null,
      })
      .mockResolvedValueOnce({
        classification: "CORRECT",
        detectedMisconception: null,
        tutorReply: "Great recovery! Your full trace is accurate.",
        evidenceExplanation:
          "You corrected your trace after Hint 1 and gave mid sequence 4, 6, 5, final index 5, and 3 elements inspected.",
        recommendedNextStep:
          "Trace Binary Search for absent target 25 on the same array.",
      });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        const req = new Request("http://localhost:3000/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: init?.body,
        });
        const res = await POST(req);
        const json = await res.json();
        return new Response(JSON.stringify(json), {
          status: res.status,
          headers: { "Content-Type": "application/json" },
        });
      })
    );
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    resetRateLimiter();
  });

  it("completes a run from Turn 1 wrong -> Hint 1 -> Turn 2 correct -> Developing -> Start new run via keyboard", async () => {
    await act(async () => {
      root.render(<HomePage />);
    });

    // Skip link & Details Escape behavior
    const skipLink = container.querySelector('a[href="#conversation-thread"]');
    expect(skipLink?.textContent).toBe("Skip to conversation");

    const detailsBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "Details"
    );
    expect(detailsBtn?.getAttribute("aria-expanded")).toBe("false");
    await act(async () => {
      detailsBtn?.click();
    });
    expect(detailsBtn?.getAttribute("aria-expanded")).toBe("true");
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(detailsBtn?.getAttribute("aria-expanded")).toBe("false");

    // Shift+Enter should NOT submit; Enter submits Turn 1
    const getTextarea = () =>
      container.querySelector(
        "#learner-response-input"
      ) as HTMLTextAreaElement;

    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      "value"
    )?.set;

    await act(async () => {
      const ta = getTextarea();
      ta.focus();
      nativeInputValueSetter?.call(ta, "it is 12");
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      getTextarea().dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          shiftKey: true,
          bubbles: true,
        })
      );
    });
    expect(container.textContent).toContain("Turn 0 of 3");

    await act(async () => {
      getTextarea().dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
    });

    expect(container.textContent).toContain("Turn 1 of 3 · Hints left: 1");
    expect(container.textContent).toContain("Hint 1 of 2");
    expect(document.activeElement).toBe(getTextarea());

    // Turn 2: Enter valid trace -> Developing, focus moves to Start new run
    await act(async () => {
      const ta = getTextarea();
      nativeInputValueSetter?.call(
        ta,
        "low=0, high=8, mid=4 (23) -> low=5, mid=6 (38) -> high=5, mid=5 (31). Index 5, 3 inspected."
      );
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      getTextarea().dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
    });

    expect(container.textContent).toContain("Turn 2 of 3 · Hints left: 1");
    expect(container.textContent).toContain("Developing");
    expect(container.textContent).toContain("This run is complete.");

    const startNewRunBtn = Array.from(
      container.querySelectorAll("button")
    ).find((b) => b.textContent === "Start new run");
    expect(startNewRunBtn).toBeDefined();
    expect(document.activeElement).toBe(startNewRunBtn);

    // Activate Start new run -> resets turn and hint counters cleanly
    await act(async () => {
      startNewRunBtn?.click();
    });
    expect(container.textContent).toContain("Turn 0 of 3 · Hints left: 2");
  });
});
