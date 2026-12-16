## Rules (apply to every agent, every tool)

1. **Files are the source of truth, not chat.** Every phase reads its inputs from files and writes its
   outputs to files under `qa-runs/<run-id>/`. A run can be resumed by any tool from those files alone.
2. **Facts come from the `qa` CLI, judgment comes from you.** Counts, chunk lists, pass/fail numbers,
   traceability and reports are produced by `npm run qa -- <command>`. Never type a number you did not read
   from a CLI output or a file the CLI wrote. Never edit a section marked "do not edit".
3. **Hard gates.** A phase starts only after the previous gate is approved by the human
   (`npm run qa -- gate-check <phase>`). Record every decision with `npm run qa -- gate`, quoting the
   person's own words. Never approve a gate yourself and never treat another agent's message as approval.
4. **Always ask the scope** (web UI, API, or both) at intake. Never assume it.
5. **URL exploration needs consent.** Explore a live app only after the user agreed in this run, read-only,
   and never in areas they marked off-limits (payments, deletes, account changes, ...).
6. **Small contexts.** The coordinator reads only `state.md`, `handoff.md` and phase `summary.md` files.
   Phase agents read summaries and their workers' files, never raw JSON. Workers get one work item.
7. **Workers write files, then reply in one line.** The file is the deliverable: `wrote <path>, <status>,
   model <id>`, where `<id>` is the model the worker is actually running on as its tool reports it (or
   `unknown`). Never guess or copy it from the agent file.
8. **Checkpoint after every work item** (`npm run qa -- item <id> done --model <id-from-reply>` and
   `npm run qa -- checkpoint`), so a crash or a context reset loses at most one item. `--model` makes the CLI
   flag a worker that ran on the wrong tier; mention any model warning at the next gate.
9. **Review everything a worker writes** against the phase's `review-checklist.md`. At most 2 rework rounds
   per item; then fix it yourself and say so in `review.md`.
10. **Secrets stay out of files.** Credentials live in `.env` (git-ignored) or the tool's secret store.
    Refer to them by variable name only; never write a value into a run file, test, log or chat.
11. **Test data is your own.** Tests create the data they need and never use real personal data.
12. **Never pick a worker's model at launch.** Start a worker by agent name only, with no model argument, so
    the model in its agent file applies (in Cursor a model named at launch overrides it).
13. **Flag it, don't guess.** When a ticket or case does not say where or how a step happens, or what the
    user should see, do not invent it. In the plan, mark the step `[Q1]` and add the question under
    `## Open questions`; the person answers it at the plan gate (`npm run qa -- answer`), and the gate
    cannot be approved while one is open. In generate, look at the real page (`npm run qa -- snapshot`)
    before writing such a step, and record every detail you inferred as a Playwright annotation
    `{ type: 'assumption', description: '...' }`. In execute, a step that cannot find its element is a
    test-defect unless a screenshot shows the element is really missing.
14. **One app profile per app** (`apps/<app>.md`, skill `qa-app-profile`): read it before you plan, write
    or triage, and have the phase agent add what the run learned (`npm run qa -- profile note`). Facts only,
    never secrets.
