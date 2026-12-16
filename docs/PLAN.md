# QA Framework: Architecture and Implementation Plan

Status: **Approved** 2026-12-15; implementation in progress (see milestones §11)
Date: 2026-12-15 (rev 2: Jira via Atlassian MCP, setup check, Copilot in VS Code, demo pilot)

## 1. Goal

A spec-driven, multi-agent QA workflow that takes a requirement (usually a Jira ticket, sometimes a live URL) and produces:

1. An approved **test plan** (test cases with traceability to the requirement).
2. Approved **Playwright tests in TypeScript** (web UI, API, or both).
3. **Executed results**, run in chunks by worker subagents.
4. A **Playwright HTML report** plus a **custom summary page** with deep detail.

It must behave the same way in **Claude Code, Cursor and GitHub Copilot**.

### Requirements captured

| # | Requirement | Where it is handled |
|---|---|---|
| R1 | Coordinator agent drives phases like spec-driven development and always knows progress | §4, §6 |
| R2 | Each phase is an agent + skill pair | §4, §5 |
| R3 | Phase agents and coordinator run on Sonnet; they delegate to Haiku 5.5 subagents and review their work | §4.2, §8 |
| R4 | Human approval in chat at the end of every phase | §6.1 |
| R5 | Every step's progress and output saved to `.md` files; resume support | §6 |
| R6 | Context-window aware; push enough work to subagents | §7 |
| R7 | Inputs: Jira mostly; URL exploration sometimes (confirm with user) | §5.0 |
| R8 | Ask per run: web UI, API, or both | §5.0 |
| R9 | Report: Playwright HTML + custom detailed summary | §5.4 |
| R10 | Same behavior in Claude Code, Cursor, Copilot | §8 |
| R11 | Execution split into chunks handed to subagents to reduce hallucination | §5.3 |
| R12 | Jira through the Atlassian MCP server, with a setup step that validates the token and other prerequisites | §5.S, §5.0 |
| R13 | Copilot is used in VS Code with usage-based billing | §8, §12 |

## 2. Design principles

1. **Files are the source of truth, not chat.** Every phase reads its inputs from files and writes its outputs to files. Any tool, any session, any model can pick up a run by reading `qa-runs/<run-id>/`.
2. **Facts come from scripts, judgment comes from models.** Counting tests, splitting chunks, running Playwright, parsing results and building the HTML summary are done by a small TypeScript CLI (`qa`). LLMs plan, write tests, triage failures and review. This is the main defense against hallucinated numbers, and it is also what makes the three tools behave identically: they all call the same CLI.
3. **One canonical definition, generated adapters.** Agents, skills and rules are written once in `framework/` and a sync script emits each tool's native files. Nobody edits generated files by hand.
4. **Small contexts.** Workers get one bounded chunk and a strict output template. Phase agents read summaries, not raw artifacts. The coordinator reads only `state.md` and phase summaries.
5. **Hard gates.** No phase starts until the previous phase's approval is recorded in `state.md`.

## 3. High-level flow

```
            ┌──────────────────────── Coordinator (Sonnet) ───────────────────────┐
            │ reads/writes qa-runs/<id>/state.md · asks human at every gate       │
            └───┬─────────────┬───────────────┬────────────────┬──────────────┬───┘
                │             │               │                │              │
          Phase 0        Phase 1         Phase 2          Phase 3        Phase 4
          Intake         Plan            Generate         Execute        Report
          (coord.)       Planner         Generator        Executor       Reporter
                         (Sonnet)        (Sonnet)         (Sonnet)       (Sonnet)
                           │                │                │              │
                     Haiku workers    Haiku workers    Haiku workers   Haiku workers
                     (case drafting,  (write specs,    (run 1 chunk    (narrative
                      URL explore)     page objects)    each, triage)   sections)
                │             │               │                │              │
              GATE          GATE            GATE             GATE           GATE
          (human OK)    (human OK)      (human OK)       (human OK)     (sign-off)
```

