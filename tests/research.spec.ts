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

/** Scroll to page k's stop (whole numbers), or part of the way between two stops. */
const scrollToPage = (page: Page, k: number) =>
  page.evaluate((k) => {
    const s = document.querySelector<HTMLElement>('[data-story]')!;
    const steps = s.querySelectorAll('[data-step]').length;
    const top = s.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (k / (steps - 1)) * (s.offsetHeight - innerHeight), behavior: 'instant' });
  }, k);

const activeTitle = (page: Page) => page.locator('[data-story] .pane[data-active] .pane-title');
const fill = (page: Page) => page.locator('[data-rail-fill]').evaluate((el) => Number(el.style.getPropertyValue('--fill')));
const pane = (page: Page, k: number) => page.locator(`[data-story] .pane[data-step="${k}"]`);
const drawn = (page: Page, k: number) => pane(page, k).evaluate((el) => Number(el.style.getPropertyValue('--drawn')));
const words = (page: Page, k: number) => pane(page, k).locator('.words').evaluate((el) => Number(getComputedStyle(el).opacity));

test.describe('research', () => {
  test('lists its threads, each linking to its chapter', async ({ page }) => {
    await page.goto('/research/');
    const threads = page.locator('a.thread');
    expect(await threads.count()).toBeGreaterThanOrEqual(1);
    // The WAAM thread finished in May 2026; its brief paper is under review at ASME MSEC.
    await expect(threads.first()).toContainText('Brief paper under review · ASME MSEC');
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

  test('each page holds at its stop: the words sharp, the drawing whole, the bar on its dot', async ({ page }) => {
    await page.goto('/research/');
    await scrollToPage(page, 2);
    await expect.poll(() => fill(page)).toBe(0.25);
    await expect(pane(page, 2).locator('.words')).toHaveCSS('opacity', '1');
    await expect(pane(page, 2).locator('.words')).toHaveCSS('filter', 'none');
    const strokesDrawn = () =>
      pane(page, 2)
        .locator('.art .draw:not(.dashed)')
        // (a whole stroke can compute to a float's breath above zero: calc(2.2e-16px))
        .evaluateAll((els) => els.every((el) => Math.abs(parseFloat(getComputedStyle(el).strokeDashoffset.replace('calc(', ''))) < 0.001));
    await expect.poll(strokesDrawn).toBe(true);
    // A little more scrolling either way stays on the stop.
    for (const k of [2.12, 1.88]) {
      await scrollToPage(page, k);
      await page.waitForTimeout(700);
      expect(await fill(page)).toBe(0.25);
      expect(await words(page, 2)).toBe(1);
    }
  });

  test('between stops the bar, the drawing and the words move together with the scroll', async ({ page }) => {
    await page.goto('/research/');
    await scrollToPage(page, 2.45);
    await page.waitForTimeout(900);
    const a = { fill: await fill(page), drawn: await drawn(page, 3), words: await words(page, 3) };
    await scrollToPage(page, 2.7);
    await page.waitForTimeout(900);
    const b = { fill: await fill(page), drawn: await drawn(page, 3), words: await words(page, 3) };
    expect(a.fill).toBeGreaterThan(0.25);
    expect(b.fill).toBeGreaterThan(a.fill);
    expect(b.fill).toBeLessThan(0.5);
    expect(a.drawn).toBeGreaterThan(0);
    expect(b.drawn).toBeGreaterThan(a.drawn);
    expect(b.drawn).toBeLessThan(1);
    expect(b.words).toBeGreaterThan(a.words);
    expect(b.words).toBeLessThan(1);
    // The dots change only on arrival, and everything arrives together.
    await expect(story(page).locator('[data-goto="3"]')).not.toHaveAttribute('data-current', '');
    await scrollToPage(page, 3);
    await expect.poll(() => fill(page)).toBe(0.5);
    expect(await drawn(page, 3)).toBe(1);
    expect(await words(page, 3)).toBe(1);
    await expect(story(page).locator('[data-goto="3"]')).toHaveAttribute('data-current', '');
  });

  test('reaching a stop is marked once on its dot, and again after leaving and coming back', async ({ page }) => {
    await page.goto('/research/');
    await scrollToPage(page, 3.5);
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      const w = window as unknown as { __rings: string[] };
      w.__rings = [];
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (this: Element, ...args: Parameters<Element['animate']>) {
        if (this.classList.contains('ring')) w.__rings.push(this.closest<HTMLElement>('[data-goto]')!.dataset.goto!);
        return animate.apply(this, args);
      };
    });
    const rings = () => page.evaluate(() => (window as unknown as { __rings: string[] }).__rings);
    await scrollToPage(page, 4);
    await expect.poll(rings).toEqual(['4']);
    await scrollToPage(page, 4.1);
    await page.waitForTimeout(800);
    expect(await rings()).toEqual(['4']);
    await scrollToPage(page, 4.55);
    await page.waitForTimeout(800);
    await scrollToPage(page, 4);
    await expect.poll(rings).toEqual(['4', '4']);
  });

  test('the bar never travels through the page arriving: it fades where it is and reappears docked', async ({ page }) => {
    await page.goto('/research/');
    const read = () => story(page).evaluate((s) => ({ y: s.style.getPropertyValue('--rail-y'), o: Number(getComputedStyle(s.querySelector('.rail-wrap')!).opacity) }));
    await scrollToPage(page, 0);
    await expect.poll(read).toEqual({ y: '1', o: 1 });
    for (const k of [0.3, 0.45, 0.6]) {
      await scrollToPage(page, k);
      await page.waitForTimeout(800);
      expect(['0', '1']).toContain((await read()).y); // low or docked, never on the way
    }
    await scrollToPage(page, 0.45);
    await page.waitForTimeout(800);
    expect((await read()).o).toBeLessThan(0.1); // between the two it is out of sight
    await scrollToPage(page, 1);
    await expect.poll(read).toEqual({ y: '0', o: 1 });
  });

  test('at a stop the viewfinder locks onto the page, and lets go as the story moves on', async ({ page }) => {
    await page.goto('/research/');
    await scrollToPage(page, 2);
    await expect(story(page)).toHaveAttribute('data-held', '');
    const lock = story(page).locator('.lock');
    await expect(lock).toHaveCSS('opacity', '1');
    const [frame, words] = await Promise.all([lock.boundingBox(), pane(page, 2).locator('.words').boundingBox()]);
    expect(frame!.x).toBeLessThan(words!.x);
    expect(frame!.y).toBeLessThan(words!.y);
    expect(frame!.x + frame!.width).toBeGreaterThan(words!.x + words!.width);
    await scrollToPage(page, 2.5);
    await expect(story(page)).not.toHaveAttribute('data-held', '');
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
    // No lift or blur, and the drawing is shown whole.
    await expect(pane(page, 2).locator('.words')).toHaveCSS('transform', 'none');
    expect(await drawn(page, 2)).toBe(1);
    await context.close();
  });
});

