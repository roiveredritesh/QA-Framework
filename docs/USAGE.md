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
| 1 Plan | `01-plan/test-plan.md`, `traceability.md`, and an answer to every **open question** |
| 2 Generate | the test code diff under `tests/`, `02-generate/summary.md`, the **assumptions** writers made |
| 3 Execute | `03-execute/summary.md`, `results.md`; ask to rerun failures or a chunk if needed |
| 4 Report | `04-report/summary.html` and `04-report/playwright-report/index.html` |

Everything is written to `qa-runs/<run-id>/`. `/qa-status` shows progress; `/qa-resume` continues an
unfinished run, in the same tool or another one (start in Claude Code, resume in Copilot).

### Unclear steps: flag it, don't guess

Agents do not invent a button, page, value or message that the ticket does not give.

- **Plan.** A vague step is marked `[Q1]` in the case and its question is listed under `## Open questions`
  in `test-plan.md`. At the plan gate the coordinator shows you each question. Answer them in chat; it
  records your words with `qa answer`. The plan cannot be approved while one is open (the CLI refuses),
  and `qa batches` refuses to start generation.
- **Generate.** Before writing a step the case does not spell out, the test writer looks at the real page,
  read-only, with `npm run qa -- snapshot` (frames, every form control with a suggested locator). Whatever it
  inferred (for example "the case says Lookup, the real button is Go") goes on the test as
  `annotation: { type: 'assumption' }`. `qa verify-trace` lists them in `trace-check.md`, the generate gate
  shows them to you, and the summary page has an "Assumptions" section.
- **Execute.** When a click or fill cannot find its element, the chunk file carries a hint, and triage
  calls it a **test-defect** (wrong locator, frame or wait) unless a screenshot shows the element is really
  missing. `qa verify-chunk` refuses a product-bug verdict on such a failure without that evidence.

### Legacy apps and app profiles

Every run is linked to an **app profile**, `apps/<app>.md` (`qa init ... --app <app>`). It records what the
framework learned about that app: frames and how to reach them, the login flow (by `.env` variable names),
locators that were checked against the real page, what to wait for after a postback, quirks, and parts
Playwright cannot drive (Internet Explorer mode, ActiveX, applets). Each phase reads it and adds what it
verified with `npm run qa -- profile note`, so the second run on an app starts where the first one stopped.
`npm run qa -- profile check` keeps secrets out of it. Commit the profiles.

For old apps (framesets, table-layout forms without labels, generated ids, slow postbacks), locators follow a
fixed order: test id, role and name, label, text, CSS on a stable `name`, and XPath only with a written
reason. Waits are web-first assertions on the new content, never sleeps. The details are in the skill
`qa-app-profile`. Apps that only work in Internet Explorer mode cannot be tested with Playwright; the
coordinator says so at intake.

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
