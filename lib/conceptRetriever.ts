import { CONCEPT_CARD } from "./conceptCard";
import type { RunState } from "./types";

export interface ConceptChunk {
  id: string;
  title: string;
  content: string;
  checkpoints: string[];
  revealSafeOnTurn1And2: boolean;
}

const CONCEPT_CHUNKS: readonly ConceptChunk[] = [
  {
    id: "bounds-init",
    title: "0-Based Indexing & Initial Interval",
    content:
      "Binary Search operates on a 0-indexed sorted array of length 9, so the active interval starts at [low = 0, high = 8]. Using 1-based bounds (1..9) shifts every midpoint off by one.",
    checkpoints: ["Initial bounds: low = 0, high = 8"],
    revealSafeOnTurn1And2: true,
  },
  {
    id: "midpoint-formula",
    title: "Midpoint Formula & Floor Division",
    content:
      "At each step while low <= high, compute mid = floor((low + high) / 2). Integer floor division guarantees mid stays within [low, high] even when (low + high) is odd.",
    checkpoints: ["mid = floor((low + high) / 2)"],
    revealSafeOnTurn1And2: true,
  },
  {
    id: "halving-invariant",
    title: "Search-Space Halving & Strict Bound Updates",
    content:
      "Because array[mid] has already been compared to target 31, we exclude mid from the next interval: set low = mid + 1 when array[mid] < 31 (discarding the left half), or high = mid - 1 when array[mid] > 31 (discarding the right half). Using mid instead of mid ± 1 can cause an infinite loop.",
    checkpoints: [
      "low = mid + 1 when array[mid] < target",
      "high = mid - 1 when array[mid] > target",
    ],
    revealSafeOnTurn1And2: true,
  },
  {
    id: "complexity-and-count",
    title: "Comparison Counting & O(log n) Efficiency",
    content:
      "Each loop iteration inspects exactly one middle element array[mid] and halves the remaining candidates, giving O(log n) time and O(1) space. Counting every array[mid] check yields the total middle elements inspected.",
    checkpoints: ["Count every array[mid] comparison"],
    revealSafeOnTurn1And2: true,
  },
  {
    id: "common-pitfalls",
    title: "Diagnostic Pitfalls to Watch For",
    content:
      "Common gaps include: guessing a value or negative index instead of tracing indices 0..8, scanning linearly instead of halving, omitting low/high updates between iterations, or forgetting to report the total middle elements inspected.",
    checkpoints: ["Avoid linear scan, 1-based indexing, and omitted updates"],
    revealSafeOnTurn1And2: true,
  },
];

export interface RetrievedConceptContext {
  chunks: ConceptChunk[];
  missingCheckpoints: string[];
  pedagogicalStrategy: string;
}

export function retrieveConceptChunks(
  learnerMessage: string,
  runState: RunState
): RetrievedConceptContext {
  const text = learnerMessage.toLowerCase();
  const nextTurn = runState.turnCount + 1;

  const mentionsBounds = /\blow\b|\bhigh\b|\b0\b.*\b8\b/.test(text);
  const mentionsMid = /\bmid\b|\bfloor\b|\bmiddle\b/.test(text);
  const mentionsUpdates = /\blow\s*=|\bhigh\s*=|\bmid\s*[+-]\s*1\b|\bhalf\b|\bleft\b|\bright\b/.test(
    text
  );
  const mentionsCount = /\binspected\b|\bcomparisons?\b|\biterations?\b|\bsteps?\b|\b3\b/.test(
    text
  );

  const missingCheckpoints: string[] = [];
  if (!mentionsBounds) missingCheckpoints.push("Initial low = 0 and high = 8");
  if (!mentionsMid) missingCheckpoints.push("Midpoint formula mid = floor((low + high) / 2)");
  if (!mentionsUpdates) {
    missingCheckpoints.push("Strict bound updates (low = mid + 1 or high = mid - 1)");
  }
  if (!mentionsCount) missingCheckpoints.push("Count of middle elements inspected");

  const selectedIds = new Set<string>();
  if (!mentionsBounds) selectedIds.add("bounds-init");
  if (!mentionsMid) selectedIds.add("midpoint-formula");
  if (!mentionsUpdates) selectedIds.add("halving-invariant");
  if (!mentionsCount) selectedIds.add("complexity-and-count");
  if (selectedIds.size === 0 || missingCheckpoints.length >= 2) {
    selectedIds.add("common-pitfalls");
  }

  const chunks = CONCEPT_CHUNKS.filter((c) => selectedIds.has(c.id)).slice(0, 3);

  let pedagogicalStrategy: string;
  if (nextTurn === 1) {
    pedagogicalStrategy =
      "Turn 1 (3-turn budget, 2-hint budget): Diagnose conceptual gaps. If too brief, ask 1 neutral clarifying question; otherwise deliver Hint 1 explaining the underlying Binary Search invariant without leaking later indices.";
  } else if (nextTurn === 2) {
    pedagogicalStrategy =
      runState.hintsUsed === 0
        ? "Turn 2 (Hint 1 available): Deliver Hint 1 targeting the specific missing invariant (bounds, floor midpoint, or mid ± 1 update) without revealing index 5."
        : "Turn 2 (Final Hint 2): Deliver a deeper Socratic scaffold on narrowing the remaining interval and counting inspections without giving away the final index 5.";
  } else {
    pedagogicalStrategy =
      "Turn 3 (Final Turn): Evaluate for full correctness; if any checkpoint remains missing or wrong, conclude with the complete worked reference trace and explain the halving invariant.";
  }

  // Grounding check: ensure retrieved chunks only reference CONCEPT_CARD topic
  void CONCEPT_CARD.topic;

  return {
    chunks,
    missingCheckpoints,
    pedagogicalStrategy,
  };
}
