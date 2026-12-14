import { expect, test, type Page } from '@playwright/test';

/** The WAAM story, page by page: the problem, five stages, and what can be shared. */
const TITLES = [
  'Every layer is a weld',
  'A defect is seen',
  'The report is made legible',
  'The literature is searched',
  'Evidence is weighed',
  'A change is proposed',
  'The rest stays in the lab',
];

const story = (page: Page) => page.locator('[data-story]').first();

/** Scroll so the story shows page k. */
const scrollToPage = (page: Page, k: number) =>
  page.evaluate((k) => {
    const s = document.querySelector<HTMLElement>('[data-story]')!;
    const steps = s.querySelectorAll('[data-step]').length;
    const top = s.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (k / (steps - 1)) * (s.offsetHeight - innerHeight), behavior: 'instant' });
  }, k);

const activeTitle = (page: Page) => page.locator('[data-story] .pane[data-active] .pane-title');

test.describe('research', () => {
  test('lists its threads, each linking to its chapter', async ({ page }) => {
    await page.goto('/research/');
    const threads = page.locator('a.thread');
    expect(await threads.count()).toBeGreaterThanOrEqual(1);
    // The WAAM thread finished in May 2026; its paper is under review.
    await expect(threads.first()).toContainText('Publication under review');
    await expect(threads.first()).toContainText('May 2026');
    for (const thread of await threads.all()) {
      const href = (await thread.getAttribute('href'))!;
      expect(href).toMatch(/^#/);
      await expect(page.locator(href)).toHaveCount(1);
    }
  });

  test('the story turns its pages with the scroll, and the stage bar follows', async ({ page }) => {
    await page.goto('/research/');
    await scrollToPage(page, 0);
    await expect(activeTitle(page)).toHaveText(TITLES[0]!);
    await expect(story(page).locator('[data-goto][data-current]')).toHaveCount(0);

    for (const k of [1, 3, 5]) {
      await scrollToPage(page, k);
      await expect(activeTitle(page)).toHaveText(TITLES[k]!);
      // The stage being read is marked on the bar; the ones passed are lit.
      await expect(story(page).locator(`[data-goto="${k}"]`)).toHaveAttribute('data-current', '');
      await expect(story(page).locator('[data-goto][data-lit]')).toHaveCount(k);
      await expect(page.locator('[data-story] .pane[data-active]')).toHaveCount(1);
    }

    await scrollToPage(page, TITLES.length - 1);
    await expect(activeTitle(page)).toHaveText(TITLES.at(-1)!);
    // The corner path names the page being read.
    await expect(page.locator('.tl [data-path-state]')).toContainText('what-i-can-share');
  });

  test('a stage on the bar scrolls to its page', async ({ page }) => {
    await page.goto('/research/');
    await scrollToPage(page, 1);
    await expect(activeTitle(page)).toHaveText(TITLES[1]!);
    await story(page).locator('[data-goto="4"]').click();
    await expect(activeTitle(page)).toHaveText(TITLES[4]!, { timeout: 4000 });
  });

  test('the last page links to a related project in the projects room', async ({ page }) => {
    await page.goto('/research/');
    await scrollToPage(page, TITLES.length - 1);
    await expect(activeTitle(page)).toHaveText(TITLES.at(-1)!);
    await page.locator('[data-story] .related a').first().click();
    await expect(page).toHaveURL(/\/projects\/#thermal-weld-classification$/);
    await expect(page.locator('#thermal-weld-classification')).toBeVisible();
  });

  test('says nothing about how the confidential work is built', async ({ page }) => {
    await page.goto('/research/');
    // The story's pages (the role title is the owner's own and stays as written).
    const text = (await page.locator('[data-story]').allInnerTexts()).join('\n');
    expect(text.length).toBeGreaterThan(500);
    for (const term of [/YOLO/i, /\bRAG\b/, /\bLLM/, /GPT/, /Llama/i, /embedding/i, /fine-tun/i, /vector (store|database)/i]) {
      expect(text, String(term)).not.toMatch(term);
    }
  });

  test('without JavaScript every page of the story is listed', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/research/');
    for (const title of TITLES) await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await context.close();
  });

  test('with reduced motion the pages still turn, without animation', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/research/');
    await scrollToPage(page, 2);
    await expect(activeTitle(page)).toHaveText(TITLES[2]!);
    await context.close();
  });
});

test.describe('research on a phone @mobile', () => {
  test('the story reads page by page with the scroll', async ({ page }) => {
    await page.goto('/research/');
    for (const k of [0, 2, TITLES.length - 1]) {
      await scrollToPage(page, k);
      await expect(activeTitle(page)).toHaveText(TITLES[k]!);
      await expect(activeTitle(page)).toBeInViewport();
    }
  });
});
