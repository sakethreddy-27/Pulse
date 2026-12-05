# Architecture

Pulse uses a strict 3-layer architecture inside a single Next.js (App Router) application:

```
+-------------------------------------------------------------------+
| Layer 1: Presentation (app/page.tsx, components/*)                |
|  - ConceptCardPanel, TutorChat, HintCard, WorkedSolutionCard      |
|  - Zero AI SDK imports, zero prompt strings, zero business logic  |
+---------------------------------+---------------------------------+
                                  | POST /api/tutor (JSON)
                                  v
+-------------------------------------------------------------------+
| Layer 2: API Gateway (app/api/tutor/route.ts)                     |
|  - Per-IP sliding-window rate limiter (lib/rateLimiter.ts)        |
|  - Zod payload validation (schemas/tutorSchemas.ts)               |
|  - Input sanitization (500-char cap, control-char stripping)      |
|  - Server-side GEMINI_API_KEY only; generic client error replies  |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| Layer 3: Domain Engine (lib/*, prompts/*, schemas/*)              |
|  - lib/conceptCard.ts: Immutable REFERENCE_VALUES & Concept Card  |
|  - lib/conceptRetriever.ts: Concept Card RAG chunk retriever      |
|  - prompts/*: Modular action prompts + delimited <learner_input>  |
|  - lib/geminiTutor.ts: Model failover + Zod output validation     |
|  - lib/checkpointEvaluator.ts: Pure trace checkpoint evaluation   |
|  - lib/guardrails.ts: Injection detection & Turn 1-2 leak guards  |
|  - lib/stateMachine.ts: Pure (state, event) -> { state, action }  |
|  - lib/fallbackTutor.ts: Deterministic fallback on provider error |
+-------------------------------------------------------------------+
```
