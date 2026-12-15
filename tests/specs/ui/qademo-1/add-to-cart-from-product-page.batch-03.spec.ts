import { test, expect } from '../../../fixtures/index.ts';
import { HomePage, NavBar, ProductPage } from '../../../pages/index.ts';

/** Opens the first product from the catalogue and waits until its detail page is ready. */
async function openFirstProduct(page: import('@playwright/test').Page): Promise<ProductPage> {
  const home = new HomePage(page);
  await home.open();
  await home.openProduct(0);
  const product = new ProductPage(page);
  await product.waitLoaded();
  return product;
}

test.describe('Add to cart from product page', () => {
  test('adding a product with quantity 2 shows a success message and cart badge 2', { tag: ['@TC-040', '@P1'] }, async ({ page }) => {
    const product = await openFirstProduct(page);
    const nav = new NavBar(page);

    await product.setQuantity(2);
    await product.add();

    await expect(product.toast).toBeVisible();
    await expect(nav.cartQuantity).toHaveText('2');
    await expect(product.quantity).toHaveValue('2');
  });

  test('quantity defaults to 1 and adding without changing it shows cart badge 1', { tag: ['@TC-041', '@P2'] }, async ({ page }) => {
    const product = await openFirstProduct(page);
    const nav = new NavBar(page);

    await expect(product.quantity).toHaveValue('1');
    await product.add();

    await expect(nav.cartQuantity).toHaveText('1');
  });

  test('quantity 0 or -1 cannot be added and the cart badge never shows 0 or a negative number', { tag: ['@TC-042', '@P1'] }, async ({ page }) => {
    const product = await openFirstProduct(page);
    const nav = new NavBar(page);

    // Attempt 1: quantity 0.
    await product.setQuantity(0);
    await product.add();
    await expect(nav.cartQuantity).not.toHaveText(/^(0|-\d+)$/);

    // Attempt 2: quantity -1.
    await product.setQuantity(-1);
    await product.add();
    await expect(nav.cartQuantity).not.toHaveText(/^(0|-\d+)$/);
  });

  test('adding the same product again accumulates the cart badge quantity to 5', { tag: ['@TC-043', '@P2'] }, async ({ page }) => {
    const product = await openFirstProduct(page);
    const nav = new NavBar(page);

    await product.setQuantity(2);
    await product.add();
    await expect(nav.cartQuantity).toHaveText('2');

    await product.setQuantity(3);
    await product.add();
    await expect(nav.cartQuantity).toHaveText('5');
  });
});
