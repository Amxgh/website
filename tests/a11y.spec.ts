import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { PHOTO, ROOMS } from './rooms';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Let arrivals finish (text developing from opacity 0 would skew contrast checks), then scan. */
const scan = async (page: Page) => {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2600);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
};

test.describe('accessibility (axe)', () => {
  for (const path of [...ROOMS.map((r) => r.path), '/missing-page/']) {
    test(`no violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      expect(await scan(page)).toEqual([]);
    });
  }

  test('no violations with a project open', async ({ page }) => {
    await page.goto('/projects/#linux-checkpoint-restart');
    await expect(page.locator('#linux-checkpoint-restart')).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  // One of each kind of drawing: lanes and a stack, a tree, pictograms, a flow and frames.
  for (const id of ['linux-checkpoint-restart', 'red-blue-nim', 'image-transformations', 'riscv-collatz', 'amxgh-com']) {
    test(`no violations with the drawings of ${id} open`, async ({ page }) => {
      await page.goto(`/projects/#${id}`);
      await expect(page.locator(`#${id}`)).toBeVisible();
      for (const d of await page.locator(`#${id} details.more`).all()) await d.locator('> summary').click();
      expect(await scan(page)).toEqual([]);
    });
  }

  test('no violations with a coursework sheet open, a course and its grade showing', async ({ page }) => {
    await page.goto('/about/#uta-computer-science');
    const os = page.locator('[data-cw-sheet="uta-computer-science"] details.course[data-course="operating-systems"]');
    await os.locator('> summary').click();
    await os.locator('details.grade > summary').click();
    await expect(os.locator('[data-grade-value]')).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test('no violations with an area in focus', async ({ page }) => {
    await page.goto('/projects/?area=learning');
    await expect(page.locator('[data-area-view="learning"]')).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test('no violations partway through the research story', async ({ page }) => {
    await page.goto('/research/');
    await page.evaluate(() => {
      const s = document.querySelector<HTMLElement>('[data-story]')!;
      scrollTo({ top: s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) / 2, behavior: 'instant' });
    });
    expect(await scan(page)).toEqual([]);
  });

  test('no violations on the photographs wall', async ({ page }) => {
    await page.goto('/photos/');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
    await expect(page.locator('[data-photos]')).toHaveAttribute('data-mode', 'wall');
    expect(await scan(page)).toEqual([]);
  });

  test('no violations with the photograph viewer open', async ({ page }) => {
    await page.goto(`/photos/#${PHOTO}`);
    await expect(page.locator('[data-viewer]')).toHaveAttribute('open', '');
    expect(await scan(page)).toEqual([]);
  });

  test('focus is always visible on interactive elements', async ({ page }) => {
    await page.goto('/projects/');
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      const outline = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const style = getComputedStyle(el);
        return { tag: el.tagName, outline: style.outlineStyle };
      });
      expect(outline.outline, `${outline.tag} #${i}`).not.toBe('none');
    }
  });
});

test.describe('accessibility on a phone @mobile', () => {
  for (const path of ['/research/', '/about/', '/photos/']) {
    test(`no violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      expect(await scan(page)).toEqual([]);
    });
  }
});
