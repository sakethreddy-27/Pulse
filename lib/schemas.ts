import { z } from "zod";
import { CLASSIFICATIONS, UNDERSTANDING_LABELS } from "./types";

export const ClassificationSchema = z.enum(CLASSIFICATIONS);

export const UnderstandingLabelSchema = z.enum(UNDERSTANDING_LABELS);

export const TutorActionBadgeSchema = z.enum([
  "Clarifying Question",
  "Hint 1",
  "Hint 2",
  "Redirect",
  "Worked Solution",
  "Correct",
]);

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

export const RunStateSchema = z.object({
  status: z.enum(["IN_PROGRESS", "COMPLETED"]),
  turnCount: z.number().int().min(0).max(3),
  maxTurns: z.literal(3),
  hintsUsed: z.number().int().min(0).max(2),
  maxHints: z.literal(2),
  clarificationUsed: z.boolean(),
  lastHintLevel: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  messages: z.array(ChatMessageSchema).max(20),
  summary: UnderstandingSummarySchema.nullable(),
});

export const TutorRequestPayloadSchema = z.object({
  runState: RunStateSchema,
  learnerMessage: z.string().max(12000).default(""),
  action: z.enum(["SUBMIT_MESSAGE", "SHOW_SOLUTION"]).default("SUBMIT_MESSAGE"),
});

export const LLMTutorResponseSchema = z.object({
  classification: ClassificationSchema,
  detectedMisconception: z.string().nullable(),
  tutorReply: z.string().min(1),
  evidenceExplanation: z.string().nullable(),
  recommendedNextStep: z.string().nullable(),
});
