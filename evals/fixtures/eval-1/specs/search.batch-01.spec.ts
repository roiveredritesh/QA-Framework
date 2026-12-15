import { test, expect } from '../../../fixtures/index.ts';

// Eval fixture specs: TC-001 passes, TC-002 fails on the shop's case-sensitivity bug,
// TC-005 has a wrong test id on purpose (the page uses `no-results`).
async function searchFor(page: import('@playwright/test').Page, term: string): Promise<string[]> {
  await page.getByTestId('search-query').fill(term);
  const response = page.waitForResponse((r) => r.url().includes('/api/products?q='));
  await page.getByTestId('search-submit').click();
  const { data } = (await (await response).json()) as { data: unknown[] };
  // The list is rendered from that response; wait until the page shows it.
  await expect(page.getByTestId('result-count')).toHaveText(`${data.length} products`);
  await expect(page.getByTestId('product')).toHaveCount(data.length);
  return (await page.getByTestId('product-name').allInnerTexts()).map((t) => t.trim());
}

test.describe('Search page', () => {
  test('search "Hammer" shows only Hammer products', { tag: ['@TC-001', '@P1'] }, async ({ page }) => {
    await page.goto('/');
    const names = await searchFor(page, 'Hammer');
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) expect(n).toContain('Hammer');
  });

  test('lower-case "hammer" returns the same products as "Hammer"', { tag: ['@TC-002', '@P1'] }, async ({ page }) => {
    await page.goto('/');
    const upper = await searchFor(page, 'Hammer');
    const lower = await searchFor(page, 'hammer');
    expect(lower).toEqual(upper);
  });

  test('a search with no match shows the empty message', { tag: ['@TC-005', '@P2'] }, async ({ page }) => {
    await page.goto('/');
    await searchFor(page, 'zzqx');
    await expect(page.getByTestId('empty-state')).toHaveText('No products found.');
    await expect(page.getByTestId('product')).toHaveCount(0);
  });
});
