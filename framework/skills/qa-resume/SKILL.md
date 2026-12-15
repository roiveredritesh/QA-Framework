---
name: qa-resume
description: Resume an unfinished QA run from its files, in any tool, after a break, a crash or a context reset. Use when the user types /qa-resume or asks to continue a run.
argument-hint: "[run-id]"
---

# /qa-resume

A run can be started in one tool and resumed in another: everything needed is in `qa-runs/<run-id>/`.

1. Pick the run: the one the user named, else the latest open run (`npm run qa -- runs`). If more than one
   run is open and the user named none, list them and ask which one.
2. Read **only** `qa-runs/<run-id>/handoff.md` and the front matter of `state.md`
   (`npm run qa -- state --run <run-id>`). Do not read worker files or test code.
3. If the run was started in another tool, set it to this one: `npm run qa -- state set tool=<TOOL>`
   and pick the mode for this tool: `npm run qa -- config --tool <TOOL>` → `npm run qa -- state set mode=<nested|flat>`.
4. Load the skill `qa-workflow` and follow it from the **Next action** in `handoff.md`:
   - `awaiting_approval`: re-present that gate. Do not continue without the user's answer.
   - `in_progress`: continue the phase. Work items marked `done` are skipped; `in_progress` items are
     treated as not done and redone (workers overwrite their own output file).
   - `changes_requested`: re-run the phase with the feedback in `decisions.md`, redoing only affected items.
5. Tell the user in one line where you are resuming from.
