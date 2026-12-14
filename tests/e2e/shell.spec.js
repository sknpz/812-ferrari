import { test, expect } from '@playwright/test';

test('page shell', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  await page.goto('/');
  await expect(page).toHaveTitle('812 Superfast — Portfolio Study');
  await expect(page.locator('#disclaimer .notice')).toHaveText('Portfolio project. Not affiliated with or endorsed by Ferrari S.p.A.');
  await expect(page.locator('#gate')).toBeVisible();
  await expect(page.locator('canvas#stage')).toHaveCount(1);
  expect(errors).toEqual([]);
});
