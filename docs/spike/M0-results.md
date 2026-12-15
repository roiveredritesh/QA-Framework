# M0 spike results

How to produce these: [spike/README.md](../../spike/README.md). One section per tool.
Fill in "UI showed" from the tool itself, not from what the agents wrote.

## Summary (fill in when all three are done)

| Question | Claude Code | Cursor | Copilot (VS Code) |
|---|---|---|---|
| Nested chain (coordinator → phase → worker) works? | Not in the cloud container (depth limit set to 1); local run pending | | |
| Phase agent ran on Sonnet (UI showed) | Self-reported `claude-sonnet-5-5` | | |
| Workers ran on Haiku 5.5 (UI showed) | Self-reported `claude-haiku-5-5` (flat run) | | |
| Exact model names that worked in agent files | `sonnet` / `haiku` | | |
| Flat mode needed? | Yes when `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` is 1 | | |
| Atlassian MCP probe | Not configured in the cloud container | | |
| Cost of one spike run | ~31k subagent tokens (phase + 2 workers) | | |
| Tool version | Claude Code 2.1.347 (cloud) | | |

## Decisions that follow

- **Both modes ship in the framework, chosen per tool at setup.** Nesting can be switched off by the
  environment (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` in Claude Code cloud sessions), so the framework
  cannot assume it. `qa doctor` detects the limit for Claude Code and `framework.config.json`
  (`orchestration.mode`: `auto | nested | flat`) records the choice. In flat mode the coordinator loads the
  phase skill itself and dispatches the Haiku workers; files, gates and outputs are identical.
- Flat mode for Copilot: _pending the local Copilot run_ (default to `flat` until proven).
- Model names for `framework/models.yaml`: Claude Code `sonnet` / `haiku` confirmed; Cursor and Copilot
  names are still guesses.
- Changes to PLAN.md §8.1: Claude Code nesting depth is configurable and can be 1; noted in PLAN.md.

## Claude Code

Run in the Claude Code cloud session (Claude Code 2.1.347). The main thread there is Opus 5.5 and cannot
be switched to Sonnet, so the coordinator role ran on Opus.

**Nested run `spike-runs/claude-code-20261215-0557`: failed as a finding.** `qa-spike-phase` started and
reported Sonnet 5.5, but it had no `Agent` tool, because the container sets
`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`. It logged `nesting: failed` and did not do the workers' job,
which is the intended behavior. `check.mjs`: 5 checks failed (expected: no workers ran).

**Flat run `spike-runs/claude-code-20261215-0557-flat`: all 12 checks passed.** The coordinator
dispatched two `qa-spike-worker` subagents in parallel. Both reported `claude-haiku-5-5`, wrote 21 test
cases (11 + 10) with unique ids and negative/edge cases for every AC, about 11 s each.

| Role | Self-reported model |
|---|---|
| coordinator | claude-opus-5-5 (cloud main thread) |
| qa-spike-phase (nested run) | claude-sonnet-5-5 |
| worker wi-1, wi-2 (flat run) | claude-haiku-5-5 |

Still to do on your machine: run `/qa-spike claude-code` with `claude --model sonnet`, where the default
depth is 3, to confirm nested mode, and check `/cost` for the models used.

## Cursor

_Not run yet._

## Copilot (VS Code)

_Not run yet._
