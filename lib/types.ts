import type { RunState } from "@/schemas/tutorSchemas";

export {
  CLASSIFICATIONS,
  UNDERSTANDING_LABELS,
  TUTOR_ACTION_BADGES,
  type Classification,
  type UnderstandingLabel,
  type TutorActionBadge,
  type ChatMessage,
  type UnderstandingSummary,
  type RunState,
  type LLMTutorResponse,
  type TutorRequestPayload,
} from "@/schemas/tutorSchemas";

export type RunStatus = "IN_PROGRESS" | "COMPLETED";

export type LearnerAction = "SUBMIT_MESSAGE" | "SHOW_SOLUTION";

export type TutorIntent =
  | { kind: "CORRECT" }
  | { kind: "PARTIAL" }
  | { kind: "INCORRECT" }
  | { kind: "CLARIFICATION_REQUEST" }
  | { kind: "OFF_TOPIC" }
  | { kind: "EMPTY" }
  | { kind: "INJECTION" }
  | { kind: "SHOW_SOLUTION" };

export type StateMachineAction =
  | { type: "COMPLETE_CORRECT"; label: "Demonstrated Understanding" | "Developing" }
  | { type: "ASK_CLARIFICATION" }
  | { type: "GIVE_HINT"; level: 1 | 2 }
  | { type: "REVEAL_SOLUTION"; reason: "SHOW_SOLUTION" | "MAX_TURNS_EXCEEDED" }
  | { type: "REDIRECT"; reason: "EMPTY" | "OFF_TOPIC" | "PROMPT_INJECTION" };

export interface TutorApiResponse {
  runState: RunState;
  isFallback: boolean;
}
