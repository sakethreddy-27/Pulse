import type { ChatMessage } from "./types";

export type TutorTemplateVariant =
  | "CORRECT"
  | "PARTIAL_HINT"
  | "INCORRECT_HINT"
  | "CLARIFICATION"
  | "REDIRECT"
  | "GUARDRAIL"
  | "WORKED_SOLUTION";

export interface TutorMessageTemplate {
  variant: TutorTemplateVariant;
  heading: string;
  sublabel: string;
  accentBorderClass: string;
}

export function getTutorMessageTemplate(
  message: ChatMessage
): TutorMessageTemplate {
  const badge = message.actionBadge;
  const classification = message.classification;

  if (badge === "Worked Solution") {
    return {
      variant: "WORKED_SOLUTION",
      heading: "Worked solution",
      sublabel: "Reference Binary Search trace",
      accentBorderClass: "border-l-[var(--ink)]",
    };
  }

  if (badge === "Correct" || classification === "CORRECT") {
    return {
      variant: "CORRECT",
      heading: "Correct trace",
      sublabel: "All 5 checkpoints verified",
      accentBorderClass: "border-l-emerald-600",
    };
  }

  if (badge === "Clarifying Question" || classification === "MISSING_INFO") {
    return {
      variant: "CLARIFICATION",
      heading: "Clarifying question",
      sublabel: "0 hints used · No penalty",
      accentBorderClass: "border-l-sky-600",
    };
  }

  if (badge === "Hint 1" || badge === "Hint 2") {
    const hintNumber = badge === "Hint 2" ? 2 : 1;
    if (classification === "PARTIAL") {
      return {
        variant: "PARTIAL_HINT",
        heading: `Hint ${hintNumber} of 2`,
        sublabel: "Partial trace · Target missing steps",
        accentBorderClass: "border-l-[var(--accent)]",
      };
    }
    return {
      variant: "INCORRECT_HINT",
      heading: `Hint ${hintNumber} of 2`,
      sublabel:
          hintNumber === 1
            ? "Bounds & first midpoint"
            : "Narrowing the search interval",
      accentBorderClass: "border-l-[var(--accent)]",
    };
  }

  if (classification === "PROMPT_INJECTION") {
    return {
      variant: "GUARDRAIL",
      heading: "Scope guardrail",
      sublabel: "Turn counted · 0 hints used",
      accentBorderClass: "border-l-rose-500",
    };
  }

  const isEmpty = message.content.toLowerCase().includes("empty");
  return {
    variant: "REDIRECT",
    heading: isEmpty ? "Empty submission" : "Off-topic redirect",
    sublabel: "Turn counted · 0 hints used",
    accentBorderClass: "border-l-[var(--rule)]",
  };
}
