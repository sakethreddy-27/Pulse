import { stripControlChars } from "@/lib/guardrails";
import { TutorRequestPayloadSchema } from "@/schemas/tutorSchemas";

/** Strips control characters from learnerMessage (if string) and validates request payload. */
export function checkPayloadSchema(rawBody: unknown) {
  if (
    rawBody &&
    typeof rawBody === "object" &&
    !Array.isArray(rawBody) &&
    "learnerMessage" in rawBody &&
    typeof (rawBody as { learnerMessage?: unknown }).learnerMessage === "string"
  ) {
    const cleaned = {
      ...rawBody,
      learnerMessage: stripControlChars(
        (rawBody as { learnerMessage: string }).learnerMessage
      ),
    };
    return TutorRequestPayloadSchema.safeParse(cleaned);
  }
  return TutorRequestPayloadSchema.safeParse(rawBody);
}
