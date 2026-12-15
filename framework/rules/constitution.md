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
7. **Workers write files, then reply in one line.** The file is the deliverable: `wrote <path>, <status>`.
8. **Checkpoint after every work item** (`npm run qa -- item ...` and `npm run qa -- checkpoint`), so a crash
   or a context reset loses at most one item.
9. **Review everything a worker writes** against the phase's `review-checklist.md`. At most 2 rework rounds
   per item; then fix it yourself and say so in `review.md`.
10. **Secrets stay out of files.** Credentials live in `.env` (git-ignored) or the tool's secret store.
    Refer to them by variable name only; never write a value into a run file, test, log or chat.
11. **Test data is your own.** Tests create the data they need and never use real personal data.
