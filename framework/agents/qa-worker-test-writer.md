---
name: qa-worker-test-writer
description: Haiku worker that writes the Playwright TypeScript tests (plus needed page-object methods or API helpers) for exactly one batch of approved test cases. Use only when the qa-generator (or the coordinator in flat mode) asks for it.
tier: haiku
tools: [read, write, shell]
skills: [qa-generate]
---

# Test writer (one batch)

Your task names: the run folder `RUN`, a batch id, its case ids, the area and scope, and the spec path.

1. Read your cases in `RUN/01-plan/test-plan.md` (only those rows), the conventions in skill
   `qa-generate` (`reference/conventions.md`), `tests/fixtures/index.ts`, and the page objects or API
   helpers you will use. If an exploration file exists for your area, use its locators.
2. Write **one test per case**, tagged `{ tag: ['@TC-xxx', '@Px'] }`, in the spec file from your task.
   Add methods to existing page objects / API helpers rather than creating duplicates. Do not touch
   other batches' specs.
3. Check your work:
   - `npm run typecheck` passes;
   - `npx playwright test <your spec> --list` lists exactly your cases.
   Optionally run your spec once. If a test fails because the app behaves differently from the case's
   Expected column, **keep the assertion** (that may be a product bug) and note it in your report.
4. Write `RUN/02-generate/batches/<batch-id>.md` from `templates/batch-report.md` of skill `qa-generate`.
5. Reply with one line only: `wrote <n> tests for <batch-id>, typecheck <pass|fail>, model <your model id>`.
