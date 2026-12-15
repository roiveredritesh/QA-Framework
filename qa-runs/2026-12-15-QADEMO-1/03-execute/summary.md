# Execute summary: QADEMO-1 (web)

| Total | Passed | Failed | Flaky | Skipped | Pass rate |
|---|---|---|---|---|---|
| 16 | 12 | 4 | 0 | 0 | 75% |

(Copied from `results.md`.)

## Failures by triage category

- product-bug: 1. TC-065, empty cart shows no empty state on a fresh visit (evidence: `raw/chunk-01/test-results/*moving-a-line*/test-failed-1.png`).
- test-defect: 3. TC-061 and TC-063 (cart line lookup by substring picks "Combination Pliers" for "Pliers"); TC-022 (assumes more than 9 cards after clearing a filter, but pages hold 9).
- environment: 0. flaky: 0.

## Options

- Accept these results (recommended for the pilot), then fix the 3 test defects in a generate rework and rerun.
- Rerun failures only.
