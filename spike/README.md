# M0 cross-tool spike

Goal (from [docs/PLAN.md](../docs/PLAN.md) §11, M0): prove that the chain
**coordinator (Sonnet) → phase agent (Sonnet) → worker (Haiku 5.5)** works in Claude Code, Cursor and
GitHub Copilot in VS Code, find out where model pinning is honored, decide on flat mode for Copilot,
check the Atlassian MCP connection in each tool, and measure Copilot cost.

The spike is a toy version of the planning phase: the phase agent splits 4 acceptance criteria of
[QADEMO-1](../pilot/tickets/QADEMO-1.md) into 2 work items, starts one Haiku worker per item, reviews
their test cases, writes a summary, and the coordinator asks you for approval. Everything is written to
`spike-runs/<tool>-<time>/`, and `spike/check.mjs` grades the run from those files.

## What is in here

| Path | What |
|---|---|
| `spike/src/*.md` | The three prompts, written once (coordinator skill, phase agent, worker) |
| `spike/models.json` | Which model each tier uses in each tool |
| `spike/build-adapters.mjs` | Generates the tool files below from `src/` (`--check` fails if they are stale). Preview of M1's sync script |
| `.claude/skills/qa-spike/`, `.claude/agents/qa-spike-*.md` | Claude Code (Cursor also reads `.claude/skills`) |
| `.cursor/agents/qa-spike-*.md` | Cursor (wins over `.claude/agents` on the same name) |
| `.github/agents/qa-spike-*.agent.md`, `.github/skills/qa-spike/` | Copilot in VS Code |
| `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json` | Atlassian (`https://mcp.atlassian.com/v2/mcp`) and Playwright MCP servers for each tool |
| `spike/check.mjs` | Grades a run folder and prints the rows for the results file |
| [`docs/spike/M0-results.md`](../docs/spike/M0-results.md) | Where the findings go |

Never edit the generated files by hand: change `spike/src/` or `spike/models.json`, then run
`node spike/build-adapters.mjs`.

## Before you start (once)

1. Pull the branch and open the repo folder in the tool.
2. Node 18+ is enough; the spike has no npm dependencies.
3. Atlassian MCP (optional for the spike): the first time a tool connects it opens an Atlassian sign-in
   in the browser. If you use an API token instead, put it in the tool's own secret storage, not in
   these files.

## Run it

Run each tool once in **nested** mode. If a tool reports `nesting: failed`, run it again with `flat`.

### Claude Code

1. In the repo folder run `claude --model sonnet`. Approve the project MCP servers if asked.
2. Type `/qa-spike claude-code` and answer the approval question at the end.
3. Type `/cost` (or `/usage` if your version has no `/cost`) and note which models appear and the cost.

### Cursor

1. Check the exact model names in **Cursor Settings → Models**. If Sonnet 5.5 and Haiku 5.5 are not
   `claude-sonnet-5-5` and `claude-haiku-5-5`, change `spike/models.json`, run
   `node spike/build-adapters.mjs`, and note the real names in the results file.
2. Open a new Agent chat, pick **Claude Sonnet 5.5** in the model picker.
3. Type `/qa-spike cursor`. Watch the subagent cards: note the model each card shows (Cursor has a
   known bug where a subagent's `model` is not always honored).

### GitHub Copilot in VS Code

1. Turn on the setting `chat.subagents.showCreditUsage`.
2. Use the **Copilot** agent harness (not the deprecated Local one).
3. In the agent picker choose **qa-spike-coordinator**, then type `/qa-spike copilot`.
4. Note the model and credits shown on each subagent indicator.
5. If the phase agent could not start workers, run `/qa-spike copilot flat` in a new chat.

## After each run

```bash
node spike/check.mjs spike-runs/<run-folder>
```

Paste its output, plus what the tool UI showed (models, cost), into
[`docs/spike/M0-results.md`](../docs/spike/M0-results.md), or just paste it into the project chat.

Note: the "self-reported model" is what each agent says it runs on. It is a hint, not proof, which is
why the results file also asks for what the tool's UI showed.
