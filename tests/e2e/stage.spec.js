import { test, expect } from '@playwright/test';

async function enterSilent(page) {
  await page.goto('/?test=1');
  await page.locator('#gate-silent').click({ timeout: 15_000 });
  await expect(page.locator('#gate')).toBeHidden({ timeout: 3_000 });
}

test('stage renders non-black pixels in spotlight area', async ({ page }) => {
  await enterSilent(page);
  await page.waitForTimeout(500);
  const maxLum = await page.evaluate(() => {
    const src = document.getElementById('stage');
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    const w = Math.floor(c.width * 0.2), h = Math.floor(c.height * 0.2);
    const d = g.getImageData((c.width - w) / 2, (c.height - h) / 2 + h, w, h).data;
    let max = 0;
    for (let i = 0; i < d.length; i += 4) max = Math.max(max, 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    return max;
  });
  expect(maxLum).toBeGreaterThan(10);
});

test('resize keeps canvas full-window', async ({ page }) => {
  await enterSilent(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(200);
  const box = await page.locator('canvas#stage').boundingBox();
  expect(box.width).toBe(1280);
  expect(box.height).toBe(720);
  const aspect = await page.evaluate(() => window.__stage.camera.aspect);
  expect(aspect).toBeCloseTo(1280 / 720, 2);
});
