# Checks to do in Cursor and Copilot

Everything below was built and tested in Claude Code (cloud). These are the points that only you can
confirm, because they need Cursor or Copilot on your machine. Each takes a few minutes. Paste results into
the project chat or `docs/spike/M0-results.md`.

## Cursor

1. **Model names.** Settings → Models: are Sonnet 5.5 and Haiku 5.5 called `claude-sonnet-5-5` and
   `claude-haiku-5-5`? If not, fix `framework/models.json` and run `npm run sync`.
2. **Spike, nested.** New Agent chat, model Claude Sonnet 5.5, type `/qa-spike cursor`. Then
   `node spike/check.mjs spike-runs/<run>`. Note the model shown on each subagent card (Cursor has had bugs
   where a subagent's `model` is ignored).
3. **Skills visible.** Type `/` in chat: do `/qa-setup`, `/qa-start`, `/qa-status`, `/qa-resume` appear?
4. **Setup check.** `/qa-setup jira`: does the Atlassian probe pass with your account?
5. **Real run (optional).** `/qa-start pilot/tickets/QADEMO-2.md` and go through the gates.

## Copilot in VS Code

1. Turn on `chat.subagents.showCreditUsage`. Use the **Copilot** agent harness (not Local).
2. **Agents and model names.** Agent picker: is **qa-coordinator** there and the workers hidden? Do the
   `model` values `Claude Sonnet 5.5 (copilot)` / `Claude Haiku 5.5 (copilot)` resolve (no warning in the
   agent file)? If not, fix `framework/models.json` and run `npm run sync`.
3. **Spike.** Pick `qa-spike-coordinator`, type `/qa-spike copilot`. If the phase agent can start workers,
   nesting works: set `"copilot": "nested"` in `framework.config.json` → `orchestration.perTool`. If not,
   run `/qa-spike copilot flat` and keep flat.
4. **Cost.** Note the credits shown per subagent for one spike run.
5. **Tools.** Agent files have no `tools:` list (all tools allowed). If Copilot asks for tool approval on
   every terminal command, approve `npm run qa` for the workspace.
6. **Setup check.** `/qa-setup jira` with the Atlassian MCP server from `.vscode/mcp.json`.

## Claude Code on your machine

1. `claude --model sonnet` in the repo, `/qa-spike claude-code`: confirms nested mode works locally (it does
   not in cloud sessions).
2. `/qa-setup jira`: Atlassian probe with your account.
