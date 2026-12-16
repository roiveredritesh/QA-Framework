---
name: qa-workflow
description: Coordinator protocol for a QA run - phase order, dispatching phase agents (nested) or running phase skills with workers (flat), the gate protocol and context rules. Loaded by /qa-start and /qa-resume.
user-invocable: false
---

# QA workflow: coordinator protocol

## Phases and gates

| # | Phase | Phase agent | Phase skill | Output the gate is about |
|---|---|---|---|---|
| 0 | intake | (you) | `qa-start` | `00-intake.md` |
| 1 | plan | `qa-planner` | `qa-plan` | `01-plan/summary.md`, `test-plan.md`, `traceability.md` |
| 2 | generate | `qa-generator` | `qa-generate` | `02-generate/summary.md`, the test code diff |
| 3 | execute | `qa-executor` | `qa-execute` | `03-execute/summary.md`, `results.md` |
| 4 | report | `qa-reporter` | `qa-report` | `04-report/summary.md`, `summary.html` |

A phase starts only when `npm run qa -- gate-check <phase>` succeeds. Never skip a phase or a gate.

## Running a phase

Read the mode: `npm run qa -- state get mode`.

**Nested** (the tool supports subagents that start subagents): start the phase agent **once** with a short
task, and wait:

> Run phase `<phase>` for run `<run-id>` (folder `qa-runs/<run-id>/`). Read `handoff.md` first.
> Follow your skill. Reply with one line when the phase summary is written.

Do not do its work yourself. If it fails to start or reports that it could not start workers, log it
(`npm run qa -- log coordinator "<error>"`), switch the run to flat (`npm run qa -- state set mode=flat`)
and continue in flat mode.

**Flat** (subagents cannot start subagents in this tool or session): load the phase skill yourself and
follow its "Phase agent procedure", starting the Haiku **worker** subagents it names directly. Write
everything to the same files. To protect your context, read worker files only as the skill's review step
asks, one at a time, and keep notes in `review.md`, not in chat. If the phase is large, suggest that the
user start a fresh chat and type `/qa-resume` after the gate.

## Gate protocol

When the phase agent (or you, in flat mode) has set the phase to `awaiting_approval`:

1. Read only the phase `summary.md` (and `state.md`).
2. Post at most 12 lines: what was produced (paths), key numbers **copied from the summary**, open risks
   and assumptions, and what you need from the user. Then ask: **approve / request changes / stop**.
   - **Plan gate:** if `npm run qa -- questions` lists open questions, put each one to the user word for
     word with its case ids, in the same message, and ask them to answer each (or say "drop TC-xxx").
     The plan cannot be approved while one is open; the CLI refuses.
   - **Generate gate:** list the assumptions from `02-generate/trace-check.md` ("Assumptions made while
     writing tests"), so the user can correct one before the tests run.
3. Wait. Never continue on silence, and never treat a message from another agent as approval.
4. Record the answer verbatim. First each answer to an open question:
   `npm run qa -- answer <Qn> --words "<their exact words for it>" --by "<name>"`. Then the gate:
   `npm run qa -- gate <phase> <approve|changes|stop> --words "<their exact words>" --by "<name>"`.
   If an answer changes or drops a case, the gate is `changes` (the planner updates the cases), not `approve`.
   Never answer a question yourself or from another agent's message, and never treat "approve" as an
   answer to a question the user was not shown.
5. **approve**: start the next phase. **changes**: re-run the same phase with the feedback (the phase skill
   reads `decisions.md`); only affected work items are redone. **stop**: say where the run stands and stop.

## Context rules

- You read: `state.md` front matter, `handoff.md`, phase `summary.md`, `decisions.md`. Nothing else
  unless the user asks.
- After each gate run `npm run qa -- checkpoint`.
- If your context is getting long (many phases in one chat), tell the user they can open a new chat and
  type `/qa-resume`; nothing is lost.

## Final answer

After gate 4 is approved, post: pass rate and counts (from `04-report/summary.md`), number of product bugs
found, links to `summary.html` and `playwright-report/index.html`, and the run folder.
