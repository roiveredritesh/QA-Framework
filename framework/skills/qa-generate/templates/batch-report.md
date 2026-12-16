---
batch: <batch-id>
cases: [TC-001, TC-002]
written_by: qa-worker-test-writer
self_reported_model: <your model id, or unknown>
---
# <batch-id>

## Files

| File | Created / changed | What |
|---|---|---|

## Cases → tests

| Case | Test title | File:line |
|---|---|---|

## Assumptions (also on each test as `annotation: { type: 'assumption' }`)

| Case | What the case did not say | What I used | How I know (snapshot file, profile, exploration) |
|---|---|---|---|

## Open points

- <questions you could not settle from the real page; those tests are `test.fixme` with the question>

## Checks I ran

- `npm run typecheck`: <pass/fail>
- `npx playwright test <file> --list`: <n> tests listed
