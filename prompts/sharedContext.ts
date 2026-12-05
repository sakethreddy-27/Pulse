import { CONCEPT_CARD, REFERENCE_VALUES } from "@/lib/conceptCard";
import type { RunState } from "@/lib/types";

/** Builds the shared Concept Card grounding block for system prompts. */
export function buildConceptCardContext(): string {
  return [
    "=== CONCEPT CARD (SINGLE SOURCE OF TRUTH) ===",
    `Topic: ${CONCEPT_CARD.topic}`,
    `Practice Array (0-indexed): [${REFERENCE_VALUES.array.join(", ")}]`,
    `Target Element: ${REFERENCE_VALUES.target}`,
    "Required Learner Explanation Elements:",
    ...CONCEPT_CARD.requiredItems.map((item, idx) => `${idx + 1}. ${item}`),
    "",
    "Exact Reference Trace:",
    CONCEPT_CARD.referenceSolution.formattedText,
    "",
    `Grading Acceptance Rule: ${CONCEPT_CARD.acceptanceRule}`,
    "Do NOT introduce unrelated topics, external datasets, or additional learning material.",
  ].join("\n");
}

/** Wraps untrusted learner text in explicit data delimiters. */
export function formatDelimitedLearnerInput(
  runState: RunState,
  learnerMessage: string
): string {
  const history = runState.messages
    .map(
      (m) =>
        `${m.role === "learner" ? "Learner" : "Tutor"} (Turn ${m.turn}): ${m.content}`
    )
    .join("\n");

  return [
    history ? `<conversation_history>\n${history}\n</conversation_history>` : "",
    `<learner_input turn="${runState.turnCount + 1}">`,
    learnerMessage,
    "</learner_input>",
  ]
    .filter(Boolean)
    .join("\n");
}
