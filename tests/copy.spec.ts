import { expect, test } from '@playwright/test';
import { PHOTO } from './rooms';

test.describe('clipboard feedback', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseURL });
  });

  test('About shows the address itself; a click copies it and confirms in place, then resets', async ({ page }) => {
    await page.goto('/about/');
    const button = page.locator('.contact .copy-roll');
    await expect(button).toHaveAccessibleName(/^website@amxgh\.com, copy email address$/);
    await expect(button.locator('.copy-idle .roll')).toHaveText('website@amxgh.com');
    // Pointed at, it shows a copy mark, never the word.
    await button.hover();
    expect(await button.evaluate((el) => getComputedStyle(el, '::after').content)).not.toMatch(/copy/i);
    await expect.poll(() => button.evaluate((el) => getComputedStyle(el, '::after').opacity)).toBe('1');
    expect(await button.evaluate((el) => getComputedStyle(el, '::after').maskImage)).toMatch(/^url\(/);
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    const before = await button.boundingBox();
    await button.click();
    await expect(button).toHaveAttribute('data-state', 'copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('website@amxgh.com');
    // The letters of "Copied" spring into place where the address was.
    await expect(button.locator('.copy-done span').last()).toHaveCSS('opacity', '1', { timeout: 2000 });
    expect(await button.boundingBox()).toEqual(before);
    await expect(page.getByRole('status')).toHaveText('Copied to clipboard');
    await expect(button).toHaveAttribute('data-state', 'idle', { timeout: 2500 });
  });

  test('repeated clicks keep one consistent state and a single reset timer', async ({ page }) => {
    await page.goto('/about/');
    const button = page.locator('.contact .copy-roll');
    // Record every state change with the page's own clock, so a busy machine cannot skew it.
    await button.evaluate((el) => {
      const log: [number, string][] = [];
      const clicks: number[] = [];
      Object.assign(window, { __states: log, __clicks: clicks });
      new MutationObserver(() => log.push([performance.now(), (el as HTMLElement).dataset.state ?? ''])).observe(el, {
        attributes: true,
        attributeFilter: ['data-state'],
      });
      // When each click really lands (a busy machine can delay the test's own clicks).
      el.addEventListener('click', () => clicks.push(performance.now()), true);
    });
    for (let i = 0; i < 4; i++) await button.click();
    await expect(button).toHaveAttribute('data-state', 'copied');
    await page.waitForTimeout(700);
    await button.click(); // restarts the timer
    await expect(button).toHaveAttribute('data-state', 'idle', { timeout: 4000 });
    const { states, clicks } = await page.evaluate(() => {
      const w = window as unknown as { __states: [number, string][]; __clicks: number[] };
      return { states: w.__states, clicks: w.__clicks };
    });
    const last = clicks.at(-1)!;
    // It never went idle between the clicks, and it went idle once, well after the last one.
    const idles = states.filter(([, s]) => s === 'idle');
    const final = idles.at(-1)![0];
    expect(final - last).toBeGreaterThan(1400);
    expect(idles.filter(([t]) => t > last + 100 && t < final)).toHaveLength(0);
  });

  test('a failed copy never claims success', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new DOMException('denied', 'NotAllowedError')) },
      });
      document.execCommand = () => false;
    });
    await page.goto('/about/');
    const button = page.locator('.contact .copy');
    await button.click();
    await expect(button).toHaveAttribute('data-state', 'failed');
    await expect(button.locator('.copy-fail')).toHaveCSS('opacity', '1');
    for (const letter of await button.locator('.copy-done span').all()) await expect(letter).toHaveCSS('opacity', '0');
    await expect(page.getByRole('status')).toContainText('Could not copy');
  });

  test('the viewer copies a link to the photograph on show', async ({ page }) => {
    await page.goto(`/photos/#${PHOTO}`);
    await expect(page.locator('[data-viewer]')).toHaveAttribute('open', '');
    await page.locator('[data-viewer] [data-copy]').click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(copied).pathname + new URL(copied).hash).toBe(`/photos/#${PHOTO}`);
  });

  test('profile links open their sites; they are never silently copy-only', async ({ page }) => {
    await page.goto('/');
    for (const link of await page.locator('.elsewhere a').all()) {
      await expect(link).toHaveAttribute('href', /^https:\/\//);
      await expect(link).toHaveAttribute('target', '_blank');
      expect(await link.getAttribute('data-copy')).toBeNull();
    }
  });
});
