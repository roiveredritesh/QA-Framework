import { test, expect } from '../../../fixtures/index.ts';
import { productPageShape, errorShape } from '../../../api/products.ts';
import { expectShape } from '../../../api/schemas.ts';

test.describe('Product search: empty q value', () => {
  test(
    'Search response for an empty q value follows the documented error or result shape',
    { tag: ['@TC-025', '@P3'] },
    async ({ products }) => {
      const res = await products.search('');
      const status = res.status();

      // Never a server error; a documented 4xx error or a 200 result is accepted.
      expect([200, 400, 422], `GET /products/search?q= returned ${status}`).toContain(status);
      expect(res.headers()['content-type'] ?? '').toContain('application/json');

      // Body must be JSON (not an HTML error page) and match the shape for its status.
      const body: unknown = await res.json();
      if (status === 200) {
        expectShape(body, productPageShape, 'empty-q search result');
      } else {
        expectShape(body, errorShape, 'empty-q search error');
      }
    },
  );
});