Each phase agent follows the same loop:

```
split work (script or agent) → dispatch Haiku workers (parallel where possible)
→ each worker writes its own output file from a template
→ phase agent reviews every output against a checklist → rework (max 2 rounds) or accept
→ phase agent writes phase summary + updates state.md → returns to coordinator
→ coordinator presents summary in chat and waits for approval
```

## 4. Agents and skills

### 4.1 Roster

| Agent | Model | Role | Paired skill |
|---|---|---|---|
| `qa-coordinator` | Sonnet | Owns the run: intake, state, gates, resume, dispatching phase agents | `qa-workflow` (state machine + gate protocol) |
| `qa-planner` | Sonnet | Splits requirement into feature areas, dispatches drafters/explorers, reviews and merges into the test plan | `qa-test-planning` |
| `qa-generator` | Sonnet | Batches approved cases, dispatches writers, reviews code, runs static checks | `qa-playwright-generation` |
| `qa-executor` | Sonnet | Creates chunks via CLI, dispatches runners, verifies results against JSON, merges | `qa-test-execution` |
| `qa-reporter` | Sonnet | Builds reports via CLI, dispatches narrative writers, reviews final report | `qa-reporting` |
| `qa-worker-case-drafter` | Haiku 5.5 | Drafts test cases for one feature area | uses `qa-test-planning` templates |
| `qa-worker-explorer` | Haiku 5.5 | Explores one URL/flow with Playwright MCP, records pages, elements, flows | `qa-url-exploration` |
| `qa-worker-test-writer` | Haiku 5.5 | Writes specs + page objects / API clients for one batch of cases | `qa-playwright-generation` |
| `qa-worker-chunk-runner` | Haiku 5.5 | Runs one chunk via CLI, triages its failures | `qa-test-execution` |
| `qa-worker-report-writer` | Haiku 5.5 | Writes one narrative section from given data | `qa-reporting` |

Skills hold the *how* (procedures, templates, checklists, conventions). Agents hold the *who* (role, model, tool permissions, which skill to load). A skill is usable on its own as a slash command in all three tools, so a user can also run one phase manually.

### 4.2 Review responsibility

Every Haiku output is reviewed by its Sonnet phase agent against a written checklist in the skill (`review-checklist.md`). Review results are saved (`review.md` per phase) with an accept / rework decision per item. Rework is capped at 2 rounds per item; after that the phase agent fixes it itself and notes it.

## 5. Phases in detail

### 5.S Setup check (`/qa-setup`, also run automatically at the start of every run)

Before any run, the coordinator runs a prerequisite check and refuses to start Intake until the blocking items pass. Deterministic checks run in the `qa doctor` CLI; checks that need an MCP connection are done by the agent through the tool's own MCP client and written into the same report.

| Check | How | Blocking? |
|---|---|---|
| Node.js and npm versions | `qa doctor` | Yes |
| Project dependencies installed, Playwright version | `qa doctor` | Yes |
| Playwright browsers installed for configured projects | `qa doctor` (`npx playwright install --dry-run` / launch probe) | Yes (UI runs) |
| Atlassian MCP server configured in this tool | `qa doctor` reads the tool's MCP config file (`.mcp.json` for Claude Code, `.cursor/mcp.json` for Cursor, `.vscode/mcp.json` for VS Code) | Yes (Jira input) |
| Atlassian MCP token/session valid and the Jira site reachable | Agent calls a cheap read-only Atlassian MCP tool (e.g. list accessible resources / current user) | Yes (Jira input) |
| Read access to the target Jira project | Agent fetches the given ticket key (or a known one) | Yes (Jira input) |
| Playwright MCP available (for URL exploration) | Config check + a no-op tool call | Only if exploration is chosen |
| `.env` has required variables (base URLs, test credentials) | `qa doctor` checks names only, never prints values | Yes |
| Target app and API base URL reachable | `qa doctor` HTTP probe | Yes |
| `framework/` adapters in sync | `npm run sync:check` | Warning |

