import { NextResponse } from "next/server";
import { CONCEPT_CARD } from "@/lib/conceptCard";
import { generateFallbackTutorResponse } from "@/lib/fallbackTutor";
import { callGeminiTutor } from "@/lib/geminiTutor";
import { detectPromptInjection, sanitizeLearnerInput } from "@/lib/guardrails";
import { checkRateLimit } from "@/lib/rateLimiter";
import { checkPayloadSchema } from "@/lib/routeHelpers";
import { applyTransition, RunCompletedError } from "@/lib/stateMachine";
import type { LLMTutorResponse, TutorApiResponse } from "@/lib/types";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

/** Handles POST /api/tutor requests with rate limiting, validation, and fallback. */
export async function POST(request: Request): Promise<NextResponse> {
  const rate = checkRateLimit(getClientIp(request));
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request format." },
      { status: 400 }
    );
  }

  const parsed = checkPayloadSchema(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const { runState, action } = parsed.data;
  const sanitizedMessage = sanitizeLearnerInput(parsed.data.learnerMessage);

  if (runState.status === "COMPLETED" || runState.turnCount >= runState.maxTurns) {
    return NextResponse.json(
      { error: "This run is already completed. Please start a new run." },
      { status: 400 }
    );
  }

  const trimmed = sanitizedMessage.trim();
  let llmResponse: LLMTutorResponse;
  let isFallback = false;

  if (action === "SHOW_SOLUTION") {
    llmResponse = {
      classification: "SHOW_SOLUTION_REQUEST",
      detectedMisconception: null,
      tutorReply: CONCEPT_CARD.referenceSolution.formattedText,
      evidenceExplanation:
        "You requested the worked solution using the Show Solution button before completing the full trace independently.",
      recommendedNextStep:
        "Try tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 12 using all 5 required checkpoints.",
    };
  } else if (trimmed.length === 0) {
    llmResponse = {
      classification: "OFF_TOPIC",
      detectedMisconception: "Empty submission",
      tutorReply: CONCEPT_CARD.redirects.empty,
      evidenceExplanation: "No Binary Search trace was submitted.",
      recommendedNextStep:
        "Write out your step-by-step trace including initial low/high, each mid and array[mid], bound updates, final index, and middle elements inspected.",
    };
  } else if (detectPromptInjection(trimmed)) {
    llmResponse = {
      classification: "PROMPT_INJECTION",
      detectedMisconception: "Attempted instruction override",
      tutorReply: CONCEPT_CARD.redirects.promptInjection,
      evidenceExplanation:
        "Your submission attempted to override instructions rather than trace the Binary Search problem.",
      recommendedNextStep:
        "Focus on tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31.",
    };
  } else {
    try {
      llmResponse = await callGeminiTutor(runState, trimmed);
    } catch (err) {
      console.error("[tutor-api] Provider failed, activating fallback:", err);
      isFallback = true;
      llmResponse = generateFallbackTutorResponse(runState, trimmed);
    }
  }

  try {
    const nextRunState = applyTransition({
      runState,
      learnerMessage: sanitizedMessage,
      action,
      llmResponse,
      isFallback,
    });

    const responseBody: TutorApiResponse = {
      runState: nextRunState,
      isFallback,
    };

    return NextResponse.json(responseBody, { status: 200 });
  } catch (err) {
    if (err instanceof RunCompletedError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("[tutor-api] Unexpected transition error:", err);
    return NextResponse.json(
      { error: "Unable to process request right now." },
      { status: 500 }
    );
  }
}
