import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { buildConversationPrompt, buildSystemPrompt } from "./promptBuilder";
import { LLMTutorResponseSchema } from "./schemas";
import type { LLMTutorResponse, RunState } from "./types";

const GEMINI_MODELS = [
  "gemma-4-31b-it",
  "gemma-4-26b-a4b-it",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
] as const;
const TOTAL_TIMEOUT_MS = 12_000;
const GEMMA_TIMEOUT_MS = 2_500;
const GEMINI_TIMEOUT_MS = 6_000;
const MODEL_COOLDOWN_MS = 60_000;

const modelCooldownUntil = new Map<string, number>();
const RESPONSE_JSON_SCHEMA = z.toJSONSchema(LLMTutorResponseSchema);

export class GeminiTutorError extends Error {
  constructor(message: string, public readonly causeError?: unknown) {
    super(message);
    this.name = "GeminiTutorError";
  }
}

/** Resets in-memory model cooldowns (intended for automated tests). */
export function resetModelCooldowns(): void {
  modelCooldownUntil.clear();
}

/** Calls the configured Gemma/Gemini model chain with per-model timeouts and Zod validation. */
export async function callGeminiTutor(
  runState: RunState,
  learnerMessage: string
): Promise<LLMTutorResponse> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiTutorError("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = buildSystemPrompt(runState, learnerMessage);
  const contents = buildConversationPrompt(runState, learnerMessage);

  const deadline = Date.now() + TOTAL_TIMEOUT_MS;
  let lastError: unknown;

  for (const model of GEMINI_MODELS) {
    const cooldownExpiry = modelCooldownUntil.get(model) ?? 0;
    if (Date.now() < cooldownExpiry) {
      continue;
    }

    const perModelTimeout = model.startsWith("gemma-")
      ? GEMMA_TIMEOUT_MS
      : GEMINI_TIMEOUT_MS;

    // Up to 2 attempts per model (initial + 1 retry ONLY on invalid JSON / Zod failure)
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 100) {
        throw new GeminiTutorError("Gemini tutor request timed out.", lastError);
      }

      const controller = new AbortController();
      const attemptTimeoutMs = Math.min(perModelTimeout, remainingMs);
      const timer = setTimeout(() => controller.abort(), attemptTimeoutMs);

      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            temperature: 0.2,
            responseMimeType: "application/json",
            responseJsonSchema: RESPONSE_JSON_SCHEMA,
            abortSignal: controller.signal,
          },
        });

        const rawText = response.text?.trim();
        if (!rawText) {
          lastError = new Error(`Empty response text from ${model}.`);
          continue;
        }

        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(rawText);
        } catch (parseErr) {
          lastError = parseErr;
          continue;
        }

        const validated = LLMTutorResponseSchema.safeParse(parsedJson);
        if (!validated.success) {
          lastError = validated.error;
          continue;
        }

        return validated.data;
      } catch (err) {
        modelCooldownUntil.set(model, Date.now() + MODEL_COOLDOWN_MS);
        lastError = err;
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw new GeminiTutorError(
    "All configured Gemini/Gemma models failed or returned invalid JSON.",
    lastError
  );
}
