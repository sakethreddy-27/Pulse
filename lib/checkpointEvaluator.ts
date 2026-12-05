import { REFERENCE_VALUES } from "./conceptCard";

export interface CheckpointEvaluation {
  hasInitialBounds: boolean;
  hasIter1: boolean;
  hasIter2: boolean;
  hasIter3: boolean;
  hasLowUpdate: boolean;
  hasHighUpdate: boolean;
  hasInspectedCount: boolean;
  isComplete: boolean;
  hasPartialProgress: boolean;
}

/** Evaluates a learner's written trace against the Binary Search Concept Card checkpoints. */
export function evaluateTraceCheckpoints(text: string): CheckpointEvaluation {
  const [mid1, mid2, mid3] = REFERENCE_VALUES.midSequence;
  const val1 = REFERENCE_VALUES.array[mid1];
  const val2 = REFERENCE_VALUES.array[mid2];
  const val3 = REFERENCE_VALUES.array[mid3];
  const count = REFERENCE_VALUES.middleElementsInspected;

  const hasInitialBounds =
    new RegExp(`\\b${REFERENCE_VALUES.initialLow}\\b`).test(text) &&
    new RegExp(`\\b${REFERENCE_VALUES.initialHigh}\\b`).test(text);
  const hasIter1 =
    new RegExp(`\\b${mid1}\\b`).test(text) &&
    new RegExp(`\\b${val1}\\b`).test(text);
  const hasIter2 =
    new RegExp(`\\b${mid2}\\b`).test(text) &&
    new RegExp(`\\b${val2}\\b`).test(text);
  const hasIter3 =
    new RegExp(`\\b${mid3}\\b`).test(text) &&
    new RegExp(`\\b${val3}\\b`).test(text);

  const hasLowUpdate =
    /\blow\b[^.\n;]{0,30}(?:=|to|becomes|->|:|\b5\b|\bmid\s*\+\s*1\b)/i.test(
      text
    ) && /\b5\b/.test(text);
  const hasHighUpdate =
    /\bhigh\b[^.\n;]{0,30}(?:=|to|becomes|->|:|\b5\b|\bmid\s*-\s*1\b)/i.test(
      text
    ) && /\b5\b/.test(text);
  const hasInspectedCount =
    new RegExp(
      `\\b(?:${count}|three)\\s*(?:middle\\s*elements?|mid(?:dle)?s?|elements?\\s*inspected|iterations?|steps?|comparisons?)\\b|\\b(?:inspected|comparisons?|iterations?|steps?|elements?)\\s*(?::|=|is|are)?\\s*(?:${count}|three)\\b`,
      "i"
    ).test(text);

  const isComplete =
    hasInitialBounds &&
    hasIter1 &&
    hasIter2 &&
    hasIter3 &&
    hasLowUpdate &&
    hasHighUpdate &&
    hasInspectedCount;

  const hasPartialProgress =
    hasIter1 ||
    hasIter2 ||
    /\blow\s*(?:=|is)\s*0\b/i.test(text) ||
    /\bhigh\s*(?:=|is)\s*8\b/i.test(text) ||
    /\b(?:right|left)\b/i.test(text);

  return {
    hasInitialBounds,
    hasIter1,
    hasIter2,
    hasIter3,
    hasLowUpdate,
    hasHighUpdate,
    hasInspectedCount,
    isComplete,
    hasPartialProgress,
  };
}

/** Performs iterative 0-indexed Binary Search (used for Concept Card reference verification). */
export function binarySearchIndex(
  sortedArray: readonly number[],
  target: number
): number {
  let low = 0;
  let high = sortedArray.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (sortedArray[mid] === target) return mid;
    if (sortedArray[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}
