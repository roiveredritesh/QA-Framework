import { test, expect } from '../../../fixtures/index.ts';
import { CartPage, HomePage, NavBar, ProductPage } from '../../../pages/index.ts';
import type { Page } from '@playwright/test';

/**
 * Adds the catalogue product at `index` (from the home page) to the guest cart.
 * Returns the product name and unit price as shown on its product page.
 */
async function addProductToCart(page: Page, index: number, quantity: number) {
  const home = new HomePage(page);
  const product = new ProductPage(page);
  const nav = new NavBar(page);

  await home.open();
  await home.openProduct(index);
  await product.waitLoaded();
  const name = (await product.name.innerText()).trim();
  const unitPrice = await product.price();
  await product.setQuantity(quantity);
  await product.add();
  await expect(product.toast).toBeVisible();
  return { name, unitPrice, nav };
}

test.describe('cart page totals and removal', () => {
  test('cart line shows unit price, quantity 3 and line total = unit price x 3', { tag: ['@TC-060', '@P1'] }, async ({ page }) => {
    const { name, unitPrice, nav } = await addProductToCart(page, 0, 3);
    await expect(nav.cartQuantity).toHaveText('3');

    const cart = new CartPage(page);
    await cart.open();
    await expect(cart.lineFor(name)).toBeVisible();

    expect(await cart.unitPriceFor(name)).toBeCloseTo(unitPrice, 2);
    expect(await cart.quantityFor(name)).toBe(3);
    expect(await cart.lineTotalFor(name)).toBeCloseTo(unitPrice * 3, 2);
  });

  test('cart total equals the sum of the two line totals and is shown once', { tag: ['@TC-061', '@P1'] }, async ({ page }) => {
    const a = await addProductToCart(page, 0, 2);
    const b = await addProductToCart(page, 1, 1);
    expect(b.name, 'products A and B must be different items').not.toBe(a.name);

    const cart = new CartPage(page);
    await cart.open();
    await expect(cart.lineFor(a.name)).toBeVisible();
    await expect(cart.lineFor(b.name)).toBeVisible();

    const lineTotalA = await cart.lineTotalFor(a.name);
    const lineTotalB = await cart.lineTotalFor(b.name);
    expect(lineTotalA).toBeCloseTo(a.unitPrice * 2, 2);
    expect(lineTotalB).toBeCloseTo(b.unitPrice * 1, 2);

    await expect(cart.total).toHaveCount(1);
    expect(await cart.totalAmount()).toBeCloseTo(lineTotalA + lineTotalB, 2);
  });

  test('quantity boundary: line and cart totals follow quantity 1 and the maximum quantity', { tag: ['@TC-062', '@P2'] }, async ({ page }) => {
    const { name, unitPrice } = await addProductToCart(page, 0, 1);

    const cart = new CartPage(page);
    await cart.open();
    await expect(cart.lineFor(name)).toBeVisible();

    // At quantity 1 the line total equals the unit price.
    expect(await cart.lineTotalFor(name)).toBeCloseTo(unitPrice, 2);
    expect(await cart.totalAmount()).toBeCloseTo(unitPrice, 2);

    // Quantity input: use its max attribute when the field has one, otherwise 99 (per TC-062).
    const max = await cart.quantityMaxFor(name);
    const target = max ?? 99;
    await cart.setLineQuantity(name, target);

    await expect.poll(() => cart.quantityFor(name)).toBe(target);
    await expect.poll(() => cart.lineTotalFor(name)).toBeCloseTo(unitPrice * target, 2);
    await expect.poll(() => cart.totalAmount()).toBeCloseTo(unitPrice * target, 2);
  });

  test('removing one line removes its amount from the cart total and drops the badge', { tag: ['@TC-063', '@P1'] }, async ({ page }) => {
    const a = await addProductToCart(page, 0, 2);
    const b = await addProductToCart(page, 1, 1);
    expect(b.name, 'products A and B must be different items').not.toBe(a.name);

    const cart = new CartPage(page);
    await cart.open();
    await expect(cart.lineFor(a.name)).toBeVisible();
    await expect(cart.lineFor(b.name)).toBeVisible();

    const lineTotalA = await cart.lineTotalFor(a.name);
    const lineTotalB = await cart.lineTotalFor(b.name);
    const totalBefore = await cart.totalAmount();
    expect(totalBefore).toBeCloseTo(lineTotalA + lineTotalB, 2);
    await expect(a.nav.cartQuantity).toHaveText('3');

    await cart.removeLine(a.name);
    await expect(cart.lineFor(a.name)).toHaveCount(0);
    await expect(cart.lineFor(b.name)).toBeVisible();

    await expect.poll(() => cart.totalAmount()).toBeCloseTo(lineTotalB, 2);
    await expect(a.nav.cartQuantity).toHaveText('1');
  });

  test('removing the last line shows the empty-cart state with no lines and no stale total', { tag: ['@TC-064', '@P1'] }, async ({ page }) => {
    const { name } = await addProductToCart(page, 0, 1);

    const cart = new CartPage(page);
    await cart.open();
    await expect(cart.lineFor(name)).toBeVisible();

    await cart.removeLine(name);

    await expect(cart.lines).toHaveCount(0);
    await expect(cart.emptyMessage).toBeVisible();
    // The total is either not shown for an empty cart, or it reads zero.
    if ((await cart.total.count()) > 0) {
      await expect.poll(() => cart.totalAmount()).toBe(0);
    }
  });
});
