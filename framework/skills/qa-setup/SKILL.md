---
name: qa-setup
description: Check every prerequisite for a QA run (Node, Playwright, browsers, .env, app reachability, Atlassian and Playwright MCP, adapters) and write qa-runs/setup-check.md. Use before the first run, when something fails, or when the user types /qa-setup.
argument-hint: "[web|api|both] [jira] [explore]"
---

# /qa-setup: prerequisite check

Goal: a `qa-runs/setup-check.md` that says READY or BLOCKED, with a fix for every failure.
The coordinator also runs this at the start of every run (`/qa-start`).

## 1. Know the tool

You are running in one of: `claude-code`, `cursor`, `copilot`. You know which tool you are in; if you are
not sure, ask the user. Call it `TOOL`.

## 2. Deterministic checks

Run:

```bash
npm run qa -- doctor --tool TOOL --scope <web|api|both> [--jira] [--explore]
```

- `--scope`: from the argument, or `both` when checking in general.
- `--jira`: add when the run's input is a Jira ticket (makes the Atlassian checks blocking).
- `--explore`: add when URL exploration is planned (makes the Playwright MCP check blocking).
- If `npm` itself fails because dependencies are missing, tell the user to run `npm install` and
  `npx playwright install` first.

Exit code 3 means BLOCKED. Read `qa-runs/setup-check.md` for the fix hints.

## 3. Checks only you can do (through your own MCP client)

Do these only when the matching MCP server is configured (the doctor table says so). Never print or
store tokens, emails, names or site URLs: record only pass/fail and a short reason.

1. **Atlassian MCP token / session.** Call the cheapest read-only Atlassian tool that proves you are signed
   in, such as the one that returns the current user (`atlassianUserInfo`) or the accessible sites
   (`getAccessibleAtlassianResources`).
   - Works: `npm run qa -- setup-record "Atlassian MCP signed in" pass "<n> site(s) reachable" --blocking`
   - Fails: `npm run qa -- setup-record "Atlassian MCP signed in" fail "<short error class>" --blocking`
     and tell the user how to fix it: re-authenticate the Atlassian server in this tool's MCP settings
     (OAuth in the browser), or configure API-token auth (`Authorization: Basic base64(email:token)` header)
     if their admin enabled it. Fallback if it cannot be fixed now: the user pastes the ticket.
2. **Jira project access** (only when the user gave a ticket key): fetch that issue read-only. Record
   `"Jira ticket readable"` pass/fail with `--blocking`.
3. **Playwright MCP** (only when exploration is planned): call a harmless tool such as listing tabs or
   taking a snapshot of `about:blank`. Record `"Playwright MCP works"` pass/fail.

Not configured and not needed: record `skip` with the reason.

## 4. Report

Post in chat, in at most 8 lines: READY or BLOCKED, each failure with its one-line fix, and the
orchestration mode from the doctor table (nested or flat). Do not paste the whole table.
