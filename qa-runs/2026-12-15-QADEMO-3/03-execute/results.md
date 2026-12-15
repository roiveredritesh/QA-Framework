# Execution results

Written by `qa merge` from the merged Playwright JSON (`03-execute/merged/results.json`). Do not edit.

**Counts verified against every chunk.**

| Total | Passed | Failed | Flaky | Skipped | Pass rate | Duration |
|---|---|---|---|---|---|---|
| 12 | 10 | 2 | 0 | 0 | 83.3% | 34.3s |

## By chunk

| Chunk | Project | Tests | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|---|---|
| chunk-01 | api | 6 | 6 | 0 | 0 | 0 |
| chunk-02 | chromium | 6 | 4 | 2 | 0 | 0 |

## Failures and flaky tests

| Case | Project | Outcome | Category | Error |
|---|---|---|---|---|
| TC-040 | chromium | failed | test-defect | Error: expect(locator).toBeVisible() failed Locator: getByTestId('account-name') Expected: visible Timeout: 7000ms Error: element(s) not found Call log: |
| TC-003 | chromium | failed | test-defect | Error: expect(locator).toBeVisible() failed Locator: getByTestId('login-error') Expected: visible Timeout: 7000ms Error: element(s) not found Call log: |
