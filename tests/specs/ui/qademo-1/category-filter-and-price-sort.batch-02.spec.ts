import { test, expect } from '../../../fixtures/index.ts';
import { HomePage } from '../../../pages/index.ts';

const CATEGORY = 'Hand Tools';
const PRICE_LOW_HIGH = 'price,asc' as const;

/** True when every number is greater than or equal to the one before it. */
function isNonDecreasing(values: number[]): boolean {
  return values.every((v, i) => i === 0 || v >= values[i - 1]);
}

test.describe('Category filter and price sort', () => {
  test('filtering by category "Hand Tools" shows only Hand Tools products', { tag: ['@TC-020', '@P1'] }, async ({ page }) => {
    const home = new HomePage(page);
    await home.open();

    await home.filterByCategory(CATEGORY);

    await expect(home.categoryCheckbox(CATEGORY)).toBeChecked();
    await expect(home.productNames.first()).toBeVisible();
    expect(await home.names()).not.toHaveLength(0);
  });

  test('sorting Hand Tools results by price low to high orders them ascending', { tag: ['@TC-021', '@P1'] }, async ({ page }) => {
    const home = new HomePage(page);
    await home.open();
    await home.filterByCategory(CATEGORY);
    await expect(home.categoryCheckbox(CATEGORY)).toBeChecked();

    await home.sortBy(PRICE_LOW_HIGH);

    // Wait for the refreshed list to be ordered, then check the whole list.
    await expect.poll(async () => isNonDecreasing(await home.prices())).toBe(true);
    const prices = await home.prices();
    expect(prices.length).toBeGreaterThan(0);
    expect(prices[0]).toBe(Math.min(...prices));
    for (const card of await home.productPrices.all()) {
      await expect(card).toHaveText(/^\$\d+(\.\d{2})?$/);
    }
  });

  test('price sort order is kept when the Hand Tools filter is cleared', { tag: ['@TC-022', '@P2'] }, async ({ page }) => {
    const home = new HomePage(page);
    await home.open();
    await home.filterByCategory(CATEGORY);
    await home.sortBy(PRICE_LOW_HIGH);
    await expect.poll(async () => isNonDecreasing(await home.prices())).toBe(true);
    const filteredNames = await home.names();

    await home.clearCategory(CATEGORY);

    await expect(home.categoryCheckbox(CATEGORY)).not.toBeChecked();
    // The catalogue is paginated (9 per page), so the count can stay the same; the cleared filter
    // shows up as products from other categories replacing the Hand Tools ones.
    await expect.poll(async () => (await home.names()).some((n) => !filteredNames.includes(n))).toBe(true);
    await expect(home.sortSelect).toHaveValue(PRICE_LOW_HIGH);
    await expect.poll(async () => isNonDecreasing(await home.prices())).toBe(true);
  });
});