test.describe('research on a phone @mobile', () => {
  test('the stage bar is centred: its stages evenly across the screen, the line from first to last', async ({ page }) => {
    await page.goto('/research/');
    await page.evaluate(() => {
      const story = document.querySelector<HTMLElement>('[data-story]')!;
      scrollTo({ top: story.getBoundingClientRect().top + scrollY + innerHeight * 1.9, behavior: 'instant' });
    });
    await expect(page.locator('[data-story]')).toHaveAttribute('data-docked', '');
    const { centres, line, width } = await page.evaluate(() => {
      const centres = [...document.querySelectorAll('.node .marker')].map((m) => {
        const r = m.getBoundingClientRect();
        return r.left + r.width / 2;
      });
      const l = document.querySelector('.rail-line')!.getBoundingClientRect();
      return { centres, line: [l.left, l.right], width: innerWidth };
    });
    expect(Math.abs(centres[0]! - (width - centres.at(-1)!))).toBeLessThan(2);
    const steps = centres.slice(1).map((c, i) => c - centres[i]!);
    for (const s of steps) expect(Math.abs(s - steps[0]!)).toBeLessThan(2);
    expect(Math.abs(line[0]! - centres[0]!)).toBeLessThan(2);
    expect(Math.abs(line[1]! - centres.at(-1)!)).toBeLessThan(2);
  });

  test('the related project follows the story, and can be reached in full', async ({ page }) => {
    await page.goto('/research/');
    await expect(page.locator('.in-story')).toBeHidden();
    // Where the story lets go of its last page, the card has risen to rest just under its words.
    await page.evaluate(() => {
      const story = document.querySelector<HTMLElement>('[data-story]')!;
      scrollTo({ top: story.getBoundingClientRect().top + scrollY + story.offsetHeight - innerHeight, behavior: 'instant' });
    });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const words = document.querySelector('.pane.closing .words')!.getBoundingClientRect();
          const card = document.querySelector('.after-story .related-link')!.getBoundingClientRect();
          return Math.round(card.top - words.bottom);
        }),
      )
      .toBeGreaterThanOrEqual(8);
    const gap = await page.evaluate(() => {
      const words = document.querySelector('.pane.closing .words')!.getBoundingClientRect();
      return document.querySelector('.after-story .related-link')!.getBoundingClientRect().top - words.bottom;
    });
    expect(gap).toBeLessThan(72);

    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    const card = page.locator('.after-story .related-link').first();
    await expect(card).toBeVisible();
    const box = (await card.boundingBox())!;
    const island = (await page.locator('#island').boundingBox())!;
    // Wholly on screen, above the island.
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(island.y);
    await card.click();
    await expect(page).toHaveURL(/\/projects\/#thermal-weld-classification$/);
  });

  test('the story reads page by page with the scroll', async ({ page }) => {
    await page.goto('/research/');
    for (const k of [0, 2, TITLES.length - 1]) {
      await scrollToPage(page, k);
      await expect(activeTitle(page)).toHaveText(TITLES[k]!);
      await expect(activeTitle(page)).toBeInViewport();
    }
  });
});
