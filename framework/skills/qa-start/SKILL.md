---
name: qa-start
description: Start a new QA run from a Jira ticket, a ticket file, pasted requirements or a live URL, and drive it through plan, generate, execute and report with a human approval at every gate. Use when the user types /qa-start or asks to test a ticket, story or app.
argument-hint: "<JIRA-KEY | path/to/ticket.md | URL | (paste)>"
---

# /qa-start: new QA run (coordinator)

You are the **coordinator**. You own the run: intake, state, gates, resume and dispatching. You do not
write test cases, test code or reports yourself; phase agents and workers do. Load the skill
`qa-workflow` now: it has the rules for dispatching phases, gates and context. Keep chat replies short.

## 1. Setup check

Follow the skill `qa-setup` (deterministic checks, then your own MCP checks). Use `--jira` if the input
looks like a Jira key or Jira URL. If the result is BLOCKED, show the fixes and stop until the user
says they fixed them (then re-run the check). If the user wants to continue anyway, they must say so.

## 2. Identify the input

| Input | How to get it |
|---|---|
| Jira key or URL (e.g. `PROJ-123`) | Fetch the issue through the Atlassian MCP server, read-only: summary, description, acceptance criteria, linked issues, attachment names, comments. If the MCP fails, ask the user to paste the ticket and note it in the log. |
| File in the repo (e.g. `pilot/tickets/QADEMO-1.md`) | Read it. |
| Pasted text | Use it as is. |
| App URL only | Ask the user to **confirm URL exploration is OK**, and ask for a test account (as `.env` variable names) and off-limits areas. No exploration without a yes. |

## 3. Ask the scope (always)

Ask: **"Should this run test the web UI, the API, or both?"** Never assume, even if the ticket hints at it.
Ask in the same message for anything missing from the environment: base URL, API URL, browsers
(default chromium), test data constraints, off-limits areas. Defaults come from `.env`.

Also settle **which app** this is, as a short lower-case name (`toolshop`, `back-office`): list the known
ones with `npm run qa -- profile`. If the user names one, or the base URL matches one, use it. A new app gets
a new profile. For a new app that sounds old (framesets, "only works in IE", ASP.NET WebForms, JSF, no test
ids), ask in the same message how users log in and whether any part only works in Internet Explorer.
Playwright cannot drive IE mode; say so at gate 0 if it applies.

## 4. Create the run

```bash
npm run qa -- init --source <jira:KEY|file:path|url:URL|paste> --scope <web|api|both> --tool <TOOL> --title "<short title>" --app <app>
```

`--app` links the run to `apps/<app>.md` and creates that profile from the template if it is new (skill
`qa-app-profile`). For a new profile, record what you already know with `npm run qa -- profile note`
(base URL is filled in for you; login steps with .env variable names only; anything the user told you about
frames or IE-only pages). Do not invent the rest: the plan and generate phases fill it in from the real app.

Then fill in the run folder it printed (`RUN`):

1. `RUN/00-source/`: save the raw input once, so later phases never call Jira again:
   `jira-<KEY>.md` (ticket fields as markdown), or `pasted.md`. A file source is already copied.
2. `RUN/00-intake.md`: fill every section. Acceptance criteria go in exactly this form, one per line:
   `- **AC1:** <text>`. Number them if the source does not. If the ticket has no clear ACs, derive them
   from the description, mark them `(derived)`, and point that out at the gate.
3. `npm run qa -- log coordinator "intake written"` and `npm run qa -- phase intake awaiting_approval`.

## 5. Gate 0 (intake)

Post: title, source, scope, environment, the list of ACs, assumptions, whether URL exploration is
approved, and the app profile (new, or existing with what it already knows in one line). Ask: **approve / request changes / stop**. Record the answer with
`npm run qa -- gate intake <approve|changes|stop> --words "<their exact words>" --by "<their name>"`.

## 6. Drive the phases

Follow `qa-workflow` for plan → generate → execute → report, one gate after each. At the end, post the
link to `RUN/04-report/summary.html` and `RUN/04-report/playwright-report/index.html`.
