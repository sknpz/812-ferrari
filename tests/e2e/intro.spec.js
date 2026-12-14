import { test, expect } from '@playwright/test';

test('scroll locked during intro', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/?test=1');
  await page.locator('#gate-silent').click({ timeout: 15_000 });
  await page.waitForTimeout(1000);
  await page.mouse.move(800, 400);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.waitForTimeout(7000);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeGreaterThan(0);
  await expect(page.locator('#chapter-indicator')).toContainText('01 / 06');
});