Output: `qa-runs/setup-check.md` (timestamp, tool, pass/fail per check, fix hint per failure). The repo ships MCP config templates for all three tools, so the Atlassian and Playwright MCP servers are set up the same way everywhere; credentials stay in each tool's own secret storage or `.env`, never in the repo.

### 5.0 Intake (coordinator)

1. Identify the input: Jira key/URL, pasted story/PRD, or app URL.
   - **Jira:** fetch through the Atlassian MCP server (validated in the setup check): summary, description, acceptance criteria, linked issues, attachments list and comments. The raw ticket is saved to `00-source/jira-<KEY>.md` so later phases never call Jira again. If the MCP server is down, the user can paste the ticket instead and the run notes it.
   - **URL:** ask the user to confirm exploration is OK, plus credentials/test account and any off-limits areas (e.g. payments, deletes).
2. **Ask scope: Web UI, API, or both** (always asked, never assumed).
3. Collect environment: base URL(s), API base URL, auth method, browsers, test data constraints.
4. Link the run to its **app profile** `apps/<app>.md` (created from a template if new; §5.5).
5. Write `00-intake.md`, create `state.md`, show the summary → **Gate 0**.

### 5.1 Plan (qa-planner)

1. Planner breaks the requirement into feature areas (one per acceptance-criterion group or page/flow) and writes `01-plan/work-breakdown.md`.
2. If URL exploration was approved, dispatch one `explorer` per flow (Playwright MCP, read-only, no destructive actions) → `01-plan/exploration/<flow>.md` (pages, key elements with suggested locators, observed behavior, screenshots path).
3. Dispatch one `case-drafter` per area → `01-plan/cases/<area>.md` using the case template:
   `TC-ID · title · type (UI/API) · priority · preconditions · steps · expected · test data · requirement ref (AC id)`.
4. Planner reviews: every AC covered, no duplicates, negative/edge/boundary cases present, API cases include status codes and schema checks, priorities sensible.
5. **Flag it, don't guess:** a step the ticket does not pin down is marked `[Qn]` with a question under `## Open questions`. The person answers each at Gate 1 (`qa answer`); `qa gate plan approve` and `qa batches` refuse while one is open.
6. Output: `01-plan/test-plan.md` (merged cases) + `01-plan/traceability.md` (AC → TC matrix) + `01-plan/summary.md` → **Gate 1**.

> Optional: reuse Playwright's built-in Test Agents (planner/generator/healer, installed via `npx playwright init-agents`) as reference prompts. We keep our own definitions so the flow, files and gates stay identical across tools.

### 5.2 Generate (qa-generator)

1. Generator batches approved cases (default 3–5 per batch, same page/endpoint together) → `02-generate/batches.md`.
2. Dispatch one `test-writer` per batch. Conventions enforced by the skill:
   - UI: Page Object Model under `tests/pages/`, `getByRole`/`getByTestId` locators first, web-first assertions, no fixed waits.
   - API: `request` fixture, typed clients under `tests/api/`, schema validation (e.g. zod), status + body + headers asserted.
   - Every test tagged with its case id, e.g. `test('… @TC-012', …)` or `{ tag: ['@TC-012', '@P1'] }`, for traceability.
   - Shared fixtures and auth (`storageState`) in `tests/fixtures/`.
3. Each worker writes `02-generate/batches/<batch>.md` (files created, cases covered, assumptions). Before an unclear step it looks at the real page with `qa snapshot` (read-only; frames and unlabeled controls included) and records each inferred detail as a Playwright `assumption` annotation, which `qa verify-trace`, Gate 2 and the summary page show.
4. Generator runs static gates via CLI: `tsc --noEmit`, ESLint, `playwright test --list` (every approved TC id must appear exactly once). Optionally a smoke run of one test per file.
5. Generator reviews code against checklist, writes `02-generate/review.md` + `summary.md` → **Gate 2** (user can open the diff).

