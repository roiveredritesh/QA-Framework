---
name: qa-report
description: Report phase of a QA run - build the Playwright HTML report and the custom summary page with the qa CLI, have Haiku workers write the narrative sections from the report data, review them against the numbers, and hand the run over for sign-off. Use for /qa-report or when the coordinator starts the report phase.
argument-hint: "[run-id]"
---

# /qa-report: report phase

Run by `qa-reporter` (nested) or the coordinator (flat), following the **Phase agent procedure**.
Workers: `qa-worker-report-writer` (Haiku). Every number on the page comes from `qa report`; workers
write only three narrative blocks.

## Phase agent procedure

### 0. Start

```bash
npm run qa -- gate-check report
npm run qa -- phase report in_progress
npm run qa -- report        # builds 04-report/playwright-report, summary.html and report-data.json
```

### 1. Narrative

Register and dispatch one `qa-worker-report-writer` per block (in parallel):
`executive-summary`, `risk-assessment`, `next-steps`
(`npm run qa -- item narrative-<block> pending --phase report`). Task:

> Write the `<block>` section for run `RUN` from `RUN/04-report/report-data.json` and
> `RUN/03-execute/summary.md`. Write `RUN/04-report/narrative/<block>.md`. Follow the agent instructions
> for this block. Reply in one line.

### 2. Rebuild and review

```bash
npm run qa -- report          # injects the narrative
npm run qa -- report --check  # numbers in the narrative match the data; failures categorized; links resolve
```

Review with `review-checklist.md`. Rework max 2 rounds, then edit the narrative yourself. Mark items done with `--model <id from the reply>`.

### 3. Summary and handoff

Write `RUN/04-report/summary.md` (max 30 lines): KPI line (copied from `report-data.json` totals), AC
coverage, product bugs, the two report paths, and anything the user should check before sign-off. Then
`npm run qa -- phase report awaiting_approval` and `npm run qa -- checkpoint`.
Reply: `report ready: RUN/04-report/summary.html`.
