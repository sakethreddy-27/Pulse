# Pulse — AI Learning Companion ("Teach, Don't Tell")

A Socratic Binary Search tutoring web application built with Next.js (App Router), TypeScript, Tailwind CSS, Zod, Vitest, and Google GenAI.

## Chosen Vertical

**The AI Learning Companion — Teach, Don't Tell** (EdTech / Interactive CS Tutoring), built strictly around the provided **Binary Search** Concept Card without unrelated topics or external datasets.

## Approach & Logic

Instead of letting a chatbot dump answers or manage session limits in prompts, **Pulse** separates **AI judgment** from **application-enforced flow**:

1. **Concept Card Grounding & RAG ([lib/conceptCard.ts](lib/conceptCard.ts), [lib/conceptRetriever.ts](lib/conceptRetriever.ts)):** All grading, hints, and worked solutions come from a single immutable Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`, expected `mid` sequence `4, 6, 5`, final index `5`, `3` middle elements inspected). A lightweight retriever surfaces only the relevant Binary Search invariant chunks and missing checkpoints for each turn.
2. **Deterministic 3-Turn State Machine ([lib/stateMachine.ts](lib/stateMachine.ts)):** Enforces all counters (`turnCount` 0–3, `hintsUsed` 0–2, `clarificationUsed` boolean), input lockouts after Turn 3 or completion, answer-leakage sanitization on Turns 1–2, prompt-injection pre-checks, and deterministic Understanding Labels (`Demonstrated Understanding`, `Developing`, `Getting Started` — zero arbitrary percentages).
3. **3-Layer Separation:**
   - **Presentation (`app/page.tsx`, `components/`):** Pure React UI with zero AI SDK imports, zero prompt strings, and zero API keys.
   - **API Gateway (`app/api/tutor/route.ts`):** Validates payloads with Zod, keeps `GEMINI_API_KEY` strictly on the server, and returns updated state.
   - **Domain Engine (`lib/`):** Framework-agnostic TypeScript modules tested independently with Vitest.

## How the Solution Works

1. **Practice Sheet:** Displays the 0-indexed array `[3, 8, 12, 17, 23, 31, 38, 42, 56]` and `target 31` pinned above the chat thread.
2. **Turn 1–3 Interaction Flow:**
   - **Turn 1:** A complete valid trace ends immediately with `Demonstrated Understanding`. A too-brief answer or question-confusion receives 1 neutral **Clarifying Question** (`clarificationUsed = true`, no hint penalty, capping the rest of the run to Hint 1). Partial or incorrect answers receive **Hint 1** (`hintsUsed = 1`).
   - **Turn 2:** A correct answer completes the run (`Demonstrated Understanding` if `hintsUsed === 0`, else `Developing`). Otherwise the tutor gives **Hint 1** (if clarification was used on Turn 1) or **Hint 2** (`hintsUsed = 2`).
   - **Turn 3:** A correct answer completes the run; any non-correct response reveals the structured **Worked Solution** (iteration table + stat tiles) and `Getting Started` summary with a gap-targeted next step.
   - **Redirects & Show Solution:** Empty, off-topic, and prompt-injection messages consume 1 turn and return a brief redirect without incrementing `hintsUsed`. Clicking **Show solution** (or asking plainly for the answer) consumes the current turn, reveals the worked solution, and ends the run.
3. **AI Integration & Fallback ([lib/geminiTutor.ts](lib/geminiTutor.ts), [lib/fallbackTutor.ts](lib/fallbackTutor.ts)):** Calls Google GenAI (`gemma-4-31b-it` → `gemma-4-26b-a4b-it` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite`) with `temperature: 0.2`, native JSON `responseSchema`, `3.5s` per-model / `12s` total timeout, and Zod validation. If all models are unavailable or fail, a clearly labelled `Fallback mode` takes over gracefully.

## Local Setup & Deployment (Vercel Free Tier)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your server-side Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. Run tests and dev server:
   ```bash
   npm test
   npm run dev
   ```
4. **Deploy to Vercel (no login / zero PII):** Connect this GitHub repo in Vercel, add `GEMINI_API_KEY` under Project Environment Variables, and deploy with default Next.js settings.

## Automated Tests

Run `npm test` to execute all **15** Vitest tests in [tests/tutorFlow.test.ts](tests/tutorFlow.test.ts), covering first-attempt mastery, Turn 1 clarification without penalty, clarification-to-Hint-1 ceiling, partial answers, 3-turn worked solution reveal, UI & text Show Solution, empty/off-topic redirects, prompt-injection defense, Turn 4 lockout + reset, provider failure fallback, RAG chunk retrieval, and numeric guess hint counting.

## Assumptions & Known Limitations

- **Single Concept Scope:** Locked strictly to the Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`).
- **Stateless Client Session (Zero PII):** No login or database is used; state lives in memory for the current run and resets cleanly on **Start Over** / **Start new run** or page refresh.
- **Fallback Pattern Matching:** When all live Gemini/Gemma endpoints are unreachable, deterministic pattern matching grades traces with less phrasing flexibility than the live LLM.