### 5.3 Execute (qa-executor)

1. `qa chunk` (script, not LLM) splits the suite into chunks (default ≤ 10 tests or ≤ 1 spec file per chunk, grouped by project/tag) → `03-execute/chunks.md`.
2. Dispatch one `chunk-runner` per chunk (bounded parallelism, default 3). The runner:
   - runs `qa run-chunk <n>`, which calls Playwright with that chunk's files/grep and `--reporter=blob,json` into `03-execute/raw/chunk-<n>/`;
   - **does not count or restate results itself**: the CLI writes the factual table (passed/failed/skipped/flaky, durations, error messages, trace paths) into `03-execute/chunks/chunk-<n>.md`;
   - adds only triage per failure: *product bug / test defect / environment / flaky*, with evidence (error, screenshot, trace path). An action that could not find its element is a *test defect* unless a screenshot shows the element is missing (`qa verify-chunk` enforces the evidence).
3. Optional healing (Q6): for *test defect* only, at most 1 fix attempt per test, diff recorded, rerun once.
4. Executor verifies each chunk file against its JSON (counts and test ids must match exactly; mismatch → rerun chunk), then `npx playwright merge-reports` into one blob/JSON.
5. Output: `03-execute/summary.md` → **Gate 3** (user can ask to rerun failures or specific chunks).

### 5.4 Report (qa-reporter)

1. `qa report` (script) builds:
   - **Playwright HTML report** from merged blob → `qa-runs/<id>/04-report/playwright-report/`.
   - **Custom summary page** `04-report/summary.html` (single self-contained file) with: run metadata (ticket, env, scope, commit), KPI tiles (total, pass %, fail, flaky, skipped, duration), results by feature area / priority / UI vs API / browser, **requirement → test case → test → result traceability matrix**, every failure with triage category, error, screenshot thumbnail, trace link and suspected root cause, flaky list, coverage gaps (ACs without passing tests), duration hot spots, links into the Playwright report.
2. `report-writer` workers write only narrative blocks (executive summary, risk assessment, recommended next steps) from the data file, and these are injected into the template.
3. Reporter reviews: numbers in narrative match data; every failure has a category; links resolve.
4. Output `04-report/summary.md` → **Gate 4 (final sign-off)**.

### 5.5 App profiles and legacy apps

`apps/<app>.md` holds what runs learned about one app: frames, login flow, verified locators, waits, quirks, and parts Playwright cannot drive. Each phase reads it; phase agents add facts with `qa profile note` (`qa profile check` rejects secret values). Legacy locator order: test id, role + name, label, text, CSS on a stable `name`, XPath only with a reason; frames through `frameLocator` in page objects; no sleeps. Skill: `qa-app-profile`.

## 6. State, progress and resume

### 6.1 Run folder

```
qa-runs/<run-id>/                    # e.g. 2026-12-15-PROJ-123
  state.md                           # machine-readable front matter + human log
  handoff.md                         # ≤150 lines "resume capsule": where we are, next action
  00-source/                         # raw Jira ticket / pasted input, saved once
  00-intake.md
  01-plan/  work-breakdown.md  exploration/  cases/  test-plan.md  traceability.md  review.md  summary.md
  02-generate/  batches.md  batches/  review.md  summary.md
  03-execute/  chunks.md  chunks/  raw/  summary.md
  04-report/  playwright-report/  summary.html  summary.md
  decisions.md                       # every gate: date, approver's words, requested changes
```

Generated test code lives in the normal project tree (`tests/…`), not in the run folder, so it is reused across runs.

### 6.2 `state.md` format

