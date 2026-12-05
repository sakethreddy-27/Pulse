import { stripControlChars } from "@/lib/guardrails";
import { TutorRequestPayloadSchema } from "@/schemas/tutorSchemas";

/** Strips control characters from learnerMessage (if string) and validates request payload. */
export function checkPayloadSchema(rawBody: unknown) {
  if (rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)) {
    const desc = Object.getOwnPropertyDescriptor(rawBody, "learnerMessage");
    if (desc && typeof desc.value === "string") {
      return TutorRequestPayloadSchema.safeParse({
        ...rawBody,
        learnerMessage: stripControlChars(desc.value),
      });
    }
  }
  return TutorRequestPayloadSchema.safeParse(rawBody);
}
