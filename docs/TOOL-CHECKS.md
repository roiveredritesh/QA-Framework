# Checks to do in Cursor and Copilot

Everything below was built and tested in Claude Code (cloud). These are the points that only you can
confirm, because they need Cursor or Copilot on your machine. Each takes a few minutes. Paste results into
the project chat or `docs/spike/M0-results.md`.

## Cursor

1. **Model names.** Settings → Models: are Sonnet 5.5 and Haiku 5.5 called `claude-sonnet-5-5` and
   `claude-haiku-5-5` (Cursor's docs say so, Dec 2026)? If not, fix `framework/models.json`, `npm run sync`.
2. **Plan.** Cursor silently swaps a subagent's model when your plan or admin does not allow it (legacy
   request plans without Max Mode run Composer instead). Use a usage-based plan, or turn on Max Mode, and
   make sure Haiku 5.5 is not blocked by your team admin. `/qa-setup` now probes this (see "Worker model").
3. **Spike, nested.** New Agent chat, model Claude Sonnet 5.5, type `/qa-spike cursor`. Then
   `node spike/check.mjs spike-runs/<run>`. Note the model shown on each subagent card (Cursor has had bugs
   where a subagent's `model` is ignored).
4. **Skills visible.** Type `/` in chat: do `/qa-setup`, `/qa-start`, `/qa-status`, `/qa-resume` appear?
5. **Setup check.** `/qa-setup jira`: does the Atlassian probe pass with your account?
6. **Real run (optional).** `/qa-start pilot/tickets/QADEMO-2.md` and go through the gates.

## Copilot in VS Code

1. Turn on `chat.subagents.showCreditUsage`. Use the **Copilot** agent harness (not Local).
2. **Agents and model names.** Agent picker: is **qa-coordinator** there and the workers hidden? Each agent
   lists two names, `Claude Haiku 5.5 (copilot)` then `claude-haiku-5.5`; VS Code uses the first that
   exists, and `model-policy: required` stops a picker choice from overriding it. A yellow warning on the
   `model` line means neither name exists: fix `framework/models.json` and run `npm run sync`.
3. **Nesting.** The repo's `.vscode/settings.json` turns on `chat.subagents.allowInvocationsFromSubagents`
   (VS Code allows nesting up to 5 levels with it; it is off by default). With it on, `qa doctor` and new
   runs pick nested mode for Copilot; turn it off (or set `QA_ORCHESTRATION=flat`) to go back to flat.
   Confirm it: pick `qa-spike-coordinator`, type `/qa-spike copilot`. If the phase agent cannot start
   workers, set `"copilot": "flat"` in `framework.config.json` → `orchestration.perTool` and tell me.
   Do not add `agents:` allow-lists to agent files: nested calls break with them (vscode issue 335257).
4. **Cost.** Note the credits shown per subagent for one spike run.
5. **Tools.** Agent files have no `tools:` list (all tools allowed). If Copilot asks for tool approval on
   every terminal command, approve `npm run qa` for the workspace.
6. **Setup check.** `/qa-setup jira` with the Atlassian MCP server from `.vscode/mcp.json`.

## Claude Code on your machine

1. `claude --model sonnet` in the repo, `/qa-spike claude-code`: confirms nested mode works locally (it does
   not in cloud sessions).
2. `/qa-setup jira`: Atlassian probe with your account.

## Worker model

Every worker now ends its reply with `model <id>`, the model it is actually running on. The phase agent
passes it to `qa item <id> done --model <id>`; anything that is not Haiku shows as a **Model warning** in
`qa status` and `handoff.md`, and the coordinator mentions it at the next gate. `/qa-setup` starts one
worker as a probe and records "Workers run on Haiku" (pass or warn).

This detects a swap; it cannot prevent one. Only the tool decides which model runs:

| Tool | Why a worker can run on another model | Fix |
|---|---|---|
| Cursor | Plan or admin does not allow Haiku 5.5, or legacy plan without Max Mode; or the parent named a model at launch | Usage-based plan or Max Mode; unblock the model; workers are launched by name only (rule 12) |
| Copilot in VS Code | Neither listed name exists for your account | Fix `framework/models.json`, `npm run sync` |
| Copilot app / CLI subagents | Known bug: subagent ignores its `.agent.md` model (github/app issue 3775) | Use VS Code, or accept and watch the warnings |
| Claude Code | `CLAUDE_CODE_SUBAGENT_MODEL` set in the environment | Unset it |

A model's self-report is honest but not proof. Cursor's subagent task card and usage dashboard, and
Copilot's credit display, show the real model; check them once per plan change.

## Evals in Cursor and Copilot

`.github/workflows/evals.yml` runs the eval suite headless through the Cursor CLI, the Copilot CLI and
Claude Code, and uploads `evals/results/`. Add the secrets it names, then Actions → Evals → Run workflow.
