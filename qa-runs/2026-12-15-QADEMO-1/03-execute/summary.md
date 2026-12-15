# Execute summary: QADEMO-1 (web)

| Total | Passed | Failed | Flaky | Skipped | Pass rate |
|---|---|---|---|---|---|
| 16 | 15 | 1 | 0 | 0 | 93.8% |

(Copied from `results.md`. Second run, after the test fixes in `healing.md`.)

## Failures by triage category

- product-bug: 1. TC-065, a fresh empty cart shows no empty-cart state (AC5). Evidence: `raw/chunk-01/test-results/*moving-a-line*/test-failed-1.png`.
- test-defect: 0. environment: 0. flaky: 0.

## History

- First run: 12 passed, 4 failed (1 product bug, 3 test defects). The test defects were fixed and both chunks rerun; a timing problem in TC-003 surfaced on the rerun and was fixed too. See `healing.md`.
