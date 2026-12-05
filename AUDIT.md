# Read-Only Audit Report (`AUDIT.md`)

## 1. Summary

| Area | Status | Total Findings | Critical | High | Medium | Low |
|---|---|---:|---:|---:|---:|---:|
| Code Quality & Static Analysis (Step 2) | partial | 10 | 0 | 1 | 5 | 4 |
| Architecture & Separation of Concerns (Step 3) | partial | 5 | 0 | 0 | 2 | 3 |
| Security (Step 4) | partial | 3 | 0 | 0 | 2 | 1 |
| Accessibility (Step 5) | partial | 2 | 0 | 0 | 1 | 1 |
| Testing & Coverage (Step 6) | partial | 4 | 0 | 3 | 1 | 0 |
| **Total** | **partial** | **24** | **0** | **4** | **11** | **9** |

---

## 2. Baseline Results (Step 1)

### Lint (`npm run lint`)
- **Rule set (`eslint.config.mjs`):** `eslint-config-next/core-web-vitals`, `eslint-config-next/typescript`, plus `@typescript-eslint/no-explicit-any` (`error`), `@typescript-eslint/no-unused-vars` (`error`), and `@typescript-eslint/consistent-type-imports` (`error`).
- **Result:** `0 errors, 2 warnings` (exited 0). Both warnings come from untracked generated files in `coverage/`:
  - `coverage/block-navigation.js:1:1` — Unused `eslint-disable` directive.
  - `coverage/theme.js:1:1` — Unused `eslint-disable` directive.

### Type Check (`npm run typecheck`)
- **`tsconfig.json` `strict` mode:** `true` (line 7).
- **Result:** Passed with `0` errors.

### Unit, Integration & Accessibility Tests (`npm test`)
- **Result:** `3` test files passed, `29` tests passed, `0` failed, `0` skipped (`1.10s`):
  - `tests/checkpointAndSchema.test.ts`: `9` passed (`24ms`).
  - `tests/tutorFlow.test.ts`: `17` passed (`33ms`).
  - `tests/accessibility.test.tsx`: `3` passed (`227ms`, `axe-core` in JSDOM with `color-contrast` disabled).
- **Vitest config warning:** `__dirname` in `vitest.config.mts:20:25` triggers deprecation warning.

### Coverage Report (`npx vitest run --coverage`)
- **Result:** **Failed** (`3` unhandled errors: `AssertionError: coverageFilesDirectory is required` due to version mismatch `vitest@4.1.12` vs `@vitest/coverage-v8@5.1.2`).
- **Reported percentages:**
  - `lib/stateMachine.ts`: `0%` lines, `0%` branches
  - `lib/checkpointEvaluator.ts`: `0%` lines, `0%` branches
  - `lib/guardrails.ts`: `0%` lines, `0%` branches
  - `schemas/tutorSchemas.ts`: `0%` lines, `100%` branches (types/exports unmeasured due to error)

### Production Build (`npm run build`)
- **Result:** Passed (`Compiled successfully in 228ms`, `Finished TypeScript in 1267ms`, static `/` and dynamic `/api/tutor`).
- **Warning:** Next.js noted `package-lock.json` in `/Users/sakethreddypingili` outside the git repository (`turbopack.root`).

### Dependency Vulnerability Audit (`npm audit`)
- **Result:** `found 0 vulnerabilities` (0 critical, 0 high, 0 moderate, 0 low).

---

## 3. Detailed Findings

### Step 2 — Static Findings

1. **`[High]` Coverage runner dependency mismatch** — `package.json` (`@vitest/coverage-v8@5.1.2` vs `vitest@4.1.12`): causes `npx vitest run --coverage` to fail with `AssertionError: coverageFilesDirectory is required`.
2. **`[Medium]` Functions exceeding 60 lines** — 9 functions exceed 60 lines:
   - `app/api/tutor/route.ts:20` (`POST`, 109 lines)
   - `components/ConceptCardPanel.tsx:11` (`ConceptCardPanel`, 103 lines)
   - `components/TutorChat.tsx:88` (`TutorChat`, 218 lines)
   - `components/WorkedSolutionCard.tsx:8` (`WorkedSolutionCard`, 144 lines)
   - `lib/checkpointEvaluator.ts:16` (`evaluateTraceCheckpoints`, 62 lines)
   - `lib/fallbackTutor.ts:31` (`generateFallbackTutorResponse`, 116 lines)
   - `lib/geminiTutor.ts:65` (`callGeminiTutor`, 87 lines)
   - `lib/responseTemplates.ts:19` (`getTutorMessageTemplate`, 71 lines)
   - `lib/stateMachine.ts:138` (`computeTransition`, 138 lines)
