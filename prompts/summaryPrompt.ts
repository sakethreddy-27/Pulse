/** Returns instructions for second-person summary and next-step generation. */
export function buildSummaryPrompt(): string {
  return [
    "=== SUMMARY & VOICE RULES ===",
    "- Always address the learner directly in the second person ('you', 'your'). NEVER refer to 'the learner' in the third person.",
    "- Always populate detectedMisconception (null if none; otherwise name the specific gap such as 'does not update low/high', 'wrong mid calculation / 1-based indexing', 'uses linear search instead of halving', or 'omits middle-element count').",
    "- Populate evidenceExplanation (2 concise sentences grounded in what the learner wrote) and recommendedNextStep (1 concrete next step addressing their gap, or tracing an absent target like 25 if CORRECT).",
  ].join("\n");
}
