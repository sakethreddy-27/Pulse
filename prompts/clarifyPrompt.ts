/** Returns the neutral clarifying-question instruction for Turn 1 MISSING_INFO. */
export function buildClarifyPrompt(): string {
  return [
    "=== CLARIFYING QUESTION RULES ===",
    "- If MISSING_INFO on Turn 1: ask exactly ONE neutral clarifying question with ZERO clues.",
    "- If they gave a brief answer (e.g., 'hi, i think it is 31' or 'index 5'), neutrally ask them to walk through their bounds, midpoints, updates, and count without giving clues.",
    "- If they asked about the prompt (e.g., 'i didnt get question'), neutrally ask which part of the task they want clarified.",
  ].join("\n");
}
