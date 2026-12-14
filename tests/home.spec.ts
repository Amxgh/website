import { expect, test } from '@playwright/test';

test.describe('home', () => {
  test('is a greeting: the name, one line and the way out, not a résumé', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Amogh Modgekar Desai');
    await expect(page.locator('main h2')).toHaveCount(0);
    // Visible words in the page itself (the island is navigation, not content).
    const words = await page.evaluate(() => {
      const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
      let n = 0;
      while (walker.nextNode()) {
        const el = walker.currentNode.parentElement!;
        if (el.closest('.sr-only') || !el.checkVisibility({ visibilityProperty: true })) continue;
        n += (walker.currentNode.textContent ?? '').split(/\s+/).filter(Boolean).length;
      }
      return n;
    });
    expect(words).toBeLessThan(45);
  });

  test('pointing at a room rewrites the line to say what is there', async ({ page }) => {
    await page.goto('/');
    const greeting = page.locator('[data-lead-default]');
    await expect(greeting).toBeVisible();
    const island = page.getByRole('navigation', { name: 'Main' });
    for (const room of ['projects', 'research', 'photos', 'about']) {
      await island.locator(`a[data-room="${room}"]`).hover();
      await expect(page.locator(`[data-lead-room="${room}"]`)).toBeVisible();
      await expect(greeting).toBeHidden();
    }
    await page.mouse.move(20, 300);
    await expect(greeting).toBeVisible();
  });

  test('keyboard focus in the island does the same', async ({ page }) => {
    await page.goto('/');
    await page.locator('.island a[data-room="research"]').focus();
    await expect(page.locator('[data-lead-room="research"]')).toBeVisible();
  });

  test('the corner shows the time in Boston', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-clock]')).toHaveText(/^Boston \d{2}:\d{2}$/);
  });

  test('the name arrives in order: first name, then each word of the surname', async ({ page }) => {
    await page.goto('/');
    const words = await page.locator('.name .word').evaluateAll((ws) =>
      ws.map((w) => ({
        text: (w.textContent ?? '').replace(/\s+/g, ''),
        delays: [...w.querySelectorAll('.ch')].map((c) => parseFloat(getComputedStyle(c).animationDelay) * 1000),
      })),
    );
    expect(words.map((w) => w.text)).toEqual(['Amogh', 'Modgekar', 'Desai']);
    for (const [i, word] of words.entries()) {
      // Letters within a word follow one another...
      expect([...word.delays].sort((a, b) => a - b), word.text).toEqual(word.delays);
      // ...and each word starts after the previous one has begun and finished starting.
      if (i > 0) expect(Math.min(...word.delays), word.text).toBeGreaterThan(Math.max(...words[i - 1]!.delays));
    }
    expect(await page.locator('.name .ch').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('reveal-letter');
  });

  test('the island points the way out of home and nowhere else (no email in it)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main .copy')).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: 'Main' }).locator('[data-copy]')).toHaveCount(0);
  });
});
