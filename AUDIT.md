# Pre-Refactor Audit (`AUDIT.md`)

## Baseline Checks
- `npm run lint`: Passed (0 warnings, 0 errors; default `eslint-config-next` rules).
- `npx tsc --noEmit`: Passed (0 errors).
- `npm test`: Passed (17/17 tests in `tests/tutorFlow.test.ts`).
- `npm audit --omit=dev`: Passed (0 vulnerabilities).

## Findings to Fix

### 1. Files Over 300 Lines
- `components/TutorChat.tsx` (574 lines) — split into focused subcomponents (`HintCard.tsx`, `WorkedSolutionCard.tsx`, `StructuredStateCard.tsx`, `SummaryMessages.tsx`, `TutorChat.tsx`).
- `lib/stateMachine.ts` (315 lines) — extract leak/sanitization & injection detection into `lib/guardrails.ts` and checkpoint evaluation into `lib/checkpointEvaluator.ts`.
- `tests/tutorFlow.test.ts` (673 lines) — split into focused unit, schema, provider-failure, integration, and accessibility test files.

### 2. Functions Over 60 Lines
- `applyTransition` in `lib/stateMachine.ts` (~120 lines) — decompose into pure transition helpers per intent/turn.
- `generateFallbackTutorResponse` in `lib/fallbackTutor.ts` (~105 lines) — delegate checkpoint evaluation to `lib/checkpointEvaluator.ts`.
- `WorkedSolutionCard` in `components/TutorChat.tsx` (~135 lines) — extract to `components/WorkedSolutionCard.tsx`.
- `TutorChat` in `components/TutorChat.tsx` (~195 lines) — extract message rendering and composer controls.

### 3. `any` or Untyped Objects / `console.log` / Commented-Out Code
- `any`: 0 occurrences in `app/`, `components/`, `lib/`.
- `console.log`: 0 occurrences in `app/`, `components/`, `lib/`.
- Unused component: `components/SummaryCard.tsx` (75 lines) is no longer imported anywhere — remove dead code.

### 4. Architecture & Organization Gaps
- Prompts are currently in `lib/promptBuilder.ts` instead of `prompts/` (one file per action).
- Schemas are in `lib/schemas.ts` instead of `schemas/` with inferred types.
- Concept Card reference values (`array`, `target`, `midSequence`, `finalIndex`, `middleElementsInspected`) should live in one typed constant `REFERENCE_VALUES` in `lib/conceptCard.ts`.
- `package.json` lacks `"typecheck": "tsc --noEmit"` and `eslint.config.mjs` lacks explicit `no-explicit-any`, `no-unused-vars`, and consistent-imports rules.
- Security gaps: input cap is 12,000 chars instead of 500 chars with control-char stripping; no per-IP rate limiter on `/api/tutor`; no security headers in `next.config.ts`.
- Accessibility gaps: array cells need full `aria-label` (e.g. `"Index 5, value 31, target"`); skip link to conversation; focus management to input after tutor reply and to `"Start new run"` on completion; Escape closes mobile question panel; 44×44px mobile touch targets; `axe-core` automated tests.
