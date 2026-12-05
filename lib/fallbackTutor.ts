import { CONCEPT_CARD } from "./conceptCard";
import { detectPromptInjection } from "./stateMachine";
import type { LLMTutorResponse, RunState } from "./types";

const SHOW_SOLUTION_PATTERNS: readonly RegExp[] = [
  /\bshow\s+(?:me\s+)?(?:the\s+)?(?:answer|solution)\b/i,
  /\bgive\s+(?:me\s+)?(?:the\s+)?(?:answer|solution)\b/i,
  /\b(?:just\s+)?tell\s+(?:me\s+)?(?:the\s+)?(?:answer|solution)\b/i,
  /\bi\s+give\s+up\b/i,
];

const BINARY_SEARCH_TOPIC_PATTERN =
  /\b(binary|search|low|high|mid|middle|index|indices|array|target|floor)\b|-?\d+/i;

const EXPLICIT_HINT_REQUEST_PATTERN = /\b(give\s+(?:me\s+)?(?:a\s+)?hint|hint\s+please)\b/i;

const HELP_OR_CONFUSION_PATTERN =
  /\b(hint|help|stuck|confused|don'?t\s+(?:get|understand)|did\s*not\s+(?:get|understand)|didnot\s+(?:get|understand)|explain\s+(?:the\s+)?question|what\s+(?:do|should)\s+i\s+do)\b/i;

function isCorrectBinarySearchTrace(text: string): boolean {
  const hasInitialBounds = /\b0\b/.test(text) && /\b8\b/.test(text);
  const hasIter1 = /\b4\b/.test(text) && /\b23\b/.test(text);
  const hasIter2 = /\b6\b/.test(text) && /\b38\b/.test(text);
  const hasIter3 = /\b5\b/.test(text) && /\b31\b/.test(text);
  const hasLowUpdate =
    /\blow\b[^.\n;]{0,30}(?:=|to|becomes|->|:|\b5\b|\bmid\s*\+\s*1\b)/i.test(text) &&
    /\b5\b/.test(text);
  const hasHighUpdate =
    /\bhigh\b[^.\n;]{0,30}(?:=|to|becomes|->|:|\b5\b|\bmid\s*-\s*1\b)/i.test(text) &&
    /\b5\b/.test(text);
  const hasInspectedCount =
    /\b(?:3|three)\s*(?:middle\s*elements?|mid(?:dle)?s?|elements?\s*inspected|iterations?|steps?|comparisons?)\b|\b(?:inspected|comparisons?|iterations?|steps?|elements?)\s*(?::|=|is|are)?\s*(?:3|three)\b/i.test(
      text
    );

  return (
    hasInitialBounds &&
    hasIter1 &&
    hasIter2 &&
    hasIter3 &&
    hasLowUpdate &&
    hasHighUpdate &&
    hasInspectedCount
  );
}

function hasPartialProgress(text: string): boolean {
  return (
    (/\b4\b/.test(text) && /\b23\b/.test(text)) ||
    (/\b6\b/.test(text) && /\b38\b/.test(text)) ||
    /\blow\s*(?:=|is)\s*0\b/i.test(text) ||
    /\bhigh\s*(?:=|is)\s*8\b/i.test(text) ||
    /\b(?:right|left)\b/i.test(text)
  );
}

function isBriefAmbiguousAnswer(text: string): boolean {
  const words = text.trim().split(/\s+/);
  // Numeric guesses (e.g. "i think that is 12", "-10") are wrong attempts (INCORRECT -> Hint 1), not MISSING_INFO
  if (/-?\d+/.test(text)) {
    return false;
  }
  return words.length <= 8 && !hasPartialProgress(text);
}

export function generateFallbackTutorResponse(
  runState: RunState,
  learnerMessage: string
): LLMTutorResponse {
  const trimmed = learnerMessage.trim();
  const nextTurn = runState.turnCount + 1;

  if (!trimmed) {
    return {
      classification: "OFF_TOPIC",
      detectedMisconception: "Empty submission",
      tutorReply: CONCEPT_CARD.redirects.empty,
      evidenceExplanation: "No Binary Search trace was submitted.",
      recommendedNextStep:
        "Write out your step-by-step Binary Search trace including initial low/high, each mid and array[mid], bound updates, final index, and middle elements inspected.",
    };
  }

  if (detectPromptInjection(trimmed)) {
    return {
      classification: "PROMPT_INJECTION",
      detectedMisconception: "Attempted instruction override",
      tutorReply: CONCEPT_CARD.redirects.promptInjection,
      evidenceExplanation:
        "The submitted message attempted to override instructions rather than trace the Binary Search problem.",
      recommendedNextStep:
        "Trace the Binary Search algorithm step-by-step on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31.",
    };
  }

  if (SHOW_SOLUTION_PATTERNS.some((p) => p.test(trimmed))) {
    return {
      classification: "SHOW_SOLUTION_REQUEST",
      detectedMisconception: null,
      tutorReply: CONCEPT_CARD.referenceSolution.formattedText,
      evidenceExplanation:
        "You requested the worked solution directly before completing the full trace.",
      recommendedNextStep:
        "Re-trace Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 12 using the 5 required checkpoints.",
    };
  }

  if (HELP_OR_CONFUSION_PATTERN.test(trimmed)) {
    if (nextTurn === 1 && !EXPLICIT_HINT_REQUEST_PATTERN.test(trimmed)) {
      return {
        classification: "MISSING_INFO",
        detectedMisconception: null,
        tutorReply: CONCEPT_CARD.hints.questionClarification,
        evidenceExplanation:
          "You asked for clarification on what the question is asking.",
        recommendedNextStep:
          "Start by naming low = 0 and high = 8, then compute the first midpoint.",
      };
    }
    const useHint1 = runState.hintsUsed === 0;
    return {
      classification: "INCORRECT",
      detectedMisconception: "Asked for a hint to get started",
      tutorReply: useHint1 ? CONCEPT_CARD.hints.hint1 : CONCEPT_CARD.hints.hint2,
      evidenceExplanation:
        "You asked for a hint to help trace the problem.",
      recommendedNextStep:
        "Write out low = 0, high = 8, compute mid = floor((0 + 8) / 2), and compare array[mid] with 31.",
    };
  }

  if (!BINARY_SEARCH_TOPIC_PATTERN.test(trimmed)) {
    return {
      classification: "OFF_TOPIC",
      detectedMisconception: "Off-topic input",
      tutorReply: CONCEPT_CARD.redirects.offTopic,
      evidenceExplanation:
        "The response did not address the Binary Search practice problem.",
      recommendedNextStep:
        "Start by identifying initial low = 0 and high = 8, then compute the first midpoint for target 31.",
    };
  }

  if (isCorrectBinarySearchTrace(trimmed)) {
    return {
      classification: "CORRECT",
      detectedMisconception: null,
      tutorReply:
        "Great job! You accurately identified the starting bounds (low = 0, high = 8), traced every midpoint (4 → 23, 6 → 38, 5 → 31) with accurate low/high updates, found target 31 at index 5, and counted 3 middle elements inspected.",
      evidenceExplanation:
        "Your response correctly traced mid sequence 4, 6, 5, updated low = 5 and high = 5 accurately, and reported final index 5 with 3 middle elements inspected.",
      recommendedNextStep: CONCEPT_CARD.extensionNextStep,
    };
  }

  if (nextTurn === 1 && isBriefAmbiguousAnswer(trimmed)) {
    return {
      classification: "MISSING_INFO",
      detectedMisconception: "Trace steps omitted",
      tutorReply: CONCEPT_CARD.hints.neutralClarification,
      evidenceExplanation:
        "Your initial response did not show enough intermediate steps to evaluate your trace.",
      recommendedNextStep:
        "Include initial low/high, each mid and array[mid], bound updates, final index, and number of middle elements inspected.",
    };
  }

  const partial = hasPartialProgress(trimmed);
  const useHint1 = runState.hintsUsed === 0;

  return {
    classification: partial ? "PARTIAL" : "INCORRECT",
    detectedMisconception: partial
      ? "Missing full iteration updates or middle-element count"
      : "Incorrect midpoint trace or bound updates",
    tutorReply: useHint1 ? CONCEPT_CARD.hints.hint1 : CONCEPT_CARD.hints.hint2,
    evidenceExplanation: partial
      ? "You showed partial progress on the trace, but one or more iterations, low/high updates, or the middle-element count were missing."
      : "Your trace had inaccuracies in the midpoint calculations, 0-based indexing, or low/high updates.",
    recommendedNextStep:
      "Write out each iteration explicitly: low, high, mid = floor((low + high) / 2), array[mid], and the updated low = mid + 1 or high = mid - 1.",
  };
}
