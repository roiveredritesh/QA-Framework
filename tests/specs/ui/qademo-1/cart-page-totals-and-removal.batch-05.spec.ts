import { test, expect } from '../../../fixtures/index.ts';
import { CartPage, HomePage, NavBar, ProductPage } from '../../../pages/index.ts';

test.describe('Cart page totals and removal (batch-05)', () => {
  test(
    'empty cart state is shown on an empty cart, and no stale total remains after removing a line and reloading',
    { tag: ['@TC-065', '@P2'] },
    async ({ page }) => {
      const cart = new CartPage(page);
      const nav = new NavBar(page);
      const home = new HomePage(page);
      const product = new ProductPage(page);

      // Step 1: a fresh guest session has an empty cart; open the cart page directly.
      await cart.open();

      // Step 2: the empty-cart state is shown and there are no product lines.
      await expect(cart.emptyMessage).toBeVisible();
      await expect(cart.lines).toHaveCount(0);

      // Step 3: add product X, open the cart, remove its line, then reload the cart page.
      await home.open();
      await home.openProduct(0);
      await product.waitLoaded();
      const productName = (await product.name.innerText()).trim();
      const unitPrice = await product.price();
      await product.add();
      await expect(nav.cartQuantity).toHaveText('1');

      await nav.openCart();
      await expect(cart.lineTitles.filter({ hasText: productName }).first()).toBeVisible();
      await cart.removeLine(productName);

      await page.reload();

      // After add, remove and reload: the empty-cart state is still shown, with no lines.
      await expect(cart.emptyMessage).toBeVisible();
      await expect(cart.lines).toHaveCount(0);

      // No stale total: the total is either absent or zero, never the removed line's amount.
      if ((await cart.total.count()) > 0) {
        const remaining = await cart.totalAmount();
        expect(remaining).toBe(0);
        expect(remaining).not.toBe(unitPrice);
      } else {
        await expect(cart.total).toHaveCount(0);
      }
    },
  );
});
