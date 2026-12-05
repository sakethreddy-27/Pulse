import { z } from "zod";

export const CLASSIFICATIONS = [
  "CORRECT",
  "PARTIAL",
  "INCORRECT",
  "MISSING_INFO",
  "SHOW_SOLUTION_REQUEST",
  "OFF_TOPIC",
  "PROMPT_INJECTION",
] as const;

export const UNDERSTANDING_LABELS = [
  "Demonstrated Understanding",
  "Developing",
  "Getting Started",
] as const;

export const TUTOR_ACTION_BADGES = [
  "Clarifying Question",
  "Hint 1",
  "Hint 2",
  "Redirect",
  "Worked Solution",
  "Correct",
] as const;

export const ClassificationSchema = z.enum(CLASSIFICATIONS);
export const UnderstandingLabelSchema = z.enum(UNDERSTANDING_LABELS);
export const TutorActionBadgeSchema = z.enum(TUTOR_ACTION_BADGES);

export const ChatMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["learner", "tutor"]),
  content: z.string(),
  turn: z.number().int().min(0).max(3),
  actionBadge: TutorActionBadgeSchema.optional(),
  classification: ClassificationSchema.optional(),
  isFallback: z.boolean().optional(),
  timestamp: z.string().min(1),
});

export const UnderstandingSummarySchema = z.object({
  label: UnderstandingLabelSchema,
  evidenceExplanation: z.string().min(1),
  recommendedNextStep: z.string().min(1),
  completedBy: z.enum(["CORRECT", "MAX_TURNS_EXCEEDED", "SHOW_SOLUTION"]),
});

const BaseRunStateSchema = z.object({
  turnCount: z.number().int().min(0).max(3),
  maxTurns: z.literal(3),
  hintsUsed: z.number().int().min(0).max(2),
  maxHints: z.literal(2),
  clarificationUsed: z.boolean(),
  lastHintLevel: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  messages: z.array(ChatMessageSchema).max(20),
});

export const RunStateSchema = z.discriminatedUnion("status", [
  BaseRunStateSchema.extend({
    status: z.literal("IN_PROGRESS"),
    summary: z.null(),
  }),
  BaseRunStateSchema.extend({
    status: z.literal("COMPLETED"),
    summary: UnderstandingSummarySchema,
  }),
]);

export const TutorRequestPayloadSchema = z
  .object({
    runState: RunStateSchema,
    learnerMessage: z.string().max(500).default(""),
    action: z.enum(["SUBMIT_MESSAGE", "SHOW_SOLUTION"]).default("SUBMIT_MESSAGE"),
  })
  .strict();

export const LLMTutorResponseSchema = z
  .object({
    classification: ClassificationSchema,
    detectedMisconception: z.string().nullable(),
    tutorReply: z.string().min(1),
    evidenceExplanation: z.string().nullable(),
    recommendedNextStep: z.string().nullable(),
  })
  .strict();

export const TutorApiResponseSchema = z.object({
  runState: RunStateSchema,
  isFallback: z.boolean(),
});

export type Classification = z.infer<typeof ClassificationSchema>;
export type UnderstandingLabel = z.infer<typeof UnderstandingLabelSchema>;
export type TutorActionBadge = z.infer<typeof TutorActionBadgeSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type UnderstandingSummary = z.infer<typeof UnderstandingSummarySchema>;
export type RunState = z.infer<typeof RunStateSchema>;
export type LLMTutorResponse = z.infer<typeof LLMTutorResponseSchema>;
export type TutorRequestPayload = z.infer<typeof TutorRequestPayloadSchema>;
