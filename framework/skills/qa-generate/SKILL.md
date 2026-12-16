---
name: qa-generate
description: Generate phase of a QA run - batch the approved test cases, have Haiku workers write Playwright TypeScript tests (page objects, API clients, fixtures), review the code, and pass the static gates (typecheck, lint, every case traced to exactly one test). Use for /qa-generate or when the coordinator starts the generate phase.
argument-hint: "[run-id]"
---

# /qa-generate: generate phase

Run by `qa-generator` (nested) or the coordinator (flat), following the **Phase agent procedure**.
Workers: `qa-worker-test-writer` (Haiku). Conventions every test must follow: `reference/conventions.md`.

## Phase agent procedure

### 0. Start

```bash
npm run qa -- gate-check generate
npm run qa -- phase generate in_progress
npm run qa -- batches           # first time only; --force rebuilds and resets items
```

Read `RUN/handoff.md`, `RUN/01-plan/summary.md` and `RUN/02-generate/batches.md`, and the app profile the
handoff names (Frames, Stable selectors, Waits, Login flow; skill `qa-app-profile`). `qa batches` refuses to
run while the plan has an unanswered question: send that back to the coordinator, do not answer it. If `decisions.md` has
change requests for generate, redo only the affected batches.

### 1. Shared building blocks first (you, not workers)

Look at `tests/pages/`, `tests/api/`, `tests/fixtures/`. If several batches need the same page object or
API client and it does not exist, create a minimal version yourself first (with the locators from the app
profile and `01-plan/exploration/` if present), so workers extend one file instead of writing competing
ones. On an app with frames, the page object owns the `frameLocator`, so no spec has to know about frames. Keep it
small: methods are added by the workers that need them.

### 2. Dispatch writers

One `qa-worker-test-writer` per batch (parallel, at most 3 at a time, so they do not edit the same page
object at once; give batches that share a page object to the same round sequentially). Task:

> Write Playwright tests for batch `<batch-id>` of run `RUN`. Cases: `<TC ids>` in `RUN/01-plan/test-plan.md`
> (area `<area>`). Scope `<scope>`. Follow `.claude/skills/qa-generate/reference/conventions.md`
> (Copilot: `.github/skills/qa-generate/reference/conventions.md`). Put specs in
> `tests/specs/<ui|api>/<run-slug>/<area-slug>.<batch-id>.spec.ts` (one file per batch, so writers never
> edit the same spec). App profile: `apps/<app>.md`. Before writing a step the case does not spell out
> (marked `[Qn]`, or naming a control you cannot find in a page object, the profile or exploration), look at
> the real page with `npm run qa -- snapshot`, and record what you inferred as an `assumption` annotation.
> Write `RUN/02-generate/batches/<batch-id>.md` from the batch-report template. Reply in one line.

Mark the item `in_progress` before starting it.

### 3. Review each batch

Read the batch report and the files it lists; check them against `review-checklist.md`. Record a row per
batch in `RUN/02-generate/review.md`. Rework max 2 rounds, then fix it yourself. Mark accepted batches
`done` (`npm run qa -- item <batch-id> done --model <id from the reply>`).

### 4. Static gates (all must pass)

```bash
npm run typecheck
npm run lint
npm run qa -- verify-trace          # every approved case → exactly one test; writes trace-check.md
```

Optional smoke: `npx playwright test <one spec> --project=<project>` per new file, to catch broken
selectors early. A smoke failure caused by a product bug is fine; note it, do not "fix" the test to pass.

Then update the app profile with what this phase verified on the real page (one `profile note` each):
locators a writer checked with `snapshot` or a passing smoke run (as a Stable selectors row with the run id),
frames, and waits. Skip anything a writer only assumed.

### 5. Summary and handoff

Write `RUN/02-generate/summary.md` (max 40 lines): files created/changed (`git status --short tests/`),
tests per type, gate results (copy the PASS/FAIL lines), **every assumption** from `trace-check.md`
("Assumptions made while writing tests") with its case id, what went into the app profile, and anything
the user should look at in the diff. Then `npm run qa -- phase generate awaiting_approval` and `npm run qa -- checkpoint`.
Reply in one line: `generate ready: <n> tests, gates <pass|fail>, RUN/02-generate/summary.md`.
