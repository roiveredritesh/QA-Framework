import { test as base, expect, request as pwRequest, type APIRequestContext } from '@playwright/test';
import { ApiClient } from '../api/client.ts';

/**
 * Import `test` and `expect` from here in every spec.
 * - `api`: an APIRequestContext whose baseURL is API_URL (works in UI and API projects).
 * - `apiClient`: typed helpers on top of `api`.
 * Page objects are created in the spec: `const search = new SearchPage(page)`.
 */
type Fixtures = { api: APIRequestContext; apiClient: ApiClient };

export const test = base.extend<Fixtures>({
  // eslint-disable-next-line no-empty-pattern
  api: async ({}, use) => {
    const ctx = await pwRequest.newContext({
      baseURL: process.env.API_URL || 'https://api.practicesoftwaretesting.com',
      extraHTTPHeaders: { Accept: 'application/json' },
    });
    await use(ctx);
    await ctx.dispose();
  },
  apiClient: async ({ api }, use) => {
    await use(new ApiClient(api));
  },
});

export { expect };
