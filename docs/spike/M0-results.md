# M0 spike results

How to produce these: [spike/README.md](../../spike/README.md). One section per tool.
Fill in "UI showed" from the tool itself, not from what the agents wrote.

## Summary (fill in when all three are done)

| Question | Claude Code | Cursor | Copilot (VS Code) |
|---|---|---|---|
| Nested chain (coordinator → phase → worker) works? | | | |
| Phase agent ran on Sonnet (UI showed) | | | |
| Workers ran on Haiku 5.5 (UI showed) | | | |
| Exact model names that worked in agent files | `sonnet` / `haiku` | | |
| Flat mode needed? | | | |
| Atlassian MCP probe | | | |
| Cost of one spike run | | | |
| Tool version | | | |

## Decisions that follow

- Flat mode for Copilot: _pending_
- Model names for `framework/models.yaml` (M1): _pending_
- Changes to PLAN.md §8.1: _pending_

## Claude Code

_Not run yet._ This container could not run it: the cloud session cannot start a signed-in nested
`claude` process, so the Claude Code run also needs to happen on your machine.

## Cursor

_Not run yet._

## Copilot (VS Code)

_Not run yet._
