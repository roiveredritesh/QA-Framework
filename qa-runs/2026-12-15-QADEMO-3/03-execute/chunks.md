# Chunks

Written by `qa chunk`. One `qa-worker-chunk-runner` per chunk; run each with `npm run qa -- run-chunk <id>`.

| Chunk | Project | Tests | Files | Cases |
|---|---|---|---|---|
| chunk-01 | api | 6 | tests/specs/api/qademo-3/account-page-and-current-user.batch-04.spec.ts, tests/specs/api/qademo-3/login-api.batch-02.spec.ts | TC-041, TC-042, TC-020, TC-021, TC-022, TC-023 |
| chunk-02 | chromium | 6 | tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts, tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts | TC-040, TC-043, TC-001, TC-002, TC-003, TC-004 |

Total: 12 test runs in 2 chunks.
