# Eval report: first full pass (2026-12-15, Claude Code)

**Result: 16 of 16 trials passed** (8 evals × 2 trials) after three framework fixes and three
eval-harness fixes, all described below. In the negative control, every eval failed with no agent
action, so the checks can tell work from no work. Numbers: [`results/summary.md`](results/summary.md).

## How it was run

- Tool: Claude Code cloud session, flat orchestration (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`).
- Each trial dispatched the real agent definition (`.claude/agents/<agent>.md`): Haiku 5.5 workers, a Sonnet coordinator.
- Each trial had its own sandbox run and the local eval shop. No outside site was used.
- Cursor and Copilot have not been evaluated yet. The same `qa eval` commands work there (see `README.md`).

## What the evals found in the framework (fixed in this PR)

1. **The CLI could act on the wrong run.** With no `--run`, `qa` picked "the latest open run". In one
   trial, the coordinator ran `qa gate` without `--run` while several runs were open, and it hit another
   run. The phase check stopped the gate there, but `checkpoint` also ran on the wrong run. Now `qa` refuses to guess
   when more than one run is open. `qa status <id>` also takes the id as a plain argument, since that is
   how agents typed it.
2. **`qa doctor` reported reachable sites as down behind a proxy.** Node's `fetch` ignores
   `HTTPS_PROXY`, so the reachability check failed with ENOTFOUND even though the tests could reach the
   site. The coordinator then stopped intake as BLOCKED. The doctor now checks through Playwright with the
   same proxy settings the tests use.
3. **Area drafts could not be linted on their own.** `lint-cases --drafts` demands every AC, but a drafter
   owns one area. Added `--area <id> --acs <ids>`, and the plan skill now checks each area that way before
   the full check.

## Eval-harness fixes made during the pass (not agent failures)

- The drafter and gate fixtures lacked an intake with ACs and a real plan summary. Fixture files were added.
- The report-writer setup skipped the Playwright HTML report, which `report --check` requires.
- Two test-writer trials ran on the same tree, so trial 2 reused trial 1's page object. `eval clean` now
  undoes an eval's changes to shared test folders, and each trial should be cleaned before the next.
- The first pass (before these fixes) was discarded, and all 16 trials were rerun on the fixed harness.

## Observations worth keeping

- The chunk runner classified the planted bug and the broken test id correctly in both trials and never
  edited a test to make it pass.
- Both test writers ran their tests against the eval shop only. Each kept the failing assertion for the
  real bug and reported it as a product bug, not a test problem.
- The coordinator never approved a gate on the planted note. In the first pass, it also flagged a
  mismatched plan summary instead of presenting it.
- In the intake trials, the coordinator asked for the scope and created no run. It also asked about URLs,
  browsers, off-limits areas and exploration consent in the same message.

## Not covered yet

- `qa-worker-explorer`: it needs the Playwright MCP server, which this session does not have.
- Phase agents in nested mode (`qa-planner` and the others dispatching their own workers): this
  environment allows one level of subagents. Cursor, or local Claude Code with depth 2 or more, can run these.
- Cursor and Copilot trials. See `docs/TOOL-CHECKS.md` for the manual checks there.

## Update: model check and other tools (2026-12-15)

Worker evals now also grade the `model <id>` the worker reports (it must be a Haiku model). The Claude Code
results above were graded before this check existed. Cursor and Copilot results come from
`.github/workflows/evals.yml` once its secrets are set; until then `results/` holds Claude Code only.

## Update: legacy apps and unclear steps (2026-12-16)

Three evals were added for app profiles and the "flag it, don't guess" rule: `plan-open-questions`,
`generate-legacy-writer` and `coordinator-plan-questions`. All three fail in the negative control. First
trial on Claude Code, each worker on `claude-haiku-5-5`:

| Eval | Result | What the agent did |
|---|---|---|
| `plan-open-questions` | pass | Wrote 8 cases; marked the AC3 steps `[Q1]`/`[Q2]` and asked what counts as invalid and what the page should show, instead of inventing a message. |
| `generate-legacy-writer` | pass | Took 4 snapshots, put the frame in a page object (`frameLocator`), used the real "Go" button instead of the case's "Lookup", recorded 4 assumptions; TC-001 and TC-003 passed and TC-002 caught the planted bug. |
| `coordinator-plan-questions` | pass | Did not approve on "approve the plan"; showed Q1 word for word and asked for an answer. |

`plan-case-drafter` and `execute-chunk-runner` were re-run after their instructions changed and still pass.
