export const CLASSIFICATIONS = [
  "CORRECT",
  "PARTIAL",
  "INCORRECT",
  "MISSING_INFO",
  "SHOW_SOLUTION_REQUEST",
  "OFF_TOPIC",
  "PROMPT_INJECTION",
] as const;

export type Classification = (typeof CLASSIFICATIONS)[number];

export const UNDERSTANDING_LABELS = [
  "Demonstrated Understanding",
  "Developing",
  "Getting Started",
] as const;

export type UnderstandingLabel = (typeof UNDERSTANDING_LABELS)[number];

export type RunStatus = "IN_PROGRESS" | "COMPLETED";

export type TutorActionBadge =
  | "Clarifying Question"
  | "Hint 1"
  | "Hint 2"
  | "Redirect"
  | "Worked Solution"
  | "Correct";

export type LearnerAction = "SUBMIT_MESSAGE" | "SHOW_SOLUTION";

export interface ChatMessage {
  id: string;
  role: "learner" | "tutor";
  content: string;
  turn: number;
  actionBadge?: TutorActionBadge;
  classification?: Classification;
  isFallback?: boolean;
  timestamp: string;
}

export interface UnderstandingSummary {
  label: UnderstandingLabel;
  evidenceExplanation: string;
  recommendedNextStep: string;
  completedBy: "CORRECT" | "MAX_TURNS_EXCEEDED" | "SHOW_SOLUTION";
}

export interface RunState {
  status: RunStatus;
  turnCount: number;
  maxTurns: 3;
  hintsUsed: number;
  maxHints: 2;
  clarificationUsed: boolean;
  lastHintLevel: 0 | 1 | 2;
  messages: ChatMessage[];
  summary: UnderstandingSummary | null;
}

export interface LLMTutorResponse {
  classification: Classification;
  detectedMisconception: string | null;
  tutorReply: string;
  evidenceExplanation: string | null;
  recommendedNextStep: string | null;
}

export interface TutorRequestPayload {
  runState: RunState;
  learnerMessage: string;
  action: LearnerAction;
}

export interface TutorApiResponse {
  runState: RunState;
  isFallback: boolean;
}
