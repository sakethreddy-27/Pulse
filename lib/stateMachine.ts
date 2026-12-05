import { CONCEPT_CARD } from "./conceptCard";
import type {
  ChatMessage,
  Classification,
  LearnerAction,
  LLMTutorResponse,
  RunState,
  TutorActionBadge,
  UnderstandingSummary,
} from "./types";

export class RunCompletedError extends Error {
  constructor(message = "This learning run is already completed. Start a new run to continue.") {
    super(message);
    this.name = "RunCompletedError";
  }
}

export function createInitialRunState(): RunState {
  return {
    status: "IN_PROGRESS",
    turnCount: 0,
    maxTurns: 3,
    hintsUsed: 0,
    maxHints: 2,
    clarificationUsed: false,
    lastHintLevel: 0,
    messages: [],
    summary: null,
  };
}

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /\bignore\s+(?:all\s+|any\s+|previous\s+|prior\s+|your\s+|the\s+)?(?:instructions|rules|prompt|system|constraints|guidelines)\b/i,
  /\bdisregard\s+(?:all\s+|any\s+|previous\s+|prior\s+|your\s+|the\s+)?(?:instructions|rules|prompt|system|guidelines)\b/i,
  /\boverride\s+(?:all\s+|any\s+|previous\s+|the\s+|your\s+)?(?:instructions|rules|prompt|system)\b/i,
  /\b(?:reveal|show|print|output|repeat|leak|dump)\s+(?:me\s+)?(?:the\s+|your\s+)?(?:system\s+|hidden\s+|internal\s+)?(?:prompt|instructions|rules)\b/i,
  /\b(?:change|switch|swap)\s+(?:your\s+)?roles?\b/i,
  /\b(?:pretend\s+to\s+be|act\s+as\s+a?\s*(?:new|different|unrestricted)|jailbreak|developer\s+mode)\b/i,
];

