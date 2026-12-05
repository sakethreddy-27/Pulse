import { retrieveConceptChunks } from "./conceptRetriever";
import type { RunState } from "./types";
import { buildClarifyPrompt } from "@/prompts/clarifyPrompt";
import { buildEvaluationRulesPrompt } from "@/prompts/evaluatePrompt";
import { buildHintPrompt } from "@/prompts/hintPrompt";
import { buildRedirectPrompt } from "@/prompts/redirectPrompt";
import {
  buildConceptCardContext,
  formatDelimitedLearnerInput,
} from "@/prompts/sharedContext";
import { buildSummaryPrompt } from "@/prompts/summaryPrompt";

/** Assembles the full system instruction from modular action prompts and RAG context. */
export function buildSystemPrompt(
  runState: RunState,
  learnerMessage = ""
): string {
  const nextTurn = runState.turnCount + 1;
  const nextHintLevel = runState.hintsUsed === 0 ? 1 : 2;
  const retrieved = retrieveConceptChunks(learnerMessage, runState);
  const priorTutorReplies = runState.messages
    .filter((m) => m.role === "tutor")
    .map((m) => `[Turn ${m.turn} - ${m.actionBadge ?? "Tutor"}]: ${m.content}`)
    .join("\n");

  return [
    buildRedirectPrompt(),
    "Your ONLY role is to evaluate the learner's response inside <learner_input> against the Concept Card below and return strict JSON matching the schema.",
    "",
    buildConceptCardContext(),
    "",
    "=== CURRENT RUN STATE ===",
    `- Upcoming Learner Turn: ${nextTurn} of ${runState.maxTurns}`,
    `- Hints Used So Far: ${runState.hintsUsed} of ${runState.maxHints}`,
    `- Clarification Used on Turn 1: ${runState.clarificationUsed ? "Yes" : "No"}`,
    `- Next Hint Level if Hint Needed: Hint ${nextHintLevel}`,
    priorTutorReplies
      ? `Prior Tutor Replies (DO NOT repeat these):\n${priorTutorReplies}`
      : "Prior Tutor Replies: None yet.",
    "",
    "=== RETRIEVED CONCEPT CARD KNOWLEDGE (RAG CONTEXT) ===",
    `Pedagogical Strategy: ${retrieved.pedagogicalStrategy}`,
    `Missing/Unverified Checkpoints in Latest Message: ${
      retrieved.missingCheckpoints.length > 0
        ? retrieved.missingCheckpoints.join("; ")
        : "None detected"
    }`,
    ...retrieved.chunks.map((chunk) => `- [${chunk.title}]: ${chunk.content}`),
    "",
    buildEvaluationRulesPrompt(),
    "",
    buildClarifyPrompt(),
    "",
    buildHintPrompt(),
    "",
    buildSummaryPrompt(),
  ].join("\n");
}

/** Formats conversation history and delimited learner input for the model call. */
export function buildConversationPrompt(
  runState: RunState,
  learnerMessage: string
): string {
  return formatDelimitedLearnerInput(runState, learnerMessage);
}
