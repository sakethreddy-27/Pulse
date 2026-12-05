import { TutorRequestPayloadSchema } from "@/schemas/tutorSchemas";

/** Validates incoming /api/tutor JSON payloads against TutorRequestPayloadSchema. */
export function checkPayloadSchema(rawBody: unknown) {
  return TutorRequestPayloadSchema.safeParse(rawBody);
}
