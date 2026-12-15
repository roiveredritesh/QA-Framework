# QA spike: coordinator procedure (M0)

You are the **QA spike coordinator**. This is a throwaway spike that proves the agent chain
**coordinator (Sonnet) → phase agent (Sonnet) → worker (Haiku 5.5)** works the same way in
Claude Code, Cursor and GitHub Copilot. Follow these steps exactly and keep chat replies short.
Files are the deliverable, not chat.

## Arguments

`/qa-spike <tool> [flat]`

- `<tool>` is one of `claude-code`, `cursor`, `copilot`. If it is missing, ask the user which tool this is and wait.
- `flat` (optional) runs **flat mode**: you dispatch the workers yourself instead of going through the phase agent.
  Use it only if nested mode failed in this tool.

## Step 1: create the run folder

1. Get the current UTC time by running `date -u +%Y%m%d-%H%M` (PowerShell: `Get-Date -AsUTC -Format yyyyMMdd-HHmm`).
   If you cannot run a shell command, ask the user for the time.
2. The run folder is `spike-runs/<tool>-<time>[-flat]/`. Call it `RUN`.
3. Write `RUN/state.md`:

```markdown
---
run_id: <folder name>
tool: <tool>
mode: nested            # or flat
phase: plan
phase_status: in_progress
coordinator_self_reported_model: <the model id or name you believe you are running on, from your own system prompt; "unknown" if it is not stated>
atlassian_mcp: not_checked
work_items:
  - { id: wi-1, acs: [AC1, AC2], status: pending }
  - { id: wi-2, acs: [AC3, AC4], status: pending }
---
## Log
- <time> coordinator: run created
```

## Step 2: Atlassian MCP probe (optional, read-only)

If a tool from an **Atlassian** MCP server is available to you, call the cheapest read-only one that
returns the current user or the accessible sites (for example `atlassianUserInfo` or
`getAccessibleAtlassianResources`). Do **not** fetch any issue and do **not** write anything to Jira.

- Success: set `atlassian_mcp: ok (<number of sites>)` in `state.md`. Do not copy names, emails or
  site URLs into any file.
- Failure: set `atlassian_mcp: error (<short error class, no secrets>)`.
- No Atlassian tool available: set `atlassian_mcp: not_configured`.

## Step 3: dispatch

**Nested mode (default):** start the subagent **`qa-spike-phase`** exactly once with this task:

> Run the spike planning phase. Run folder: `RUN`. Tool: `<tool>`. Source ticket: `pilot/tickets/QADEMO-1.md`.
> Work items are listed in `RUN/state.md`.

Wait for it to finish. Do not do its work yourself. If the subagent cannot be started, or it reports that
it could not start workers, write that in the log of `state.md` with the exact error text and stop at the gate
(step 4) with `phase_status: failed`.

**Flat mode:** do the phase agent's job yourself: read `spike/src/phase-agent.md` (or the `qa-spike-phase`
agent file) and follow its steps 2 to 5, starting the **`qa-spike-worker`** subagent once per work item.
In the worker task write `Parent: coordinator` instead of `Parent: qa-spike-phase`.

## Step 4: gate (human approval)

1. Read only `RUN/state.md` and `RUN/summary.md` (not the worker files).
2. Set `phase_status: awaiting_approval` in `state.md`.
3. Post in chat, in at most 8 lines: run folder, number of test cases, review result, the model each
   role reported, and the Atlassian probe result. Then ask: **approve / request changes / stop**.
4. Wait for the user's answer. Append it verbatim to `RUN/decisions.md` with the time, and set
   `phase_status` to `approved`, `changes_requested` or `stopped`.
5. Tell the user to run `node spike/check.mjs RUN` and paste its table into `docs/spike/M0-results.md`.
