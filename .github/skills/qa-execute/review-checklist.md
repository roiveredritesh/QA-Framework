# Execute review checklist (phase agent)

- [ ] `npm run qa -- verify-chunk all` passes (facts untouched, counts match the JSON, every failure triaged).
- [ ] Every failed or flaky test has exactly one category:
  - **product-bug**: the app does not meet the case's Expected result (wrong data, wrong status code,
    missing element that should be there, wrong total). Evidence: the assertion message and a screenshot or
    response body.
  - **test-defect**: the test is wrong (bad selector, wrong expectation vs. the approved case, missing wait
    for a web-first condition). Evidence: what in the test is wrong.
  - **environment**: the app or network was unavailable, rate limits, 5xx from infrastructure, missing
    credentials. Evidence: the error.
  - **flaky**: passed on retry, or fails intermittently with no code or app change. Evidence: the retry result.
- [ ] Doubt between product-bug and test-defect: re-read the approved case. If the app contradicts the
      case, it is a product bug.
- [ ] **Locator failures** (a click, fill or other action timed out waiting for its element, or a locator
      matched several elements; the chunk file marks them with a `qa hint`) are **test-defect**: wrong
      locator, missing frame, or missing wait. Product-bug only when the screenshot or trace shows the
      element the case needs is really not there. A failed `expect(...)` is judged against the case as usual.
- [ ] A failing test with an `assumption` annotation: check the assumption first. If it was wrong (the
      control or message is different from what the writer assumed), it is a test-defect, and the summary
      says which assumption.
- [ ] Reasoning names the suspected root cause in one sentence.
- [ ] No test was changed to make it pass outside the healing rules.