3. **`[Medium]` Type assertion on unvalidated API response** — `app/page.tsx:57` casts `data as TutorApiResponse` without runtime Zod parsing (`as const` / `as readonly number[]` also appear in `lib/conceptCard.ts:3,7,10,123`, `lib/geminiTutor.ts:11`, `lib/stateMachine.ts:262,264`, and `schemas/tutorSchemas.ts:11,17,26`). Zero occurrences of `any`, `@ts-ignore`, or `@ts-expect-error`.
4. **`[Medium]` Duplicated blocks (>= 10 lines)** — `components/ConceptCardPanel.tsx:64-93` and `components/WorkedSolutionCard.tsx:25-56` duplicate the 9-cell array grid markup; `lib/guardrails.ts:14-34` duplicates identical regex patterns across `CLARIFICATION_LEAK_PATTERNS` and `HINT1_LEAK_PATTERNS`.
5. **`[Medium]` Repeated Concept Card literals and magic constants** — Concept Card strings/numbers (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, `31`, `5`, `3`, `4/6/5`, target `12`) and `500` char limit are repeated outside `REFERENCE_VALUES` in:
   - `app/api/tutor/route.ts:72,91`
   - `lib/stateMachine.ts:54,56`
   - `lib/fallbackTutor.ts:57,69,92,104,114`
   - `lib/conceptRetriever.ts:33`
   - `prompts/hintPrompt.ts:5-6` and `prompts/clarifyPrompt.ts:6`
   - `schemas/tutorSchemas.ts:73` and `components/TutorChat.tsx:275` (`500`)
6. **`[Medium]` Generated `coverage/` folder not ignored by ESLint** — `eslint.config.mjs:22-28` omits `coverage/**`, causing 2 lint warnings (`coverage/block-navigation.js:1`, `coverage/theme.js:1`).
7. **`[Low]` File over 300 lines** — `components/TutorChat.tsx:1` is `305` lines.
8. **`[Low]` Unused exports** — 11 exported symbols have no external consumers: `lib/checkpointEvaluator.ts:3` (`CheckpointEvaluation`), `lib/conceptRetriever.ts:4,58` (`ConceptChunk`, `RetrievedConceptContext`), `lib/guardrails.ts:3` (`MAX_LEARNER_INPUT_CHARS`), `lib/rateLimiter.ts:9` (`RateLimitResult`), `lib/responseTemplates.ts:3` (`TutorTemplateVariant`), `lib/stateMachine.ts:106,115,138` (`TransitionInput`, `TransitionResult`, `computeTransition`), and `lib/types.ts:17,21` (`RunStatus`, `TutorIntent`). Zero unused files or commented-out code blocks.
9. **`[Low]` Hard-coded model identifiers** — `lib/geminiTutor.ts:6-11` hard-codes `gemma-4-31b-it`, `gemma-4-26b-a4b-it`, `gemini-3.5-flash-lite`, and `gemini-3.1-flash-lite` (no hard-coded provider URLs or API keys/secrets).
10. **`[Low]` Server `console.error` calls** — `app/api/tutor/route.ts:97,122` logs errors via `console.error` (no `console.log` anywhere in `app/`, `components/`, `lib/`, `prompts/`, `schemas/`).

### Step 3 — Architecture Findings

11. **`[Medium]` AI client mixes transport, prompt assembly, and schema definition** — `lib/geminiTutor.ts:2-3` imports `buildPrompt` (`./promptBuilder`) and `LLMTutorResponseSchema` (`./schemas`), and `lib/geminiTutor.ts:19-56` defines a parallel Gemini `Schema` instead of accepting prebuilt prompts and a single schema source.
12. **`[Medium]` API gateway embeds inline domain/fallback text** — `app/api/tutor/route.ts:64-93` constructs full `LLMTutorResponse` copy inline for `SHOW_SOLUTION`, empty input, and `PROMPT_INJECTION` instead of delegating copy creation to `prompts/` or `lib/stateMachine.ts`.
13. **`[Low]` Prompt builder directly invokes RAG retriever** — `lib/promptBuilder.ts:1,20` couples `retrieveConceptChunks` (`./conceptRetriever`) directly inside `buildSystemPrompt`.
14. **`[Low]` UI components directly import domain constants** — `components/WorkedSolutionCard.tsx:4` imports `CONCEPT_CARD` and `components/TutorChat.tsx:12` imports `REFERENCE_VALUES` instead of receiving pure presentation props. (Zero UI components call the model or read raw provider responses.)
15. **`[Low]` Remaining boolean flags vs discriminated unions** — `RunState` (`schemas/tutorSchemas.ts:57-68`) uses a discriminated union on `status`, but `clarificationUsed: boolean` (`schemas/tutorSchemas.ts:52`) and `isFallback: boolean` (`schemas/tutorSchemas.ts:35`, `lib/types.ts:39`) remain booleans; `TutorIntent` (`lib/types.ts:21-29`) is defined as a discriminated union but unused by `lib/stateMachine.ts`.

