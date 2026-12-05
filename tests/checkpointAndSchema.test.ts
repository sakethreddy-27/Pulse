import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/tutor/route";
import {
  binarySearchIndex,
  evaluateTraceCheckpoints,
} from "@/lib/checkpointEvaluator";
import { REFERENCE_VALUES } from "@/lib/conceptCard";
import * as geminiTutorModule from "@/lib/geminiTutor";
import { sanitizeLearnerInput } from "@/lib/guardrails";
import { resetRateLimiter } from "@/lib/rateLimiter";
import { createInitialRunState } from "@/lib/stateMachine";
import {
  LLMTutorResponseSchema,
  TutorRequestPayloadSchema,
} from "@/schemas/tutorSchemas";

const generateContentMock = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
  },
}));

describe("Checkpoint Evaluator & Binary Search Reference", () => {
  it("accepts complete sample trace and rejects partial/linear traces", () => {
    const complete = evaluateTraceCheckpoints(
      "low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 is greater, so low = 5. Iteration 2: mid = 6, array[6] = 38, 31 is smaller, so high = 5. Iteration 3: mid = 5, array[5] = 31, found at index 5. Three middle elements inspected."
    );
    expect(complete.isComplete).toBe(true);

    const partial = evaluateTraceCheckpoints(
      "The first mid is 4 and the value is 23. Since 31 is bigger I go right. It ends at index 5."
    );
    expect(partial.isComplete).toBe(false);
    expect(partial.hasPartialProgress).toBe(true);

    const linear = evaluateTraceCheckpoints(
      "Binary Search checks 3, 8, 12, 17, 23 and 31 one by one, so 6 elements are inspected."
    );
    expect(linear.isComplete).toBe(false);
  });

  it("verifies binarySearchIndex on reference, empty, and single-element arrays", () => {
    expect(binarySearchIndex(REFERENCE_VALUES.array, REFERENCE_VALUES.target)).toBe(
      REFERENCE_VALUES.finalIndex
    );
    expect(binarySearchIndex([], 9)).toBe(-1);
    expect(binarySearchIndex([8], 8)).toBe(0);
    expect(binarySearchIndex([1, 4, 7, 10, 13], 6)).toBe(-1);
  });
});

describe("Zod Schema Validation & Input Sanitization", () => {
  it("validates valid LLMTutorResponse and rejects missing, wrong-type, and extra fields", () => {
    const valid = LLMTutorResponseSchema.safeParse({
      classification: "CORRECT",
      detectedMisconception: null,
      tutorReply: "Great work!",
      evidenceExplanation: "All steps matched.",
      recommendedNextStep: "Try target 25.",
    });
    expect(valid.success).toBe(true);

    expect(
      LLMTutorResponseSchema.safeParse({ classification: "CORRECT" }).success
    ).toBe(false);
    expect(
      LLMTutorResponseSchema.safeParse({
        classification: "UNKNOWN",
        detectedMisconception: null,
        tutorReply: "Hi",
        evidenceExplanation: null,
        recommendedNextStep: null,
      }).success
    ).toBe(false);
    expect(
      LLMTutorResponseSchema.safeParse({
        classification: "CORRECT",
        detectedMisconception: null,
        tutorReply: "Ok",
        evidenceExplanation: null,
        recommendedNextStep: null,
        extraSecretField: "unexpected",
      }).success
    ).toBe(false);
    expect(
      TutorRequestPayloadSchema.safeParse({
        runState: createInitialRunState(),
        learnerMessage: 123,
      }).success
    ).toBe(false);
    expect(
      TutorRequestPayloadSchema.safeParse({
        runState: createInitialRunState(),
        learnerMessage: "hi",
        extraField: true,
      }).success
    ).toBe(false);
  });

  it("strips control characters and caps at 500 characters", () => {
    const dirty = "hello\u0000world\u0007";
    expect(sanitizeLearnerInput(dirty)).toBe("helloworld");
    expect(sanitizeLearnerInput("x".repeat(600)).length).toBe(500);
  });
});

describe("Gemini SDK Retry, Failover & Provider Failure Resilience", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-key-only";
    geminiTutorModule.resetModelCooldowns();
    generateContentMock.mockReset();
  });

  afterEach(() => {
    process.env.GEMINI_API_KEY = originalKey;
    vi.restoreAllMocks();
    resetRateLimiter();
  });

  it("retries once on malformed JSON and succeeds on second attempt", async () => {
    generateContentMock
      .mockResolvedValueOnce({ text: "{not-valid-json" })
      .mockResolvedValueOnce({
        text: JSON.stringify({
          classification: "INCORRECT",
          detectedMisconception: "Guessed wrong value",
          tutorReply: "Compute the first midpoint using floor((low + high) / 2).",
          evidenceExplanation: null,
          recommendedNextStep: null,
        }),
      });

    const result = await geminiTutorModule.callGeminiTutor(
      createInitialRunState(),
      "it is 12"
    );
    expect(generateContentMock).toHaveBeenCalledTimes(2);
    expect(result.classification).toBe("INCORRECT");
  });

  it("fails over across overloaded models and succeeds on healthy fallback model", async () => {
    generateContentMock
      .mockRejectedValueOnce(new Error("503 Unavailable"))
      .mockRejectedValueOnce(new Error("503 Unavailable"))
      .mockResolvedValueOnce({
        text: JSON.stringify({
          classification: "CORRECT",
          detectedMisconception: null,
          tutorReply: "Spot on!",
          evidenceExplanation: "Accurate trace.",
          recommendedNextStep: "Try target 25.",
        }),
      });

    const result = await geminiTutorModule.callGeminiTutor(
      createInitialRunState(),
      "complete trace"
    );
    expect(generateContentMock).toHaveBeenCalledTimes(3);
    expect(result.classification).toBe("CORRECT");
  });

  it.each([
    "Request timed out",
    "429 Too Many Requests",
    "500 Internal Server Error",
    "Malformed JSON",
    "Empty response",
  ])("returns labelled fallback on provider failure: %s", async (reason) => {
    vi.spyOn(geminiTutorModule, "callGeminiTutor").mockRejectedValue(
      new geminiTutorModule.GeminiTutorError(reason)
    );

    const req = new Request("http://localhost:3000/api/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        runState: createInitialRunState(),
        learnerMessage: "mid = 4, value 23",
        action: "SUBMIT_MESSAGE",
      }),
    });

    const res = await POST(req);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.isFallback).toBe(true);
    expect(json.runState.turnCount).toBe(1);
    expect(json.runState.hintsUsed).toBe(1);
  });
});
