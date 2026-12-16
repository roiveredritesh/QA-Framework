# Test code conventions

These are checked in review and partly by ESLint (`eslint-plugin-playwright`).

## Layout

```
tests/
  fixtures/index.ts         # `test` and `expect` to import in every spec (adds page objects + API client)
  pages/<Name>Page.ts       # Page Object Model, one class per page or component
  api/<resource>.ts         # typed API helpers; api/client.ts is the shared client
  api/schemas.ts            # response shape checks
  specs/ui/<run-slug>/<area>.<batch-id>.spec.ts
  specs/api/<run-slug>/<area>.<batch-id>.spec.ts
```

`<run-slug>` is the ticket key in lower case (e.g. `qademo-1`), so suites from different tickets stay apart.

## Every test

- Import from the fixtures: `import { test, expect } from '../../../fixtures/index.ts';` (keep the `.ts` extension; the repo uses NodeNext resolution)
- **Tag it with its case id and priority**: `test('search shows only matching products', { tag: ['@TC-001', '@P1'] }, async ({ ... }) => { ... })`.
  Exactly one test per case id. Put the case id in no other test.
- One behavior per test; the title says what is verified.
- Independent: no order dependence, creates its own data, cleans up if it changes shared state.
- No secrets in code: read credentials from `process.env.TEST_USER_EMAIL` etc.; skip with a clear reason
  if they are not set (`test.skip(!process.env.X, 'X not set')`).

## UI tests

- Locators: `getByRole`, `getByLabel`, `getByPlaceholder`, `getByText` for user-facing things; `getByTestId`
  for app test ids (this repo sets `testIdAttribute` per app in `playwright.config.ts` when needed).
  No CSS chains or XPath unless nothing else works (then add a comment why).
- Locators live in page objects; specs call page-object methods and assert.
- **Web-first assertions only**: `await expect(locator).toHaveText(...)`, `toBeVisible()`, `toHaveCount()`.
  Never `waitForTimeout`, never `expect(await locator.textContent())` for something that can change.
- Navigation via `page.goto('/path')` (relative to `baseURL`).
- Frames (framesets, iframes): the page object holds `page.frameLocator('frame[name="main"]')` and builds its
  locators from it. Legacy apps (no test ids, table layouts, postbacks): follow "Locators on legacy apps" and
  "Waits" in skill `qa-app-profile`, and read the app profile (`apps/<app>.md`) first.

## Unclear steps: flag it, don't guess

If a step does not say exactly what to click, fill or check (the case says "press Lookup" but there is no
Lookup button, or the step is marked `[Qn]`):

1. Read the answer to `[Qn]` in `01-plan/test-plan.md` "## Open questions", then the app profile, then
   `01-plan/exploration/`.
2. Still unclear: look at the real page, read-only, with `npm run qa -- snapshot <batch-id>-<n> goto:/path ...`
   (it writes `02-generate/snapshots/`). Use the locator it suggests.
3. Put every detail you inferred on the test as an annotation, so reviewers, the gate and the report see it:

```ts
test('order 1001 shows Shipped', {
  tag: ['@TC-001', '@P1'],
  annotation: { type: 'assumption', description: 'The case says "press Lookup"; the real button is "Go" (snapshot batch-01-1)' },
}, async ({ backOffice }) => { ... });
```

4. If the page does not show it either (no such control, several candidates), do not pick one: write the
   test with `test.fixme(true, 'Q: <your question>')`, and list the question in your batch report. The
   generator takes it to the user. Never weaken the Expected result to make a guess pass.

## API tests

- Use the `api` fixture (an `APIRequestContext` with `baseURL = API_URL`), through typed helpers in
  `tests/api/`.
- Assert **status code, body and the headers that matter** (e.g. `content-type`).
- Validate the response shape with the helpers in `tests/api/schemas.ts` (`expectShape(body, {...})`).
- Negative cases assert the error status **and** the error body shape.

## Page object example

```ts
import { type Page, type Locator, expect } from '@playwright/test';

export class SearchPage {
  readonly page: Page;
  readonly query: Locator;
  readonly results: Locator;
  constructor(page: Page) {
    this.page = page;
    this.query = page.getByTestId('search-query');
    this.results = page.getByTestId('product-name');
  }
  async search(term: string) {
    await this.query.fill(term);
    await this.query.press('Enter');
    await expect(this.page.getByTestId('search-caption')).toBeVisible();
  }
}
```

(TypeScript here runs with `erasableSyntaxOnly`: declare fields and assign them in the constructor; do not
use `constructor(private page: Page)` parameter properties or `enum`.)
