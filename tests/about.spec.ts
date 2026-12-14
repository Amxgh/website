import { expect, test } from '@playwright/test';

test.describe('about', () => {
  test('the chronology shows one entry at a time on a wide screen', async ({ page }) => {
    await page.goto('/about/');
    const spans = page.locator('.span[data-entry]');
    expect(await spans.count()).toBeGreaterThanOrEqual(4);
    const pressed = page.locator('.span[aria-pressed="true"]');
    await expect(pressed).toHaveCount(1);
    await expect(page.locator('[data-entry-panel]:visible')).toHaveCount(1);

    const target = spans.nth(1);
    const id = (await target.getAttribute('data-entry'))!;
    await target.click();
    await expect(target).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`[data-entry-panel="${id}"]`)).toBeVisible();
    await expect(page.locator('[data-entry-panel]:visible')).toHaveCount(1);

    await target.press('ArrowRight');
    const next = spans.nth(2);
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-pressed', 'true');
  });

  test('"now" sits on the axis at today\'s date', async ({ page }) => {
    await page.goto('/about/');
    const { start, end, now } = await page.locator('[data-chronology]').evaluate((el) => ({
      start: Number((el as HTMLElement).dataset.start),
      end: Number((el as HTMLElement).dataset.end),
      now: parseFloat(getComputedStyle(el).getPropertyValue('--now')),
    }));
    const today = new Date();
    const expected = ((today.getFullYear() + today.getMonth() / 12 - start) / (end - start)) * 100;
    expect(Math.abs(now - Math.min(100, Math.max(0, expected)))).toBeLessThan(0.5);
  });

  test('without JavaScript the chronology is a list', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/about/');
    await expect(page.locator('.axis')).toBeHidden();
    const entries = page.locator('[data-entry-panel]');
    for (const entry of await entries.all()) await expect(entry.locator('summary')).toBeVisible();
    await context.close();
  });
});

test.describe('about: the colophon', () => {
  test('credits the idea and how it was built; no tracking; the source', async ({ page }) => {
    await page.goto('/about/');
    const colophon = page.locator('.colophon');
    await expect(colophon).toContainText('Entirely my idea and my design');
    await expect(colophon).toContainText('Claude Code');
    await expect(colophon).toContainText('ChatGPT');
    await expect(colophon).toContainText('No cookies, no tracking');
    await expect(colophon).not.toContainText('Astro');
    await expect(colophon).not.toContainText('Newsreader');
    for (const link of await colophon.locator('a').all()) await expect(link).toHaveAttribute('target', '_blank');
  });
});

test.describe('about on a phone @mobile', () => {
  test('the chronology is a list whose entries expand', async ({ page }) => {
    await page.goto('/about/');
    await expect(page.locator('.axis')).toBeHidden();
    const entries = page.locator('[data-entry-panel]');
    const count = await entries.count();
    expect(count).toBeGreaterThanOrEqual(4);
    for (const entry of await entries.all()) await expect(entry.locator('summary')).toBeVisible();
    const second = entries.nth(1);
    await expect(second.locator('.entry-summary')).toBeHidden();
    await second.locator('summary').click();
    await expect(second.locator('.entry-summary')).toBeVisible();
  });
});
