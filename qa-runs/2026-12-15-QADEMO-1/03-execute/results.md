# Execution results

Written by `qa merge` from the merged Playwright JSON (`03-execute/merged/results.json`). Do not edit.

**Counts verified against every chunk.**

| Total | Passed | Failed | Flaky | Skipped | Pass rate | Duration |
|---|---|---|---|---|---|---|
| 16 | 15 | 1 | 0 | 0 | 93.8% | 106.6s |

## By chunk

| Chunk | Project | Tests | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|---|
| chunk-01 | chromium | 10 | 9 | 1 | 0 | 0 |
| chunk-02 | chromium | 6 | 6 | 0 | 0 | 0 |

## Failures and flaky tests

| Case | Project | Outcome | Category | Error |
|---|---|---|---|---|
| TC-065 | chromium | failed | product-bug | Error: expect(locator).toBeVisible() failed Locator: getByText(/cart is empty/i) Expected: visible Timeout: 7000ms Error: element(s) not found Call log: |
