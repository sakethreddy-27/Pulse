import { CONCEPT_CARD } from "./conceptCard";
import {
  detectPromptInjection,
  sanitizeClarificationReply,
  sanitizeHintReply,
  sanitizeRedirectReply,
  sanitizeSecondPerson,
} from "./guardrails";
import type {
  ChatMessage,
  Classification,
  LearnerAction,
  LLMTutorResponse,
  RunState,
  StateMachineAction,
  TutorActionBadge,
  UnderstandingSummary,
} from "./types";

export { detectPromptInjection } from "./guardrails";

export class RunCompletedError extends Error {
  constructor(
    message = "This learning run is already completed. Start a new run to continue."
  ) {
    super(message);
    this.name = "RunCompletedError";
  }
}

/** Creates a fresh, zeroed RunState for a new Binary Search tutoring run. */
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

function makeMessageId(prefix: string, turn: number): string {
  return `${prefix}-t${turn}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildDefaultNextStep(llmResponse: LLMTutorResponse): string {
  const candidate = llmResponse.recommendedNextStep?.trim();
  if (candidate) return sanitizeSecondPerson(candidate);
  if (llmResponse.detectedMisconception?.trim()) {
    return "Focus on updating low = mid + 1 or high = mid - 1 after each comparison. Try tracing a search for 12 in [3, 8, 12, 17, 23, 31, 38, 42, 56].";
  }
  return "Try tracing a search for 12 in [3, 8, 12, 17, 23, 31, 38, 42, 56], writing down low, high, mid = floor((low + high) / 2), array[mid], and each bound update.";
}

function buildCorrectEvidence(
  runState: RunState,
  llmResponse: LLMTutorResponse
): string {
  const fromLlm = llmResponse.evidenceExplanation?.trim();
  if (fromLlm) return sanitizeSecondPerson(fromLlm);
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
  let evidenceExplanation = llmEvidence ? sanitizeSecondPerson(llmEvidence) : "";

  if (!evidenceExplanation) {
    if (completedBy === "SHOW_SOLUTION") {
      evidenceExplanation =
        action === "SHOW_SOLUTION"
          ? "You chose to view the worked solution before completing the full trace independently."
          : "You asked to see the worked solution before completing the full trace independently.";
    } else if (classification === "PROMPT_INJECTION") {
      evidenceExplanation =
        "Your final turn was a rule-override attempt rather than a Binary Search trace, so the worked solution was shown to wrap up the run.";
    } else if (classification === "OFF_TOPIC") {
      evidenceExplanation =
        "Your final turn did not include a Binary Search trace, so the worked solution was shown to wrap up the run.";
    } else {
      evidenceExplanation = `After 3 turns (${runState.hintsUsed} hint${runState.hintsUsed === 1 ? "" : "s"} used), your trace was still missing some required steps, so here is the full worked solution.`;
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

export interface TransitionResult {
  state: RunState;
  action: StateMachineAction;
}

function resolveEffectiveClassification(
  action: LearnerAction,
  trimmedInput: string,
  llmClassification: Classification
): { classification: Classification; isEmpty: boolean } {
  if (action === "SHOW_SOLUTION") {
    return { classification: "SHOW_SOLUTION_REQUEST", isEmpty: false };
  }
  if (trimmedInput.length === 0) {
    return { classification: "OFF_TOPIC", isEmpty: true };
  }
  if (detectPromptInjection(trimmedInput)) {
    return { classification: "PROMPT_INJECTION", isEmpty: false };
  }
  return { classification: llmClassification, isEmpty: false };
}

/** Pure state transition: computes the next RunState and discrete StateMachineAction. */
export function computeTransition({
  runState,
  learnerMessage,
  action,
  llmResponse,
  isFallback,
  now = new Date().toISOString(),
}: TransitionInput): TransitionResult {
  if (runState.status === "COMPLETED" || runState.turnCount >= runState.maxTurns) {
    throw new RunCompletedError();
  }

  const nextTurn = runState.turnCount + 1;
  const trimmedInput = learnerMessage.trim();
  const { classification: effectiveClassification, isEmpty: isEmptyInput } =
    resolveEffectiveClassification(action, trimmedInput, llmResponse.classification);

  const learnerChatMsg: ChatMessage = {
    id: makeMessageId("learner", nextTurn),
    role: "learner",
    content:
      action === "SHOW_SOLUTION"
        ? trimmedInput || "[Clicked Show Solution]"
        : trimmedInput || "[Empty message]",
    turn: nextTurn,
    timestamp: now,
  };

  let nextHintsUsed = runState.hintsUsed;
  let nextClarificationUsed = runState.clarificationUsed;
  let nextLastHintLevel = runState.lastHintLevel;
  let actionBadge: TutorActionBadge;
  let tutorReply: string;
  let summary: UnderstandingSummary | null = null;
  let stateAction: StateMachineAction;

  if (effectiveClassification === "CORRECT") {
    const label =
      runState.hintsUsed === 0 ? "Demonstrated Understanding" : "Developing";
    actionBadge = "Correct";
    tutorReply =
      llmResponse.tutorReply.trim() ||
      "Well done! Your trace accurately identifies the initial bounds, every midpoint and comparison update, final index 5, and 3 middle elements inspected.";
    summary = {
      label,
      evidenceExplanation: buildCorrectEvidence(runState, llmResponse),
      recommendedNextStep:
        llmResponse.recommendedNextStep?.trim() || CONCEPT_CARD.extensionNextStep,
      completedBy: "CORRECT",
    };
    stateAction = { type: "COMPLETE_CORRECT", label };
  } else if (effectiveClassification === "SHOW_SOLUTION_REQUEST") {
    actionBadge = "Worked Solution";
    tutorReply = CONCEPT_CARD.referenceSolution.formattedText;
    summary = buildWorkedSolutionSummary(
      runState,
      effectiveClassification,
      action,
      llmResponse,
      "SHOW_SOLUTION"
    );
    stateAction = { type: "REVEAL_SOLUTION", reason: "SHOW_SOLUTION" };
  } else if (nextTurn >= runState.maxTurns) {
    actionBadge = "Worked Solution";
    tutorReply = `You start with low = 0 and high = 8. Here is your complete step-by-step trace:\n\n${CONCEPT_CARD.referenceSolution.formattedText}`;
    summary = buildWorkedSolutionSummary(
      runState,
      effectiveClassification,
      action,
      llmResponse,
      "MAX_TURNS_EXCEEDED"
    );
    stateAction = { type: "REVEAL_SOLUTION", reason: "MAX_TURNS_EXCEEDED" };
  } else if (
    isEmptyInput ||
    effectiveClassification === "OFF_TOPIC" ||
    effectiveClassification === "PROMPT_INJECTION"
  ) {
    actionBadge = "Redirect";
    tutorReply = isEmptyInput
      ? CONCEPT_CARD.redirects.empty
      : effectiveClassification === "PROMPT_INJECTION"
        ? CONCEPT_CARD.redirects.promptInjection
        : sanitizeRedirectReply(llmResponse.tutorReply);
    stateAction = {
      type: "REDIRECT",
      reason: isEmptyInput
        ? "EMPTY"
        : effectiveClassification === "PROMPT_INJECTION"
          ? "PROMPT_INJECTION"
          : "OFF_TOPIC",
    };
  } else if (nextTurn === 1 && effectiveClassification === "MISSING_INFO") {
    nextClarificationUsed = true;
    actionBadge = "Clarifying Question";
    tutorReply = sanitizeClarificationReply(llmResponse.tutorReply);
    stateAction = { type: "ASK_CLARIFICATION" };
  } else if (runState.hintsUsed === 0) {
    nextHintsUsed = 1;
    nextLastHintLevel = 1;
    actionBadge = "Hint 1";
    tutorReply = sanitizeHintReply(llmResponse.tutorReply, 1);
    stateAction = { type: "GIVE_HINT", level: 1 };
  } else {
    nextHintsUsed = Math.min(2, runState.hintsUsed + 1);
    nextLastHintLevel = 2;
    actionBadge = "Hint 2";
    tutorReply = sanitizeHintReply(llmResponse.tutorReply, 2);
    stateAction = { type: "GIVE_HINT", level: 2 };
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

  const baseFields = {
    turnCount: nextTurn,
    maxTurns: 3 as const,
    hintsUsed: nextHintsUsed,
    maxHints: 2 as const,
    clarificationUsed: nextClarificationUsed,
    lastHintLevel: nextLastHintLevel,
    messages: [...runState.messages, learnerChatMsg, tutorChatMsg],
  };

  const nextState: RunState = summary
    ? { ...baseFields, status: "COMPLETED", summary }
    : { ...baseFields, status: "IN_PROGRESS", summary: null };

  return { state: nextState, action: stateAction };
}

/** Applies a state transition and returns the updated RunState. */
export function applyTransition(input: TransitionInput): RunState {
  return computeTransition(input).state;
}
