import { test, expect } from '@playwright/test';

test('gate enables after load and disappears after Enter without sound', async ({ page }) => {
  await page.goto('/');
  const silent = page.locator('#gate-silent');
  await expect(silent).toBeEnabled({ timeout: 15_000 });
  await silent.click();
  await expect(page.locator('#gate')).toBeHidden({ timeout: 3_000 });
});

test('buttons disabled before load', async ({ page }) => {
  await page.route('**/*.glb', (r) => setTimeout(() => r.continue().catch(() => {}), 10_000));
  await page.goto('/');
  await expect(page.locator('#gate-sound')).toBeDisabled();
  await expect(page.locator('#gate-silent')).toBeDisabled();
});
