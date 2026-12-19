// Money HQ: MealMate browser interaction regression tests.
// Run in a Playwright project with the MealMate HTML served at baseURL.
const { test, expect } = require('@playwright/test');
const target = process.env.MEALMATE_URL || '/MealMate_SECURITY_FIXED.html';
test.beforeEach(async ({ page }) => { await page.goto(target); });
test('meal form adds a real row and deletes only that row', async ({ page }) => {
  const marker = 'MHQUniqueMeal123';
  await page.locator('#date').fill('2026-12-18');
  await page.locator('#meal-type').selectOption('dinner');
  await page.locator('#ingredients').fill(marker);
  const rows = page.locator('.meal-list li');
  const before = await rows.count();
  await page.locator('.meal-planning-form button[type="submit"]').click();
  await expect(rows).toHaveCount(before + 1);
  const newRow = rows.filter({ hasText: marker });
  await expect(newRow).toHaveCount(1);
  await expect(newRow).toContainText('Dinner');
  await newRow.getByRole('button', { name: 'Delete' }).click();
  await expect(rows.filter({ hasText: marker })).toHaveCount(0);
  await expect(rows).toHaveCount(before);
});
test('empty meal form cannot add a row', async ({ page }) => {
  const rows = page.locator('.meal-list li');
  const before = await rows.count();
  await page.locator('.meal-planning-form button[type="submit"]').click();
  await expect(rows).toHaveCount(before);
  await expect(page.locator('#form-error')).toBeVisible();
});
test('recipe filter changes visibility and reset restores all recipes', async ({ page }) => {
  const recipes = page.locator('.recipe-library li');
  const before = await recipes.count();
  expect(before).toBeGreaterThan(1);
  await recipes.first().getByRole('button', { name: 'Filter by Ingredient' }).click();
  await expect(page.locator('#reset-filter-wrap')).toBeVisible();
  const visible = await recipes.evaluateAll(nodes => nodes.filter(n => getComputedStyle(n).display !== 'none').length);
  expect(visible).toBeGreaterThan(0);
  expect(visible).toBeLessThanOrEqual(before);
  await page.locator('#reset-filter').click();
  await expect(page.locator('#reset-filter-wrap')).toBeHidden();
  const restored = await recipes.evaluateAll(nodes => nodes.filter(n => getComputedStyle(n).display !== 'none').length);
  expect(restored).toBe(before);
});
test('mobile viewport does not overflow horizontally or throw JS errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
