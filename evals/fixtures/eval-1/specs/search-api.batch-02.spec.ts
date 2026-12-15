import { test, expect } from '../../../fixtures/index.ts';

test.describe('Search API', () => {
  test('GET /api/products?q=Hammer returns only matching products', { tag: ['@TC-003', '@P1'] }, async ({ api }) => {
    const res = await api.get('/api/products', { params: { q: 'Hammer' } });
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { data: { name: string }[] };
    expect(body.data.length).toBeGreaterThan(0);
    for (const p of body.data) expect(p.name).toContain('Hammer');
  });

  test('GET /api/products/{id} returns 404 with a message for an unknown id', { tag: ['@TC-004', '@P2'] }, async ({ api }) => {
    const res = await api.get('/api/products/does-not-exist');
    expect(res.status()).toBe(404);
    const body = (await res.json()) as { message: unknown };
    expect(typeof body.message).toBe('string');
    expect(String(body.message)).not.toBe('');
  });
});
