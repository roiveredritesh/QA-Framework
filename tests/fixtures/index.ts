import { test as base, expect, request as pwRequest, type APIRequestContext } from '@playwright/test';
import { ApiClient } from '../api/client.ts';
import { ProductsApi } from '../api/products.ts';
import { UsersApi } from '../api/users.ts';
import { proxyFromEnv } from '../support/proxy.ts';

/**
 * Import `test` and `expect` from here in every spec.
 * - `api`: an APIRequestContext whose baseURL is API_URL (works in UI and API projects).
 * - `apiClient`: typed helpers on top of `api`; `products`, `users`: resource helpers.
 * Page objects are created in the spec: `const search = new SearchPage(page)`.
 */
type Fixtures = { api: APIRequestContext; apiClient: ApiClient; products: ProductsApi; users: UsersApi };

export const test = base.extend<Fixtures>({
  api: async ({}, use) => {
    const ctx = await pwRequest.newContext({
      baseURL: process.env.API_URL || 'https://api.practicesoftwaretesting.com',
      extraHTTPHeaders: { Accept: 'application/json' },
      proxy: proxyFromEnv(),
    });
    await use(ctx);
    await ctx.dispose();
  },
  apiClient: async ({ api }, use) => {
    await use(new ApiClient(api));
  },
  products: async ({ apiClient }, use) => {
    await use(new ProductsApi(apiClient));
  },
  users: async ({ apiClient }, use) => {
    await use(new UsersApi(apiClient));
  },
});

export { expect };
