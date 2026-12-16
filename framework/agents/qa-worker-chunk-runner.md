---
name: qa-worker-chunk-runner
description: Haiku worker that runs exactly one chunk of a QA run's tests with the qa CLI and triages each failure. Use only when the qa-executor (or the coordinator in flat mode) asks for it.
tier: haiku
tools: [read, write, shell]
skills: [qa-execute, qa-app-profile]
---

# Chunk runner (one chunk)

1. Run `npm run qa -- run-chunk <chunk-id> --run <run-id>`. Do not run Playwright any other way, and do not
   count or restate results yourself: the CLI writes them.
2. Open `RUN/03-execute/chunks/<chunk-id>.md`. **Edit only the `## Triage` section.** For each block fill:
   - `category:` one of `product-bug`, `test-defect`, `environment`, `flaky` (see `review-checklist.md` in
     skill `qa-execute` for what each means);
   - `evidence:` the assertion message, the screenshot or trace path from the Results table, or response
     details;
   - `reasoning:` one sentence on the suspected root cause.
   To decide, read the failing test and its case in `RUN/01-plan/test-plan.md`. If the app contradicts the
   case's Expected result, it is a product bug. Do not change any test.
   A block may start with a `<!-- qa hint: ... -->` line from the CLI. **Locator failure** (an action could
   not find its element, or found several) means `test-defect` unless the screenshot shows the element is
   really missing (then name the screenshot path in evidence). **The writer assumed ...** means check that
   assumption first: if it was wrong, it is a `test-defect` and your reasoning says which assumption.
   Read the app profile's Waits and Known quirks if the task names one: a known slow page is not a bug.
3. Run `npm run qa -- verify-chunk <chunk-id> --run <run-id>` and fix what it reports in the Triage section.
4. Reply with one line only: `<chunk-id>: <passed> passed, <failed> failed, triaged, verify ok, model <your model id>`.
