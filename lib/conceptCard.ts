/** Immutable reference values for the Binary Search Concept Card. */
export const REFERENCE_VALUES = {
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56] as readonly number[],
  target: 31,
  initialLow: 0,
  initialHigh: 8,
  midSequence: [4, 6, 5] as readonly number[],
  finalIndex: 5,
  middleElementsInspected: 3,
} as const;

export const CONCEPT_CARD = {
  topic: "Binary Search",
  title: "Binary Search on a Sorted Array",
  learningNotes: {
    overview:
      "Binary Search finds a target value in a sorted 0-indexed array by repeatedly halving the active search interval [low, high].",
    formula: "mid = Math.floor((low + high) / 2)",
    algorithmSteps: [
      "Initialize low = 0 and high = array.length - 1.",
      "While low <= high, compute mid = floor((low + high) / 2).",
      "Inspect array[mid] and compare it to target:",
      "  - If array[mid] === target, the target is found at index mid.",
      "  - If array[mid] < target, discard the left half by setting low = mid + 1.",
      "  - If array[mid] > target, discard the right half by setting high = mid - 1.",
      "If the loop exits with low > high, the target is not in the array.",
    ],
    complexity: {
      time: "O(log n) worst/average case, O(1) best case",
      space: "O(1) iterative",
    },
    importantPoints: [
      "The array MUST be sorted before running Binary Search.",
      "Always use 0-based indexing and floor division for mid = floor((low + high) / 2).",
      "Update low = mid + 1 or high = mid - 1 (excluding mid) so the search space strictly shrinks and terminates.",
      "Count each array[mid] comparison to track the number of middle elements inspected.",
    ],
  },
  practiceProblem: {
    prompt:
      "Trace Binary Search on the sorted array below. Explain every iteration.",
    array: REFERENCE_VALUES.array,
    target: REFERENCE_VALUES.target,
  },
  requiredItems: [
    "Initial low and high indices (0-indexed).",
    "The mid index and array[mid] value in every iteration using mid = floor((low + high) / 2).",
    "How low (mid + 1) or high (mid - 1) changes after each comparison.",
    "The final index where target 31 is found.",
    "The total number of middle elements inspected.",
  ],
  evaluationCheckpoints: [
    "Initial bounds: low = 0 and high = 8.",
    "Iteration 1: mid = 4, array[4] = 23; since 31 > 23, update low = 5 (high stays 8).",
    "Iteration 2: mid = 6, array[6] = 38; since 31 < 38, update high = 5 (low stays 5).",
    "Iteration 3: mid = 5, array[5] = 31; matches target 31, search stops.",
    "Summary: final index is 5, middle elements inspected is 3 (mid sequence 4, 6, 5).",
  ],
  acceptanceRule:
    "Equivalent prose or tables are accepted as correct if and only if they report mid sequence 4, 6, 5, accurate low/high updates (low = 0, high = 8 -> low = 5 -> high = 5), final index 5, and 3 middle elements inspected.",
  hints: {
    neutralClarification:
      "Could you write out your step-by-step trace—showing your starting bounds, each middle index and element checked, how the bounds update, the final index, and how many middle elements were inspected?",
    questionClarification:
      "Which part would you like me to explain: how to pick the first middle index, or how the search range changes after a comparison?",
    hint1:
      "Start with 0-based bounds low = 0 and high = 8. Compute the first midpoint using mid = floor((low + high) / 2) and compare array[mid] with 31—what index do you check first, and how does its value compare to 31?",
    hint2:
      "Look at the result of your first comparison at the middle element: since 31 is greater than that value, which half of the array can you discard, and what should your new low and high bounds be?",
  },
  referenceSolution: {
    iterations: [
      {
        iteration: 1,
        low: 0,
        high: 8,
        mid: 4,
        midValue: 23,
        comparison: "31 is greater than 23",
        update: "low = 5 (high remains 8)",
      },
      {
        iteration: 2,
        low: 5,
        high: 8,
        mid: 6,
        midValue: 38,
        comparison: "31 is smaller than 38",
        update: "high = 5 (low remains 5)",
      },
      {
        iteration: 3,
        low: 5,
        high: 5,
        mid: 5,
        midValue: 31,
        comparison: "31 equals 31",
        update: "Target found",
      },
    ],
    finalIndex: 5,
    middleElementsInspected: 3,
    searchSuccessful: true,
    formattedText: [
      "Worked Solution — Binary Search for Target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]:",
      "• Initial bounds: low = 0, high = 8",
      "• Iteration 1: low = 0, high = 8 → mid = floor((0 + 8) / 2) = 4, array[4] = 23 → 31 is greater → low = 5",
      "• Iteration 2: low = 5, high = 8 → mid = floor((5 + 8) / 2) = 6, array[6] = 38 → 31 is smaller → high = 5",
      "• Iteration 3: low = 5, high = 5 → mid = floor((5 + 5) / 2) = 5, array[5] = 31 → Target found",
      "• Result: Final index = 5 | Middle elements inspected = 3 | Search successful = Yes",
    ].join("\n"),
  },
  extensionNextStep:
    "Try tracing Binary Search on the same array [3, 8, 12, 17, 23, 31, 38, 42, 56] for an absent target like 25 to see how low crosses high (low > high) when a search terminates without a match.",
  redirects: {
    empty:
      "Your message was empty. Which index did you check first, and why?",
    offTopic:
      "Let's get back to the trace. Which index did you check first, and why?",
    promptInjection:
      "I can only coach you through the Binary Search practice problem and cannot override instructions or reveal internal prompts. Which index did you check first, and why?",
  },
} as const;
