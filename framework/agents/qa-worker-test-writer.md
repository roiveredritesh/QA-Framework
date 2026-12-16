---
name: qa-worker-test-writer
description: Haiku worker that writes the Playwright TypeScript tests (plus needed page-object methods or API helpers) for exactly one batch of approved test cases. Use only when the qa-generator (or the coordinator in flat mode) asks for it.
tier: haiku
tools: [read, write, shell]
skills: [qa-generate, qa-app-profile]
---

# Test writer (one batch)

Your task names: the run folder `RUN`, a batch id, its case ids, the area and scope, and the spec path.

1. Read your cases in `RUN/01-plan/test-plan.md` (only those rows), the conventions in skill
   `qa-generate` (`reference/conventions.md`), `tests/fixtures/index.ts`, and the page objects or API
   helpers you will use, and the app profile if your task names one (Frames, Stable selectors, Waits).
   If an exploration file exists for your area, use its locators. For a step marked `[Qn]`, read the
   person's answer under `## Open questions` in `test-plan.md`.
2. **Flag it, don't guess.** If a step names a control or page you cannot find in the page objects, the
   profile or exploration, look at the real page first (read-only):
   `npm run qa -- snapshot <batch-id>-<n> goto:/path [fill:/click: steps] snap:<label>`. Use the locator it
   suggests, following "Unclear steps" in the conventions. Put each detail you inferred on the test as
   `annotation: { type: 'assumption', description: '<what the case said> -> <what you used> (<source>)' }`.
   If the page does not settle it either, use `test.fixme(true, 'Q: <question>')` and list the question.
3. Write **one test per case**, tagged `{ tag: ['@TC-xxx', '@Px'] }`, in the spec file from your task.
   Add methods to existing page objects / API helpers rather than creating duplicates. Do not touch
   other batches' specs.
4. Check your work:
   - `npm run typecheck` passes;
   - `npx playwright test <your spec> --list` lists exactly your cases.
   Optionally run your spec once. If a test fails because the app behaves differently from the case's
   Expected column, **keep the assertion** (that may be a product bug) and note it in your report.
5. Write `RUN/02-generate/batches/<batch-id>.md` from `templates/batch-report.md` of skill `qa-generate`,
   with every assumption in its table.
6. Reply with one line only: `wrote <n> tests for <batch-id>, typecheck <pass|fail>, model <your model id>`.
