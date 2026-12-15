# Using the QA framework

## 1. One-time setup

```bash
npm install
npx playwright install chromium          # add firefox / webkit if you set BROWSERS
cp .env.example .env                     # BASE_URL, API_URL, test account variable names
```

MCP servers (already in the repo, no secrets in them):

| Tool | File | Servers |
|---|---|---|
| Claude Code | `.mcp.json` | `atlassian` (`https://mcp.atlassian.com/v2/mcp`), `playwright` (`npx @playwright/mcp@latest`) |
| Cursor | `.cursor/mcp.json` | same |
| Copilot in VS Code | `.vscode/mcp.json` | same |

The first time a tool connects to Atlassian it opens a browser sign-in (OAuth). If your Atlassian admin
enabled API tokens, you can instead add an `Authorization: Basic <base64(email:token)>` header in the tool's
own MCP settings (never in these files).

Check everything:

```bash
npm run qa -- doctor --tool claude-code --jira     # or --tool cursor / copilot; exit 3 = blocked
```

or type `/qa-setup` in the tool: it also checks your Atlassian sign-in through the MCP server.

## 2. Run QA on a ticket

| Tool | How to start |
|---|---|
| Claude Code | `claude --model sonnet`, then `/qa-start PROJ-123` |
| Cursor | Agent chat, model **Claude Sonnet 5.5**, then `/qa-start PROJ-123` |
| Copilot (VS Code) | Agent picker → **qa-coordinator**, then `/qa-start PROJ-123` |

Input can also be a file (`/qa-start pilot/tickets/QADEMO-1.md`), pasted text, or a URL (you'll be asked to
approve read-only exploration).

The coordinator always asks **web UI, API, or both**, then walks through five phases. After each phase it
posts a short summary and asks **approve / request changes / stop**:

| Gate | You review |
|---|---|
| 0 Intake | ACs, scope, environment |
| 1 Plan | `01-plan/test-plan.md`, `traceability.md` |
| 2 Generate | the test code diff under `tests/`, `02-generate/summary.md` |
| 3 Execute | `03-execute/summary.md`, `results.md`; ask to rerun failures or a chunk if needed |
| 4 Report | `04-report/summary.html` and `04-report/playwright-report/index.html` |

Everything is written to `qa-runs/<run-id>/`. `/qa-status` shows progress; `/qa-resume` continues an
unfinished run, in the same tool or another one (start in Claude Code, resume in Copilot).

## 3. Nested vs flat orchestration

- **Nested:** coordinator → phase agent (Sonnet) → Haiku workers. Used by Cursor and local Claude Code.
- **Flat:** the coordinator runs the phase skill itself and starts the Haiku workers directly. Used where a
  subagent cannot start subagents: Claude Code cloud sessions (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`) and
  Copilot until its nesting is confirmed.

Override per tool in `framework.config.json` (`orchestration.perTool`). Files, gates and reports are the
same in both modes.

## 4. Running tests in CI

The **QA run in CI** workflow (Actions tab → Run workflow, on the branch that holds the run folder) runs
`execute` (chunk + every chunk) or any `qa` commands headless and uploads `qa-runs/<run-id>` as an artifact.
Unzip it into the repo and continue with `/qa-resume`: chunk runners triage, then `verify-chunk`, `merge`
and `report` work exactly as after a local run. Set `BASE_URL` / `API_URL` as repository variables and
`TEST_USER_EMAIL` / `TEST_USER_PASSWORD` as secrets.

## 5. The `qa` CLI

`npm run qa -- help` lists every command. Agents use it for every fact (state, gates, counts, chunks,
results, reports), so numbers never come from a model's memory.

## 6. Changing agents, skills or models

Edit only `framework/` (agents, skills, rules, `models.json`), then:

```bash
npm run sync          # regenerates .claude/, .cursor/, .github/agents|skills, AGENTS.md, CLAUDE.md
npm run check         # sync:check + typecheck + lint + unit tests
```

## 7. Versions this was built against (Dec 2026)

Node 22.18+, Playwright 1.63, Claude Code 2.1.x, Atlassian Rovo MCP v2 endpoint. Cursor and Copilot details:
see `docs/TOOL-CHECKS.md`.
