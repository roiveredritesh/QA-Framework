# QA-Framework

Spec-driven, multi-agent QA workflow: plan test cases, generate Playwright TypeScript tests, execute them in chunks, and produce HTML reports. Works in Claude Code, Cursor and GitHub Copilot.

See [docs/PLAN.md](docs/PLAN.md) for the architecture and implementation plan.

## Quick start

```bash
npm install
npx playwright install chromium
cp .env.example .env        # set BASE_URL / API_URL
npm run qa -- doctor --tool claude-code   # or cursor / copilot
```

Then in your AI tool: `/qa-start <JIRA-KEY | pilot/tickets/QADEMO-1.md | URL>`
(in Copilot, first pick the **qa-coordinator** agent). See [docs/USAGE.md](docs/USAGE.md).

## Layout

| Path | What |
|---|---|
| `framework/` | The only place to edit agents, skills, rules and models. `npm run sync` generates `.claude/`, `.cursor/`, `.github/agents|skills`, `AGENTS.md`, `CLAUDE.md`. |
| `cli/` | The `qa` CLI (`npm run qa -- help`): state, gates, chunking, running, merging, reports. No LLM inside. |
| `tests/` | Generated Playwright tests: `fixtures/`, `pages/`, `api/`, `specs/ui|api/<ticket>/`. |
| `qa-runs/<run-id>/` | Everything a run produces: state, plan, review notes, results, reports. |
| `pilot/tickets/` | Sample tickets for the Toolshop demo app. |
| `evals/` | Eval suite for the agents: fixtures, a local eval shop, cases and graded results (`npm run qa -- eval list`). |
| `spike/` | M0 cross-tool spike. |

## Status

- Plan: [docs/PLAN.md](docs/PLAN.md)
- How to use it: [docs/USAGE.md](docs/USAGE.md)
- What to check in Cursor and Copilot: [docs/TOOL-CHECKS.md](docs/TOOL-CHECKS.md)
- M0 spike results: [docs/spike/M0-results.md](docs/spike/M0-results.md)
- Pilot runs: `qa-runs/2026-12-15-QADEMO-*` (all three signed off)
- Evals: [evals/README.md](evals/README.md), first pass in [evals/REPORT.md](evals/REPORT.md)
