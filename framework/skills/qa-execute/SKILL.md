---
name: qa-execute
description: Execute phase of a QA run - split the suite into chunks with the qa CLI, have Haiku chunk-runners run one chunk each and triage failures, verify every chunk against Playwright's JSON, and merge the results. Use for /qa-execute or when the coordinator starts the execute phase.
argument-hint: "[run-id]"
---

# /qa-execute: execute phase

Run by `qa-executor` (nested) or the coordinator (flat), following the **Phase agent procedure**.
Workers: `qa-worker-chunk-runner` (Haiku). The CLI runs the tests and writes every number; workers only
add triage. This is what keeps results honest.

## Phase agent procedure

### 0. Start

```bash
npm run qa -- gate-check execute
npm run qa -- phase execute in_progress
npm run qa -- chunk                  # first time only; --force rebuilds
```

Read `RUN/handoff.md` and `RUN/03-execute/chunks.md`, and the app profile's Waits and Known quirks. On a rerun request ("rerun failures" or "rerun
chunk-03" in `decisions.md`), only rerun those chunks.

### 1. Dispatch runners

One `qa-worker-chunk-runner` per chunk, at most `execute.parallelChunks` (default 3) at a time. Task:

> Run chunk `<chunk-id>` of run `<run-id>`: `npm run qa -- run-chunk <chunk-id> --run <run-id>`, then triage
> every failure in `RUN/03-execute/chunks/<chunk-id>.md` (Triage section only), then
> `npm run qa -- verify-chunk <chunk-id> --run <run-id>`. Reply in one line.

### 2. Verify every chunk yourself

```bash
npm run qa -- verify-chunk all
```

Record each chunk with the model its runner reported:
`npm run qa -- item <chunk-id> done --phase execute --model <id from the reply>`.

Each problem means: the runner edited facts (rerun the chunk), counts do not match (rerun), or triage is
missing or invalid (send back to the runner, max 2 rounds, then triage it yourself). `verify-chunk` also
refuses a `product-bug` on a failure where an action could not find its element, unless the evidence names
a screenshot or trace that shows the element is really missing. Review triage quality
with `review-checklist.md`: a "test-defect" or "flaky" verdict needs evidence, and a product bug must not be
waved away as a test problem.

### 3. Healing (only if `healing.enabled` in `framework.config.json`)

For failures triaged **test-defect** only: one fix attempt per test (selector or wait, never the
assertion's intent), record the diff in `RUN/03-execute/healing.md`, rerun that chunk, verify again.

Add environment quirks this run showed (session timeouts, nightly data resets, slow pages) to the app
profile with `npm run qa -- profile note "Known quirks" "..."` or `"Waits and loading"`.

### 4. Merge

```bash
npm run qa -- merge      # verifies totals; writes 03-execute/results.md
```

### 5. Summary and handoff

Write `RUN/03-execute/summary.md` (max 40 lines): the totals table **copied from `results.md`**, failures
by triage category, test-defects caused by a wrong assumption or locator (so the user sees they are test
mistakes, not app bugs), the product bugs in one line each (case, what failed, evidence path), flaky tests,
environment problems, and options for the user (rerun failures, rerun a chunk, accept). Then
`npm run qa -- phase execute awaiting_approval` and `npm run qa -- checkpoint`.
Reply: `execute ready: <passed>/<total> passed, <n> product bugs, RUN/03-execute/summary.md`.