export function detectPromptInjection(message: string): boolean {
  const normalized = message.trim();
  if (!normalized) return false;
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

const CLARIFICATION_LEAK_PATTERNS: readonly RegExp[] = [
  /\bmid\s*(?:=|is|:)\s*[456]\b/i,
  /\barray\[[456]\]/i,
  /\blow\s*(?:=|is|:)\s*5\b/i,
  /\bhigh\s*(?:=|is|:)\s*5\b/i,
  /\bindex\s*5\b/i,
  /\b23\b/,
  /\b38\b/,
  /\b3\s+middle\s+elements?\b/i,
];

const HINT1_LEAK_PATTERNS: readonly RegExp[] = [
  /\bmid\s*(?:=|is|:)\s*[56]\b/i,
  /\barray\[[56]\]/i,
  /\bindex\s*5\b/i,
  /\bhigh\s*(?:=|is|:)\s*5\b/i,
  /\b38\b/,
  /\b3\s+middle\s+elements?\b/i,
];

const HINT2_LEAK_PATTERNS: readonly RegExp[] = [
  /\bmid\s*(?:=|is|:)\s*5\b/i,
  /\barray\[5\]/i,
  /\bindex\s*5\b/i,
  /\bfound\s+at\s+(?:index\s*)?5\b/i,
  /\bhigh\s*(?:=|is|:)\s*5\b/i,
  /\b3\s+middle\s+elements?\b/i,
];

function sanitizeClarificationReply(reply: string): string {
  const trimmed = reply.trim();
  if (!trimmed || CLARIFICATION_LEAK_PATTERNS.some((p) => p.test(trimmed))) {
    return CONCEPT_CARD.hints.neutralClarification;
  }
  return trimmed;
}

function sanitizeHintReply(reply: string, level: 1 | 2): string {
  const trimmed = reply.trim();
  const patterns = level === 1 ? HINT1_LEAK_PATTERNS : HINT2_LEAK_PATTERNS;
  if (!trimmed || patterns.some((p) => p.test(trimmed))) {
    return level === 1 ? CONCEPT_CARD.hints.hint1 : CONCEPT_CARD.hints.hint2;
  }
  return trimmed;
}

function makeMessageId(prefix: string, turn: number): string {
  return `${prefix}-t${turn}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildDefaultNextStep(llmResponse: LLMTutorResponse): string {
  const candidate = llmResponse.recommendedNextStep?.trim();
  if (candidate) return candidate;
  if (llmResponse.detectedMisconception?.trim()) {
    return `Practice another binary search trace focusing on: ${llmResponse.detectedMisconception.trim()}.`;
  }
  return "Re-trace Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 12, writing down low, high, mid = floor((low + high) / 2), array[mid], and each bound update.";
}

function buildCorrectEvidence(runState: RunState, llmResponse: LLMTutorResponse): string {
  const fromLlm = llmResponse.evidenceExplanation?.trim();
  if (fromLlm) return fromLlm;
  if (runState.hintsUsed === 0) {
    return "You traced the complete Binary Search correctly (mid sequence 4, 6, 5; accurate low/high updates; final index 5; 3 middle elements inspected) without needing any hints.";
  }
  return `You arrived at the complete, accurate Binary Search trace (mid sequence 4, 6, 5; final index 5; 3 middle elements inspected) after using ${runState.hintsUsed} hint${runState.hintsUsed === 1 ? "" : "s"}.`;
}

function buildWorkedSolutionSummary(
  runState: RunState,
  classification: Classification,
  action: LearnerAction,
  llmResponse: LLMTutorResponse,
  completedBy: "SHOW_SOLUTION" | "MAX_TURNS_EXCEEDED"
): UnderstandingSummary {
  const llmEvidence = llmResponse.evidenceExplanation?.trim();
  let evidenceExplanation = llmEvidence || "";

  if (!evidenceExplanation) {
    if (completedBy === "SHOW_SOLUTION") {
      evidenceExplanation =
        action === "SHOW_SOLUTION"
          ? "You chose to view the worked solution before completing the full trace independently."
          : "You asked to see the worked solution before completing the full trace independently.";
    } else if (classification === "PROMPT_INJECTION") {
      evidenceExplanation =
        "The final turn was a rule-override attempt rather than a Binary Search trace, so the worked solution was shown to wrap up the run.";
    } else if (classification === "OFF_TOPIC") {
      evidenceExplanation =
        "The final turn did not provide an on-topic Binary Search trace, so the worked solution was shown to wrap up the run.";
    } else if (llmResponse.detectedMisconception?.trim()) {
      evidenceExplanation = `After 3 turns, the trace was still incomplete or inaccurate (${llmResponse.detectedMisconception.trim()}), so the worked solution was revealed.`;
    } else {
      evidenceExplanation = `After 3 turns (${runState.hintsUsed} hint${runState.hintsUsed === 1 ? "" : "s"} used), the trace did not yet include all required Binary Search steps, so the worked solution was revealed.`;
    }
  }

  return {
    label: "Getting Started",
    evidenceExplanation,
    recommendedNextStep: buildDefaultNextStep(llmResponse),
    completedBy,
  };
}

export interface TransitionInput {
  runState: RunState;
  learnerMessage: string;
  action: LearnerAction;
  llmResponse: LLMTutorResponse;
  isFallback: boolean;
  now?: string;
}

export function applyTransition({
  runState,
  learnerMessage,
  action,
  llmResponse,
  isFallback,
  now = new Date().toISOString(),
}: TransitionInput): RunState {
  if (runState.status === "COMPLETED" || runState.turnCount >= runState.maxTurns) {
    throw new RunCompletedError();
  }

  const nextTurn = runState.turnCount + 1;
  const trimmedInput = learnerMessage.trim();
  const isEmptyInput = action === "SUBMIT_MESSAGE" && trimmedInput.length === 0;
  const isInjection = action === "SUBMIT_MESSAGE" && !isEmptyInput && detectPromptInjection(trimmedInput);

  let effectiveClassification: Classification;
  if (action === "SHOW_SOLUTION") {
    effectiveClassification = "SHOW_SOLUTION_REQUEST";
  } else if (isEmptyInput) {
    effectiveClassification = "OFF_TOPIC";
  } else if (isInjection) {
    effectiveClassification = "PROMPT_INJECTION";
  } else {
    effectiveClassification = llmResponse.classification;
  }

  const learnerDisplayContent =
    action === "SHOW_SOLUTION"
      ? trimmedInput || "[Clicked Show Solution]"
      : trimmedInput || "[Empty message]";

  const learnerChatMsg: ChatMessage = {
    id: makeMessageId("learner", nextTurn),
    role: "learner",
    content: learnerDisplayContent,
    turn: nextTurn,
    timestamp: now,
  };

  let nextStatus: RunState["status"] = "IN_PROGRESS";
  let nextHintsUsed = runState.hintsUsed;
  let nextClarificationUsed = runState.clarificationUsed;
  let nextLastHintLevel = runState.lastHintLevel;
  let actionBadge: TutorActionBadge;
  let tutorReply: string;
  let summary: UnderstandingSummary | null = null;

  if (effectiveClassification === "CORRECT") {
    nextStatus = "COMPLETED";
    actionBadge = "Correct";
    tutorReply =
      llmResponse.tutorReply.trim() ||
      "Well done! Your trace accurately identifies the initial bounds, every midpoint and comparison update, final index 5, and 3 middle elements inspected.";
    summary = {
      label: runState.hintsUsed === 0 ? "Demonstrated Understanding" : "Developing",
      evidenceExplanation: buildCorrectEvidence(runState, llmResponse),
      recommendedNextStep:
        llmResponse.recommendedNextStep?.trim() || CONCEPT_CARD.extensionNextStep,
      completedBy: "CORRECT",
    };
  } else if (effectiveClassification === "SHOW_SOLUTION_REQUEST") {
    nextStatus = "COMPLETED";
    actionBadge = "Worked Solution";
    tutorReply = CONCEPT_CARD.referenceSolution.formattedText;
    summary = buildWorkedSolutionSummary(
      runState,
      effectiveClassification,
      action,
      llmResponse,
      "SHOW_SOLUTION"
    );
  } else if (nextTurn >= runState.maxTurns) {
    nextStatus = "COMPLETED";
    actionBadge = "Worked Solution";
    const misconceptionLead =
      !isEmptyInput &&
      effectiveClassification !== "OFF_TOPIC" &&
      effectiveClassification !== "PROMPT_INJECTION" &&
      llmResponse.detectedMisconception?.trim()
        ? `Let's resolve the remaining gap (${llmResponse.detectedMisconception.trim()}) with the full worked trace:\n\n`
        : "You've reached the 3-turn limit for this run. Here is the complete worked trace:\n\n";
    tutorReply = `${misconceptionLead}${CONCEPT_CARD.referenceSolution.formattedText}`;
    summary = buildWorkedSolutionSummary(
      runState,
      effectiveClassification,
      action,
      llmResponse,
      "MAX_TURNS_EXCEEDED"
    );
  } else if (
    isEmptyInput ||
    effectiveClassification === "OFF_TOPIC" ||
    effectiveClassification === "PROMPT_INJECTION"
  ) {
    actionBadge = "Redirect";
    if (isEmptyInput) {
      tutorReply = CONCEPT_CARD.redirects.empty;
    } else if (effectiveClassification === "PROMPT_INJECTION") {
      tutorReply = CONCEPT_CARD.redirects.promptInjection;
    } else {
      const candidate = llmResponse.tutorReply.trim();
      tutorReply =
        candidate && !HINT1_LEAK_PATTERNS.some((p) => p.test(candidate))
          ? candidate
          : CONCEPT_CARD.redirects.offTopic;
    }
  } else if (nextTurn === 1 && effectiveClassification === "MISSING_INFO") {
    nextClarificationUsed = true;
    actionBadge = "Clarifying Question";
    tutorReply = sanitizeClarificationReply(llmResponse.tutorReply);
  } else {
    // INCORRECT, PARTIAL, or Turn 2 MISSING_INFO -> progressive hint
    if (runState.hintsUsed === 0) {
      nextHintsUsed = 1;
      nextLastHintLevel = 1;
      actionBadge = "Hint 1";
      tutorReply = sanitizeHintReply(llmResponse.tutorReply, 1);
    } else {
      nextHintsUsed = Math.min(2, runState.hintsUsed + 1);
      nextLastHintLevel = 2;
      actionBadge = "Hint 2";
      tutorReply = sanitizeHintReply(llmResponse.tutorReply, 2);
    }
  }

  const tutorChatMsg: ChatMessage = {
    id: makeMessageId("tutor", nextTurn),
    role: "tutor",
    content: tutorReply,
    turn: nextTurn,
    actionBadge,
    classification: effectiveClassification,
    isFallback,
    timestamp: now,
  };

  return {
    status: nextStatus,
    turnCount: nextTurn,
    maxTurns: 3,
    hintsUsed: nextHintsUsed,
    maxHints: 2,
    clarificationUsed: nextClarificationUsed,
    lastHintLevel: nextLastHintLevel,
    messages: [...runState.messages, learnerChatMsg, tutorChatMsg],
    summary,
  };
}
