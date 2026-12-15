import { test, expect } from '../../../fixtures/index.ts';
import { productShape, type ProductPage } from '../../../api/products.ts';
import { expectShape, type Shape } from '../../../api/schemas.ts';

test('product detail id is a string equal to the path id, price is a number, and the boolean flags are booleans', { tag: ['@TC-045', '@P2'] }, async ({ apiClient, products }) => {
  // Id comes from the first product of the list, as in TC-040 step 1.
  const list = await apiClient.json<ProductPage>(await products.list(), 200);
  expect(list.data.length, 'list has at least one product').toBeGreaterThan(0);
  const pathId = String(list.data[0].id);

  const body = await apiClient.json<Record<string, unknown>>(await products.byId(pathId), 200);
  expectShape(body, productShape as Shape, 'product detail');

  expect(typeof body.id, 'id is a string').toBe('string');
  expect(body.id, 'id is non-empty and equals the path id').not.toBe('');
  expect(body.id).toBe(pathId);

  expect(typeof body.price, 'price is a JSON number, not a string').toBe('number');
  expect(body.price as number, 'price is zero or greater').toBeGreaterThanOrEqual(0);

  expect(typeof body.is_rental, 'is_rental is a JSON boolean').toBe('boolean');
  expect(typeof body.is_location_offer, 'is_location_offer is a JSON boolean').toBe('boolean');
});
