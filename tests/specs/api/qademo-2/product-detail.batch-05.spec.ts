import { test, expect } from '../../../fixtures/index.ts';
import { errorShape, type ProductsApi } from '../../../api/products.ts';
import { type ApiClient } from '../../../api/client.ts';
import { expectShape, type Shape } from '../../../api/schemas.ts';

/** Product detail fields as documented in the ticket: all of them present, with these types. */
const productDetailShape: Shape = {
  id: 'string',
  name: 'string',
  description: 'string',
  price: 'number',
  is_location_offer: 'boolean?',
  is_rental: 'boolean?',
  category: 'object',
  brand: 'object',
};

const UNKNOWN_ID = '999999999';

/** Fetches the id of the first product in the list (public demo data). */
async function firstProductId(products: ProductsApi, apiClient: ApiClient): Promise<string> {
  const page = await apiClient.json<{ data: { id: string }[] }>(await products.list(), 200);
  expect(page.data.length, 'product list must not be empty').toBeGreaterThan(0);
  return page.data[0].id;
}

test('GET /products/{id} returns 200 with the requested product', { tag: ['@TC-040', '@P1'] }, async ({ products, apiClient }) => {
  const id = await firstProductId(products, apiClient);
  const body = await apiClient.json<{ id: string }>(await products.byId(id), 200);
  expect(body.id).toBe(id);
});

test('GET /products/{id} returns 404 for an unknown id', { tag: ['@TC-041', '@P1'] }, async ({ products, apiClient }) => {
  const body = await apiClient.json<Record<string, unknown>>(await products.byId(UNKNOWN_ID), 404);
  expectShape(body, errorShape, '404 body');
  expect(body).not.toHaveProperty('price');
  expect(body).not.toHaveProperty('name');
});

test('GET /products/{id} returns 404, not 200 or 5xx, for boundary and malformed ids', { tag: ['@TC-042', '@P2'] }, async ({ products }) => {
  for (const id of ['0', '-1', 'abc']) {
    const res = await products.byId(id);
    expect(res.status(), `GET /products/${id}`).toBe(404);
    const text = await res.text();
    expect(text, `GET /products/${id} body`).not.toMatch(/"price"\s*:/);
  }
});

test('GET /products/{id} 200 body has the documented fields with the right types', { tag: ['@TC-043', '@P1'] }, async ({ products, apiClient }) => {
  const id = await firstProductId(products, apiClient);
  const body = await apiClient.json<unknown>(await products.byId(id), 200);
  expectShape(body, productDetailShape, 'product detail');
});

test('GET /products/{id} 404 body is a JSON error object with a message string', { tag: ['@TC-044', '@P2'] }, async ({ products, apiClient }) => {
  const body = await apiClient.json<Record<string, unknown>>(await products.byId(UNKNOWN_ID), 404);
  expectShape(body, errorShape, 'error body');
  expect(body).not.toHaveProperty('id');
  expect(body).not.toHaveProperty('name');
  expect(body).not.toHaveProperty('price');
});
