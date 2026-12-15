import { test, expect } from '../../../fixtures/index.ts';
import { expectShape } from '../../../api/schemas.ts';
import { productPageShape, type ProductPage } from '../../../api/products.ts';

test(
  'GET /products?page=2 items and pagination fields match the list schema',
  { tag: ['@TC-006', '@P2'] },
  async ({ products, apiClient }) => {
    const body = await apiClient.json<ProductPage>(await products.list(2), 200);

    expectShape(body, productPageShape, 'GET /products?page=2');
    expect(body.current_page, 'current_page').toBe(2);
    expect(body.data.length, 'page 2 should hold items (precondition: last_page >= 2)').toBeGreaterThan(0);

    for (const key of ['current_page', 'from', 'last_page', 'per_page', 'to', 'total'] as const) {
      expect(typeof body[key], `pagination field ${key}`).toBe('number');
    }

    body.data.forEach((item, i) => {
      expect(item, `data[${i}] fields and types`).toMatchObject({
        id: expect.any(String),
        name: expect.any(String),
        description: expect.any(String),
        price: expect.any(Number),
        category: expect.any(Object),
        brand: expect.any(Object),
      });
    });
  },
);
