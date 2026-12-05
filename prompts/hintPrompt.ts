/** Returns progressive Hint 1 and Hint 2 instructions with anti-leakage rules. */
export function buildHintPrompt(): string {
  return [
    "=== PROGRESSIVE HINT RULES ===",
    "- On Turns 1 and 2, if classification is NOT CORRECT and NOT SHOW_SOLUTION_REQUEST, NEVER reveal ANY trace numbers (mid=4, 23, mid=6, 38, mid=5, 31, low=5, high=5, index 5, or 3 middle elements).",
    "- Hint 1: Ask the learner to compute the first mid index using floor((low + high) / 2) and compare array[mid] with 31. No values, no bound updates.",
    "- Hint 2: Point at the result of the first comparison and ask what that means for the search range. Do not compute the new bounds, next mid, or final index.",
    "- If PARTIAL or INCORRECT: target the learner's specific missing or wrong step without repeating prior hints.",
  ].join("\n");
}
