# Execution results

Written by `qa merge` from the merged Playwright JSON (`03-execute/merged/results.json`). Do not edit.

**Counts verified against every chunk.**

| Total | Passed | Failed | Flaky | Skipped | Pass rate | Duration |
|---|---|---|---|---|---|---|
| 16 | 12 | 4 | 0 | 0 | 75% | 99.0s |

## By chunk

| Chunk | Project | Tests | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|---|
| chunk-01 | chromium | 10 | 7 | 3 | 0 | 0 |
| chunk-02 | chromium | 6 | 5 | 1 | 0 | 0 |

## Failures and flaky tests

| Case | Project | Outcome | Category | Error |
|---|---|---|---|---|
| TC-061 | chromium | failed | test-defect | Error: expect(received).toBeCloseTo(expected, precision) Expected: 12.01 Received: 28.3 Expected precision:    2 Expected difference: < 0.005 Received difference:   16.29 |
| TC-063 | chromium | failed | test-defect | Error: expect(received).toBeCloseTo(expected, precision) Expected: 56.6 Received: 40.31 Expected precision:    2 Expected difference: < 0.005 Received difference:   16.29 |
| TC-065 | chromium | failed | product-bug | Error: expect(locator).toBeVisible() failed Locator: getByText(/cart is empty/i) Expected: visible Timeout: 7000ms Error: element(s) not found Call log: |
| TC-022 | chromium | failed | test-defect | Error: expect(received).toBeGreaterThan(expected) Expected: > 9 Received:   9 Call Log: - Timeout 7000ms exceeded while waiting on the predicate |
