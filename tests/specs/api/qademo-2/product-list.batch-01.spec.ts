import { test, expect } from '../../../fixtures/index.ts';
import { errorShape, productPageShape, type ProductPage } from '../../../api/products.ts';
import { expectShape, type Shape } from '../../../api/schemas.ts';

/** AC4: every list item carries the documented fields with exact types (no optional fields). */
const strictProductShape: Shape = {
  id: 'string',
  name: 'string',
  description: 'string',
  price: 'number',
  category: 'object',
  brand: 'object',
};

/** AC4: every pagination field is present and numeric. */
const strictPageShape: Shape = {
  current_page: 'number',
  data: [strictProductShape],
  from: 'number',
  last_page: 'number',
  per_page: 'number',
  to: 'number',
  total: 'number',
};

test.describe('GET /products list', () => {
  test('GET /products returns a paginated list with the documented fields', { tag: ['@TC-001', '@P1'] }, async ({ products, apiClient }) => {
    const body = await apiClient.json<ProductPage>(await products.list(), 200);

    expectShape(body, productPageShape, 'GET /products');
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.current_page).toBe(1);
    for (const item of body.data) {
      expect(item.id).toEqual(expect.any(String));
      expect(item.name).toEqual(expect.any(String));
      expect(item.price).toEqual(expect.any(Number));
    }
  });

  test('GET /products with page=2 returns the second page with the same pagination fields', { tag: ['@TC-002', '@P2'] }, async ({ products, apiClient }) => {
    const first = await apiClient.json<ProductPage>(await products.list(), 200);
    const second = await apiClient.json<ProductPage>(await products.list(2), 200);

    expectShape(second, productPageShape, 'GET /products?page=2');
    expect(second.current_page).toBe(2);
    expect(second.data.length).toBeGreaterThan(0);

    const firstIds = new Set(first.data.map((p) => p.id));
    const repeated = second.data.filter((p) => firstIds.has(p.id)).map((p) => p.id);
    expect(repeated, 'page 2 must not repeat ids from page 1').toEqual([]);

    expect(second.total).toBe(first.total);
  });

  test('GET /products with a page beyond the last page returns an empty page, not an error', { tag: ['@TC-003', '@P1'] }, async ({ products, apiClient }) => {
    const first = await apiClient.json<ProductPage>(await products.list(), 200);
    const beyond = await apiClient.json<ProductPage>(await products.list(first.last_page + 1), 200);

    expectShape(beyond, productPageShape, `GET /products?page=${first.last_page + 1}`);
    expect(beyond.data).toEqual([]);
    expect(beyond.total).toBe(first.total);
  });

  test('GET /products with a non-numeric or negative page is rejected or handled without a server error', { tag: ['@TC-004', '@P2'] }, async ({ products }) => {
    for (const page of ['-1', 'abc']) {
      const res = await products.list(page);
      const status = res.status();
      const label = `GET /products?page=${page}`;

      expect(status, label).not.toBeGreaterThanOrEqual(500);
      expect([200, 400, 422], label).toContain(status);
      expect(res.headers()['content-type'] ?? '', label).toContain('application/json');

      const body: unknown = await res.json();
      expect(JSON.stringify(body), `${label} must not expose a stack trace`).not.toMatch(/stack trace/i);
      if (status === 200) {
        expectShape(body, productPageShape, label);
      } else {
        expectShape(body, errorShape, label);
      }
    }
  });

  test('GET /products 200 response has the documented list fields and types', { tag: ['@TC-005', '@P1'] }, async ({ products, apiClient }) => {
    const body = await apiClient.json<unknown>(await products.list(), 200);

    expectShape(body, strictPageShape, 'GET /products');
    expect((body as ProductPage).data.length, 'data must not be empty, otherwise the item checks prove nothing').toBeGreaterThan(0);
  });
});
