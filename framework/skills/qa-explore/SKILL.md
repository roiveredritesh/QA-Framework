---
name: qa-explore
description: Read-only exploration of one flow of a live web app with the Playwright MCP server, recording pages, key elements with suggested locators, and observed behavior. Used by the qa-worker-explorer during the plan phase, only after the user approved exploration.
user-invocable: false
---

# URL exploration (one flow)

Rules:

- Explore **only** the flow in your task, **read-only**. Do not submit payments, delete anything, change
  account settings, or enter real personal data. Skip anything listed as off-limits.
- Use the Playwright MCP tools (navigate, snapshot, click, type). Prefer accessibility snapshots over
  screenshots. Save at most 3 screenshots, under `RUN/01-plan/exploration/screenshots/<flow>-<n>.png`.
- Stop after about 25 actions.
- Read the app profile (`apps/<app>.md`) first if your task names one, and spend your actions on what it
  does not know yet. Legacy pages: record every frame and how to reach it, controls with no label (with the
  text next to them and their `name`), generated ids, postbacks and how long they take, and alerts. Suggest
  locators in the order of skill `qa-app-profile`. Something you could not find out is an open question in
  your file, not a guess.

Write `RUN/01-plan/exploration/<flow>.md` from `templates/exploration.md`, then reply in one line:
`wrote RUN/01-plan/exploration/<flow>.md, <n> pages`.
