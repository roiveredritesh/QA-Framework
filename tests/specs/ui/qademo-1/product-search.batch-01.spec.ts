import { test, expect } from '../../../fixtures/index.ts';
import { HomePage } from '../../../pages/index.ts';

test.describe('Product search', () => {
  test('search for "pliers" shows only products whose name contains "pliers"', { tag: ['@TC-001', '@P1'] }, async ({ page }) => {
    const home = new HomePage(page);
    await home.open();
    await home.search('pliers');

    await expect(home.productNames.first()).toBeVisible();
    await expect(home.productNames).not.toHaveCount(0);
    await expect(home.productNames.filter({ hasNotText: /pliers/i })).toHaveCount(0);
  });

  test('search for a term with no matching product shows no results', { tag: ['@TC-002', '@P2'] }, async ({ page }) => {
    const home = new HomePage(page);
    await home.open();
    await home.search('zzqxnomatch');

    await expect(home.noResults).toBeVisible();
    await expect(home.productNames).toHaveCount(0);
  });

  test('search term is case-insensitive: "PLIERS" returns the same products as "pliers"', { tag: ['@TC-003', '@P2'] }, async ({ page }) => {
    const home = new HomePage(page);
    await home.open();

    await home.search('pliers');
    await expect(home.searchCaption).toContainText('pliers');
    // Read only after the list has settled on the search results.
    await expect(home.productNames.filter({ hasNotText: /pliers/i })).toHaveCount(0);
    await expect(home.productNames.first()).toBeVisible();
    const lowerNames = (await home.names()).sort();

    await home.searchReset.click();
    await home.search('PLIERS');
    await expect(home.searchCaption).toContainText('PLIERS');
    // Read only after the list has settled on the search results.
    await expect(home.productNames.filter({ hasNotText: /pliers/i })).toHaveCount(0);
    await expect(home.productNames.first()).toBeVisible();
    const upperNames = (await home.names()).sort();

    expect(upperNames).toEqual(lowerNames);
    await expect(home.productNames.filter({ hasNotText: /pliers/i })).toHaveCount(0);
  });
});
