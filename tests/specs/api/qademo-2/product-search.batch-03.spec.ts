import { test, expect } from '../../../fixtures/index.ts';
import { expectShape } from '../../../api/schemas.ts';
import { productPageShape, errorShape } from '../../../api/products.ts';

test('search for hammer returns only products whose name contains hammer', { tag: ['@TC-020', '@P1'] }, async ({ apiClient, products }) => {
  const body = await apiClient.json<{ data: { name: string }[] }>(await products.search('hammer'), 200);
  expect(body.data.length).toBeGreaterThan(0);
  for (const item of body.data) {
    expect(item.name.toLowerCase()).toContain('hammer');
  }
});

test('search for a term that matches nothing returns an empty data array', { tag: ['@TC-021', '@P1'] }, async ({ apiClient, products }) => {
  const body = await apiClient.json<{ data: unknown[] }>(await products.search('zzqxnomatch'), 200);
  expect(body.data).toEqual([]);
});

test('search term matching is case-insensitive', { tag: ['@TC-022', '@P2'] }, async ({ apiClient, products }) => {
  const lower = await apiClient.json<{ data: { id: string }[] }>(await products.search('hammer'), 200);
  const upper = await apiClient.json<{ data: { id: string }[] }>(await products.search('HAMMER'), 200);
  const lowerIds = lower.data.map((p) => p.id).sort();
  const upperIds = upper.data.map((p) => p.id).sort();
  expect(lowerIds.length).toBeGreaterThan(0);
  expect(upperIds).toEqual(lowerIds);
});

// Assumption: the Swagger search response schema is not reachable from this machine. The list shape
// documented in tests/api/products.ts (productPageShape) is used as the expected search response shape.
test('search response body matches the documented search response schema', { tag: ['@TC-023', '@P1'] }, async ({ apiClient, products }) => {
  const res = await products.search('hammer');
  const body = await apiClient.json(res, 200);
  expect(res.headers()['content-type'] ?? '').toContain('application/json');
  expectShape(body, productPageShape, 'search response');
});

test('search with special characters returns schema-valid JSON', { tag: ['@TC-024', '@P2'] }, async ({ products }) => {
  const res = await products.search(`'"<>%`);
  expect(res.status(), `search status ${res.status()}`).toBeLessThan(500);
  expect(res.headers()['content-type'] ?? '').toContain('application/json');
  const body = await res.json();
  if (res.status() === 200) {
    expectShape(body, productPageShape, 'search response');
  } else {
    expectShape(body, errorShape, 'search error response');
  }
});