```markdown
---
run_id: 2026-12-15-PROJ-123
source: { type: jira, ref: PROJ-123 }
scope: both            # web | api | both
phase: execute         # intake | plan | generate | execute | report | done
phase_status: in_progress   # pending | in_progress | awaiting_approval | approved | changes_requested
gates: { intake: approved, plan: approved, generate: approved, execute: pending, report: pending }
work_items:            # per-phase units with status, so resume knows what is left
  - { id: chunk-01, status: done }
  - { id: chunk-02, status: in_progress }
  - { id: chunk-03, status: pending }
updated: 2026-12-15T10:42:00Z
---
## Log
- 10:30 executor: created 3 chunks
- 10:41 chunk-01 done (8 passed, 1 failed)
```

The CLI owns writes to the front matter (`qa state set …`), which keeps it valid YAML regardless of which model or tool is driving.

### 6.3 Gate protocol (human in the loop)

At the end of each phase the coordinator posts: what was produced (paths), key numbers, open risks/assumptions, and asks: **approve / request changes / stop**. The user answers in chat. The coordinator records the reply verbatim in `decisions.md` and sets the gate. "Request changes" re-enters the same phase with the feedback as input; only affected work items are redone.

### 6.4 Resume

`/qa-resume [run-id]` (default: latest run that isn't `done`):
1. Read `state.md` + `handoff.md` only.
2. Items `done` are skipped; `in_progress` items are treated as not done and re-run (workers are idempotent: they overwrite their own output file).
3. If `phase_status: awaiting_approval`, re-present the gate instead of continuing.

Resume works across tools: start in Claude Code, resume in Cursor, finish in Copilot.

## 7. Context-window strategy

- **Coordinator** never reads test code or raw results; only `state.md`, `handoff.md`, phase `summary.md`.
- **Phase agents** read the previous phase's summary/plan and their workers' output files, never raw JSON (they use CLI summaries).
- **Workers** receive: one work item, the relevant template, and paths. Hard caps in the skills: ≤ 5 cases per writer batch, ≤ 10 tests per chunk, ≤ 1 flow per explorer.
- **Output templates** with fixed sections keep worker replies short; the worker's chat reply is one line ("wrote <path>, status") since the file is the deliverable.
- **Checkpoint before and after every work item** (`state.md` + `handoff.md`), so a compaction or a crashed session loses at most one item.
- Recommend starting a **fresh chat per phase** (`/qa-resume`) on long runs; the design makes that free.

## 8. Cross-tool design

### 8.1 What each tool supports today (researched 2026-12-15)

| Capability | Claude Code | Cursor | GitHub Copilot (VS Code) |
|---|---|---|---|
| Project instructions | `CLAUDE.md` (can import `AGENTS.md`) | `AGENTS.md`, `.cursor/rules/*.mdc` | `AGENTS.md` or `.github/copilot-instructions.md` |
| Custom agents/subagents | `.claude/agents/*.md` | `.cursor/agents/*.md` (also reads `.claude/agents/`; `.cursor` wins on name clash) | `.github/agents/*.agent.md` |
| Per-agent model | `model: sonnet / haiku / <full id>` | `model: <model id>`; **known bug: subagent model not always honored** | `model:` (name or preference list), subject to plan/org policy |
| Subagent nesting | Yes, up to 3 levels below main by default; `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` can lower it (cloud sessions set 1, seen in M0) | Main + direct subagents can spawn; grandchildren can't | Copilot harness: `task` tool; nesting not documented for it (Local harness needs a setting, max depth 5) |
| Skills (`SKILL.md`) | `.claude/skills/` | `.agents/skills/`, `.cursor/skills/`, also `.claude/skills/` | `.github/skills/` (Copilot harness) |
| Slash commands | skills (user-invocable) | skills `/skill-name` | skills `user-invocable` / `.github/prompts/*.prompt.md` |
| Hide worker agents from picker | n/a | n/a | `user-invocable: false` |

Sources: [Claude Code subagents](https://code.claude.com/docs/en/sub-agents), Cursor [subagents](https://cursor.com/docs/subagents) and [skills](https://cursor.com/docs/skills), [Cursor forum: subagent model not respected](https://forum.cursor.com/t/subagent-model-choice-not-respected/163645), VS Code [subagents](https://code.visualstudio.com/docs/agents/subagents), [custom agent file reference](https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference), [agent skills reference](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference), [custom instructions reference](https://code.visualstudio.com/docs/agents/reference/custom-instructions-reference), [Playwright Test Agents](https://playwright.dev/docs/test-agents).

Note: Copilot's handoff buttons only work in VS Code's Local harness, which is deprecated (removal planned Feb 2027), so the design does not depend on them.

### 8.2 Portable core + generated adapters

```
framework/                         # canonical, tool-neutral (edit here only)
  agents/<name>.md                 # role prompt + front matter: model_tier: sonnet|haiku, tools: [...], skills: [...]
  skills/<name>/SKILL.md           # Agent Skills standard; + templates/, checklists/
  rules/constitution.md            # global rules (gates, file-first, no invented numbers)
  models.yaml                      # tier → model id per tool
scripts/sync-adapters.ts           # generates everything below
AGENTS.md                          # generated: constitution + entry points (read by Cursor, Copilot)
CLAUDE.md                          # generated: "@AGENTS.md" import + Claude-specific notes
.claude/agents/  .claude/skills/   # Claude Code (Cursor also reads .claude/skills)
.cursor/agents/  .cursor/rules/qa.mdc
.github/agents/*.agent.md  .github/skills/  .github/copilot-instructions.md
```

`models.yaml` maps tiers so the Sonnet/Haiku split is configured once:

```yaml
sonnet: { claude-code: sonnet, cursor: <cursor id for Sonnet>, copilot: "<Copilot picker name for Sonnet>" }
haiku:  { claude-code: haiku,  cursor: <cursor id for Haiku 5.5>, copilot: "<Copilot picker name for Haiku 5.5>" }
```

A CI check (`npm run sync:check`) fails if generated files are out of date.

### 8.3 Same behavior, different plumbing

What the user sees is identical in all tools: the same commands (`/qa-setup`, `/qa-start`, `/qa-status`, `/qa-resume`, plus per-phase `/qa-plan`, `/qa-generate`, `/qa-execute`, `/qa-report`), the same questions, the same files, the same gates, the same reports.

What differs is internal, and the plan compensates:

| Gap | Compensation |
|---|---|
| Nesting depth differs (coordinator → phase agent → worker needs 2 levels) | Claude Code and Cursor support it. For Copilot, if the spike (M0) shows nesting doesn't work in its harness, the generator emits a **flat mode**: the coordinator loads the phase skill itself and dispatches Haiku workers directly, then reviews them. Files, gates and outputs stay the same. |
| Cursor may ignore the subagent `model` field (open bug) | Pin explicit model ids (not `inherit`); each worker records the model it ran on in its output file's front matter where the tool exposes it; documented as a known limitation. Correctness does not depend on the model because facts come from the CLI and every output is reviewed. |
| Copilot model choice and cost (Ritesh uses Copilot in VS Code with usage-based billing) | `model:` as a preference list (Haiku first, fallback second) in each `.agent.md`. Because billing is per usage, Haiku workers keep cost down, and M0 measures cost per phase with VS Code's `chat.subagents.showCreditUsage` setting. Target the Copilot harness, not the deprecated Local harness. |
| Different tool names in agent front matter (Read/Bash vs terminal/editFiles) | Canonical `tools:` uses abstract names (`read`, `write`, `shell`, `browser`, `spawn`) mapped per tool by the sync script. |
| Main-thread model picked by the user in Cursor/Copilot | Coordinator agent file pins Sonnet; `/qa-start` reminds the user to pick the `qa-coordinator` agent. |

## 9. The `qa` CLI (deterministic layer)

TypeScript, run via `npx qa …` (package scripts), no LLM inside.

| Command | Purpose |
|---|---|
| `qa doctor` | Prerequisite checks for `/qa-setup` (§5.S) |
| `qa init <run-id>` | Create run folder from templates |
| `qa state get/set` | Read/write `state.md` front matter safely |
| `qa checkpoint` | Update `handoff.md` from state + latest summaries |
| `qa lint-cases` | Validate case files (ids unique, required fields, AC refs exist) |
| `qa verify-trace` | Every approved TC appears in exactly one test (`playwright test --list`) |
| `qa chunk` | Split suite into chunks |
| `qa run-chunk <n>` | Run one chunk, write factual `chunk-<n>.md` |
| `qa merge` | `playwright merge-reports`, verify chunk counts |
| `qa report` | Build Playwright HTML + `summary.html` |
| `qa profile init/check/note` | App profile `apps/<app>.md` |
| `qa questions`, `qa answer` | Open plan questions and the person's answers |
| `qa snapshot` | Read-only page snapshot: frames, controls with suggested locators, ARIA |

## 10. Repository layout (target)

```
framework/ …                  (see §8.2)
cli/                          qa CLI source
tests/
  pages/  api/  fixtures/  specs/ui/  specs/api/
playwright.config.ts          projects: chromium, firefox, webkit, api
qa-runs/                      run artifacts (what gets committed: see Q7)
docs/PLAN.md, docs/USAGE.md
```

## 11. Implementation milestones (one PR each)

| # | Milestone | Done when |
|---|---|---|
| M0 | **Cross-tool spike**: a toy coordinator → Sonnet subagent → Haiku subagent chain in Claude Code, Cursor and Copilot (VS Code); Atlassian MCP connected in each | Confirmed nesting + model pinning behavior per tool; §8.1 table updated with facts; flat-mode decision for Copilot; Copilot usage cost per phase measured |
| M1 | Repo scaffold: Playwright + TS config, ESLint, `framework/` skeleton, `sync-adapters`, constitution, `AGENTS.md`, MCP config templates, `qa doctor` + `/qa-setup` | `npm run sync` generates all three adapters; setup check passes in all three tools; CI check green |
| M2 | `qa` CLI: init, state, checkpoint, chunk, run-chunk, merge | Unit tests; run on a sample suite |
| M3 | Coordinator + intake + gate protocol + resume | Start in one tool, resume in another on a dummy run |
| M4 | Planner phase (Jira + paste + URL exploration) | Plan for a sample ticket with traceability |
| M5 | Generator phase (UI + API conventions, static gates) | Generated suite compiles, all TCs traced |
| M6 | Executor phase (chunking, triage, verification, merge) | Correct merged results; mismatch detection proven |
| M7 | Reporter phase (Playwright HTML + custom summary) | Summary page reviewed by Ritesh |
| M8 | End-to-end pilot on the demo app (§11.1) in all three tools + `docs/USAGE.md` | Same artifacts produced in each tool; seeded bugs found and triaged as product bugs |

### 11.1 Pilot: public demo app and sample tickets

There is no real app or ticket yet, so the pilot uses **Toolshop** ([practicesoftwaretesting.com](https://practicesoftwaretesting.com)), a public practice e-commerce app built for testers. It fits well because:

- It has both a **web UI** and a documented **REST API** ([Swagger](https://api.practicesoftwaretesting.com/api/documentation)), so all three scopes (web, API, both) can be tested.
- It has a **"with bugs" copy** ([with-bugs.practicesoftwaretesting.com](https://with-bugs.practicesoftwaretesting.com)), so we can check that the framework really finds and triages failures, not just reports green runs.
- It has public test accounts and its source is on GitHub ([testsmith-io/practice-software-testing](https://github.com/testsmith-io/practice-software-testing)), so we can run it locally if the shared instance is slow.
- Facts from [API Challenges' Toolshop page](https://apichallenges.com/practice-sites/apps/toolshop). The database is shared, so tests must create their own data and use no real personal data.

Sample tickets, stored in the repo as `pilot/tickets/QADEMO-*.md` and fed in as pasted input, so the pilot needs no Jira project. Ritesh will test the Atlassian MCP path on his own setup and report which fallbacks are needed:

**QADEMO-1 · Customer can search, filter and add a product to the cart** (scope: web)
- AC1: Searching "pliers" shows only products whose name contains "pliers".
- AC2: Filtering by category "Hand Tools" and sorting by price low→high orders results correctly.
- AC3: From a product page, the user can set a quantity and add it to the cart; the cart badge shows the quantity.
- AC4: The cart page shows each line's unit price, quantity and the correct total.
- AC5: Removing a line updates the total; an empty cart shows an empty state.

**QADEMO-2 · Products API supports listing, search and detail** (scope: API)
- AC1: `GET /products` returns a paginated list with the documented fields.
- AC2: `GET /products/search?q=<term>` returns only matching products.
- AC3: `GET /products/{id}` returns 200 for a valid id and 404 for an unknown id.
- AC4: Responses match the schema in the Swagger docs.

**QADEMO-3 · Registered customer can log in and see their account** (scope: both)
- AC1: Valid credentials log the user in (UI) and `POST /users/login` returns a token (API).
- AC2: Invalid password shows an error (UI) and returns 401 (API).
- AC3: A logged-in user sees their name on the account page; `GET /users/me` with the token returns the same user.

Pilot sequence: run each ticket against the normal site in Claude Code, then repeat in Cursor and Copilot and compare artifacts; finally run QADEMO-1 against the buggy site and confirm the seeded defects show up as *product bug* in the summary page.

## 12. Risks

- **Tool feature drift**: these agent features change monthly. Mitigation: generator isolates tool specifics; M0 spike; versions pinned in `docs/USAGE.md`.
- **Haiku quality on complex tests**: mitigated by small batches, templates, Sonnet review, and capped rework.
- **Flaky environments** inflate failures: triage category + rerun-failed option at Gate 3.
- **Copilot usage cost**: billing is per usage, so many Sonnet reviews could get expensive. Mitigation: Haiku does the bulk work, rework capped at 2 rounds, cost per phase measured in M0 and shown in the run summary when the tool exposes it.
- **Shared demo app**: Toolshop's public database is shared and may be reset or slow. Mitigation: tests create their own data; fall back to running it locally.
- **Secrets**: credentials only via `.env` (git-ignored) and Playwright `storageState`; never written into run `.md` files.

## 13. Open questions for Ritesh

Answered 2026-12-15: Jira comes through the **Atlassian MCP server** with a setup step that validates the token and other prerequisites (§5.S); Copilot is used **in VS Code with usage-based billing** (§8.3, §12); there is **no pilot app or ticket yet**, so the pilot uses the Toolshop demo app and sample tickets (§11.1).

Still open:

1. **Pilot app**: OK to use Toolshop (§11.1) for the pilot?
2. **Atlassian MCP fallbacks**: Ritesh is testing the MCP on his setup and will report which fallbacks are needed.
3. **CI**: should runs also be executable headless in CI (GitHub Actions) without an AI tool, using only the `qa` CLI on already-approved tests?
4. **Browsers/devices**: Chromium only, or Chromium + Firefox + WebKit (+ mobile viewports)?
5. **Auto-healing** in Execute: allowed (1 attempt, test defects only, shown at Gate 3), or report-only?
6. **Run artifacts in git**: commit `qa-runs/**/*.md` for history, or keep all run output git-ignored?
7. **Chunk and batch sizes**: OK with defaults (≤ 10 tests per chunk, ≤ 5 cases per writer, 3 parallel workers)?
