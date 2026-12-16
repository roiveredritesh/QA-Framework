---
name: qa-plan
description: Plan phase of a QA run - split the requirement into feature areas, have Haiku workers draft test cases (and explore the app when approved), review them, and produce an approved-ready test plan with AC-to-case traceability. Use for /qa-plan or when the coordinator starts the plan phase.
argument-hint: "[run-id]"
---

# /qa-plan: plan phase

Run by the `qa-planner` agent (nested mode) or by the coordinator (flat mode). Either way you follow the
**Phase agent procedure** below. Workers are `qa-worker-case-drafter` and `qa-worker-explorer` (Haiku).

## Phase agent procedure

Let `RUN` be `qa-runs/<run-id>/` (from your task, or `npm run qa -- status`).

### 0. Start

```bash
npm run qa -- gate-check plan        # refuses if intake is not approved
npm run qa -- phase plan in_progress
```

Read `RUN/handoff.md`, `RUN/00-intake.md` and the source in `RUN/00-source/`. If the handoff names an
app profile, read its Login flow, Known quirks and Not testable here sections (skill `qa-app-profile`). If `decisions.md` has a
"changes_requested" entry for plan, read it: redo only what it asks for.

### 1. Work breakdown

Split the ACs into **feature areas**: one per group of related ACs, or per page/flow/endpoint. Aim for
2 to 6 areas, each with 1 to 3 ACs. Write `RUN/01-plan/work-breakdown.md`:

```markdown
| Area id | Area | ACs | Type(s) | Explore flow |
|---|---|---|---|---|
| area-1 | Product search | AC1 | UI | /  → search box → results |
```

Give each area a **case id range** so ids never clash between workers: area-1 gets TC-001..TC-019,
area-2 TC-020..TC-039, and so on. Register work items:
`npm run qa -- item area-1 pending --phase plan --note "AC1; TC-001..019"` (one per area, plus
`explore-<flow>` items if exploring).

### 2. Exploration (only if `00-intake.md` says URL exploration is approved)

Start one `qa-worker-explorer` per flow (in parallel if your tool allows), with this task:

> Explore flow `<flow>` of `<base URL>` for run `RUN`. Starting page: `<url>`. Goal: `<what to look at>`.
> Off-limits: `<list>`. App profile: `apps/<app>.md` (read it first). Write `RUN/01-plan/exploration/<flow>.md`
> from the template in skill `qa-explore`.

Mark each item `done` when its file exists (`npm run qa -- item explore-<flow> done --model <id from the reply>`).
Then copy what exploration found about frames, waits and quirks into the profile with
`npm run qa -- profile note "<section>" "<fact> (seen in exploration/<flow>.md)"`.

No Playwright MCP? A drafter or you can still look at a page with `npm run qa -- snapshot` (read-only).
Only with exploration approved.

### 3. Draft cases

Start one `qa-worker-case-drafter` per area (parallel where possible). Task:

> Draft test cases for area `<area-id>` (`<area name>`) of run `RUN`.
> ACs: `<AC ids with text>`. Scope: `<web|api|both>`. Case ids: `<TC-0xx..TC-0yy>`.
> Read `RUN/00-intake.md`, the app profile `apps/<app>.md` if there is one, and, if present,
> `RUN/01-plan/exploration/<flow>.md`. Flag what the ticket does not say: mark the step `[Q1]` and add the
> question under `## Open questions`; do not invent buttons, pages, values or messages.
> Write `RUN/01-plan/cases/<area-id>.md` using `.claude/skills/qa-plan/templates/cases.md`
> (Copilot: `.github/skills/qa-plan/templates/cases.md`). Reply in one line.

Set each item to `in_progress` before you start it.

### 4. Review each draft

For each `cases/<area-id>.md`, check it against `review-checklist.md` (in this skill's folder). Record a
row per area in `RUN/01-plan/review.md` (accept / rework + reasons). For rework, start the same worker
again with the reasons (max 2 rounds), then fix it yourself and say so. Mark accepted areas `done`.
Check each area on its own with `npm run qa -- lint-cases --drafts --area <area-id> --acs <its AC ids>`;
once all areas are in, `npm run qa -- lint-cases --drafts` must show 0 errors.

### 5. Merge into the test plan

Write `RUN/01-plan/test-plan.md`: a short intro (scope, environment, assumptions, out of scope), then a
`## Open questions` section, then one `## <Area name>` section per area containing its case table,
unchanged in format.

**Open questions.** Collect every drafter's questions into the one section, numbered again from Q1 across
the plan, and update the `[Qn]` markers in the case steps to match. Keep each line in the drafter's form:
`- **Q1** (TC-004, TC-005): <question> · **Answer:** open`. Merge duplicates. Drop a question only if the
ticket or the app profile already answers it (then fix the step and say so in `review.md`). Never answer a
question yourself: only the person does, at the gate. Then:

```bash
npm run qa -- lint-cases --write     # must be 0 errors; writes 01-plan/traceability.md
```

### 6. Summary and handoff

Write `RUN/01-plan/summary.md` (max 40 lines): number of cases (from lint-cases output), by type and
priority, ACs covered (from `traceability.md`), negative/edge cases count, assumptions, what was explored,
and **every open question in full** with its case ids (from `npm run qa -- questions`), because the
coordinator shows them to the person at the gate and the gate cannot be approved until each is answered. Then:

```bash
npm run qa -- phase plan awaiting_approval
npm run qa -- checkpoint
```

Reply to the coordinator in one line: `plan ready: <n> cases for <m> ACs, RUN/01-plan/summary.md`.