### Step 4 — Security Findings

- **API key server-side only:** **Pass** (`process.env.GEMINI_API_KEY` referenced only in `lib/geminiTutor.ts:69`; zero matches in `.next/static`, `components/`, or `app/page.tsx`).
- **Input capped, control chars stripped, empty input rejected pre-model:** **Pass** (`schemas/tutorSchemas.ts:73`, `lib/guardrails.ts:48-51`, `app/api/tutor/route.ts:53,74-83`).
- **Learner text delimited from system instructions:** **Pass** (`prompts/sharedContext.ts:29-37`, `lib/geminiTutor.ts:103-107`).
- **Model responses validated against schema with labelled fallback on failure:** **Pass** (`lib/geminiTutor.ts:129`, `app/api/tutor/route.ts:96-99`).
- **Rate limit on tutor endpoint:** **Partial** (see finding #17).
- **Security headers configured:** **Pass** (`next.config.ts:15-33` sets `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`).
- **Generic error responses, server-only logging:** **Pass** (`app/api/tutor/route.ts:36-47,97,122-126`).

16. **`[Medium]` Permissive CSP `script-src`** — `next.config.ts:23` includes `'unsafe-inline' 'unsafe-eval'` in `Content-Security-Policy`, reducing XSS mitigation strength.
17. **`[Medium]` Non-distributed rate limiter & spoofable IP header** — `lib/rateLimiter.ts:6-7` stores timestamps in a process-local `Map` (does not share state across serverless instances on Vercel) and `app/api/tutor/route.ts:11-17` trusts client-supplied `x-forwarded-for`.
18. **`[Low]` Length check precedes control-character stripping** — `app/api/tutor/route.ts:45,53` validates `max(500)` in Zod before calling `sanitizeLearnerInput`, so stripping occurs after length enforcement rather than before.

### Step 5 — Accessibility Findings

- **Every interactive element has accessible name:** **Pass** (`app/page.tsx:99`, `components/ConceptCardPanel.tsx:44-52`, `components/TutorChat.tsx:54-60,242,271-301`).
- **Conversation thread live region (`aria-live="polite"`):** **Partial** (see finding #19).
- **Focus moves to input after tutor reply and `"Start new run"` on completion:** **Pass** (`components/TutorChat.tsx:107-116`).
- **Array cells expose index, value, and target label:** **Pass** (`components/ConceptCardPanel.tsx:68-75`, `components/WorkedSolutionCard.tsx:34-38`).
- **Target conveyed by text as well as colour:** **Pass** (`components/ConceptCardPanel.tsx:41-43,83`).
- **Skip link to conversation exists:** **Pass** (`app/page.tsx:84-89`, target `id="conversation-thread"` at `components/TutorChat.tsx:147-148`).
- **Reduced-motion preference respected:** **Pass** (`app/globals.css:32-41`).
- **Keyboard flow (`Enter`, `Shift+Enter`, `Escape`):** **Pass** (`components/TutorChat.tsx:125-133`, `components/ConceptCardPanel.tsx:16-25`).

19. **`[Low]` `aria-live="polite"` separated from visible `role="log"` container** — `components/TutorChat.tsx:142-152` puts `aria-live="polite" aria-atomic="true"` on a separate `.sr-only` sibling rather than directly on the `role="log"` element.
20. **`[Medium]` Color contrast check disabled in automated `axe-core` suite** — `tests/accessibility.test.tsx:13-17` disables the `color-contrast` rule because JSDOM does not resolve CSS variables (`var(--ink-soft)` / `var(--paper)`), leaving automated contrast verification unexecuted.

### Step 6 — Test Coverage Findings

- **State machine transitions and limits:** **Present** (`tests/tutorFlow.test.ts`).
- **Checkpoint extraction (sample, partial, empty `[]`, single element `[8]`):** **Present** (`tests/checkpointAndSchema.test.ts:15-45`).
- **Schema validation (valid, missing, wrong types, extra fields):** **Partial** (missing extra-fields test — see finding #22).
- **Provider failures (timeout, 429, 500, malformed JSON, empty response):** **Partial** (retry/timeout internals mocked out — see finding #23).
- **Integration runs for each finalist category:** **Present** (`tests/tutorFlow.test.ts`).
- **Keyboard-only end-to-end test:** **Missing** (see finding #24).

21. **`[High]` Coverage command fails with 0% report** — `npx vitest run --coverage` aborts with 3 `AssertionError: coverageFilesDirectory is required` errors (`vitest@4.1.12` / `@vitest/coverage-v8@5.1.2`).
22. **`[Medium]` Schema tests omit extra-field handling** — `tests/checkpointAndSchema.test.ts:48-77` does not verify how `LLMTutorResponseSchema` and `TutorRequestPayloadSchema` handle unexpected extra properties (nor are schemas marked `.strict()` in `schemas/tutorSchemas.ts`).
23. **`[High]` Provider failure tests bypass `callGeminiTutor` retry & abort logic** — `tests/checkpointAndSchema.test.ts:95-120` stubs `callGeminiTutor` itself rather than mocking `@google/genai`, leaving the 1-retry malformed-JSON loop, empty-text retry, and `AbortController` timeout in `lib/geminiTutor.ts:81-145` unverified.
24. **`[High]` Missing keyboard-only end-to-end test** — No automated test simulates an end-to-end keyboard run (`Tab`, typing in textarea, `Enter`, `Shift+Enter`, `Escape` on mobile details, and `Enter` on `"Start new run"`).

---

## 4. Top 10 Fixes Ordered by Expected Score Impact

1. **Pin `@vitest/coverage-v8` to `^4.1.12` and verify >= 90% line/branch coverage** (`package.json`, `vitest.config.mts`) — *Testing*
2. **Add `@google/genai` SDK-mock tests covering `lib/geminiTutor.ts` retries (malformed JSON, empty text), 429/500 failover, and `AbortController` timeout** (`tests/checkpointAndSchema.test.ts`) — *Testing*
3. **Add an end-to-end keyboard-only user flow test (`Tab`, `Enter`, `Shift+Enter`, `Escape`, `Start new run`)** (`tests/keyboardFlow.test.tsx`) — *Testing / Accessibility*
4. **Add `.strict()` or explicit extra-field tests to `schemas/tutorSchemas.ts` and `tests/checkpointAndSchema.test.ts`** (`schemas/tutorSchemas.ts`, `tests/checkpointAndSchema.test.ts`) — *Testing / Code Quality*
5. **Decompose `computeTransition`, `POST`, `generateFallbackTutorResponse`, and `TutorChat` into <= 60-line single-purpose helpers** (`lib/stateMachine.ts`, `app/api/tutor/route.ts`, `lib/fallbackTutor.ts`, `components/TutorChat.tsx`) — *Code Quality*
6. **Eliminate duplicated array-cell markup (`ArrayStrip.tsx`) and `CLARIFICATION_LEAK_PATTERNS` / `HINT1_LEAK_PATTERNS` (`lib/guardrails.ts`)** (`components/`, `lib/guardrails.ts`) — *Code Quality*
7. **Consolidate remaining Concept Card literals (`[3, 8, ...]`, `31`, `5`, `3`, `12`) into `REFERENCE_VALUES` / `CONCEPT_CARD` templates** (`lib/conceptCard.ts`, `prompts/*`, `app/api/tutor/route.ts`) — *Code Quality*
8. **Ignore `coverage/**` in `eslint.config.mjs` (or delete generated `coverage/` directory) to bring lint warnings to 0** (`eslint.config.mjs`) — *Code Quality*
9. **Validate `/api/tutor` JSON response on the client with Zod instead of `data as TutorApiResponse`, and sanitize input before length validation** (`app/page.tsx`, `app/api/tutor/route.ts`) — *Security / Code Quality*
10. **Verify real computed WCAG AA color contrast in headless Chromium (Playwright + `@axe-core/playwright`) and tighten CSP script policy** (`next.config.ts`, `tests/`) — *Accessibility / Security*

---

## 5. Items That Could Not Be Verified

- **Real computed WCAG AA color contrast (`4.5:1` / `3:1`):** `tests/accessibility.test.tsx` runs in JSDOM, which does not compute CSS custom properties (`--paper`, `--ink-soft`, `--accent-soft`), so `color-contrast` was disabled in `axe-core`. Live browser inspection via Playwright + `@axe-core/playwright` is required for full verification.
- **Line and branch coverage percentages for `stateMachine.ts`, `checkpointEvaluator.ts`, and `tutorSchemas.ts`:** `npx vitest run --coverage` aborted due to the `vitest@4.1.12` / `@vitest/coverage-v8@5.1.2` incompatibility, yielding `0%` output.
- **Multi-instance production rate limiting on Vercel:** `lib/rateLimiter.ts` was inspected statically; serverless cold starts and cross-instance state sharing cannot be verified locally in single-process tests.
- **Live mobile viewport touch target measurements (`44×44` px) and keyboard focus travel:** Verified via Tailwind utility classes (`min-h-[44px] min-w-[44px]`) and JSX hooks in source files, not executed in a real mobile/headless browser viewport.
