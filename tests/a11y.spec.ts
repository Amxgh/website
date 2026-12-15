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

  test('no violations with a list of courses laid out, a course and its grade showing', async ({ page }) => {
    await page.goto('/about/#uta-computer-science');
    const os = page.locator('[data-about] [data-q-panel="uta-computer-science"] details.course[data-course="operating-systems"]');
    await os.locator('> summary').click();
    await os.locator('details.grade > summary').click();
    await expect(os.locator('[data-grade-value]')).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test('no violations with a track of the chronology open', async ({ page }) => {
    await page.goto('/about/?track=study');
    await expect(page.locator('[data-lens-page="study"]')).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test('no violations with a list of courses laid out in the lens', async ({ page }) => {
    await page.goto('/about/?track=study#uta-physics');
    await expect(page.locator('[data-chrono-lens] [data-q-panel="uta-physics"]')).toBeVisible();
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

  // No rings anywhere: focus is shown by each element's own cue. Every stop must change visibly
  // (in itself or what it holds) when focused, and none may draw an outline.
  for (const path of ['/', '/projects/', '/research/', '/photos/', '/about/', '/projects/#linux-checkpoint-restart', '/about/#uta-computer-science', '/about/?track=study']) {
    test(`focus on ${path} is shown by a designed cue, never a ring`, async ({ page }) => {
      // Twelve stops, each compared focused and at rest after letting it settle: slow by design.
      test.slow();
      await page.goto(path);
      await page.mouse.move(2, 2);
      await page.waitForTimeout(2600); // arrivals settle
      const look = () =>
        page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const props = ['color', 'background-color', 'background-image', 'text-decoration-line', 'text-decoration-color', 'transform', 'scale', 'translate', 'opacity', 'border-color', 'box-shadow', 'height', 'visibility'];
          // Itself and what it holds; what it sits in (an island grows); and, in the island, the drop.
          const all = [el, ...el.querySelectorAll<HTMLElement>('*')];
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) all.push(a);
          const lens = el.closest('#island')?.querySelector<HTMLElement>('[data-lens]');
          if (lens) all.push(lens);
          return {
            id: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} ${(el.textContent ?? '').trim().slice(0, 30)}`,
            outline: getComputedStyle(el).outlineStyle,
            state: all.map((n) => props.map((k) => getComputedStyle(n).getPropertyValue(k)).join('|')).join(';'),
          };
        });
      const stops = path === '/photos/' ? 6 : 12;
      for (let i = 0; i < stops; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(650);
        const focused = await look();
        if (focused.id.startsWith('body.')) break; // past the last stop: focus has left the page
        expect(focused.outline, focused.id).toBe('none');
        // The same element without focus: blur it, let it settle, and compare.
        await page.evaluate(() => (document.activeElement as HTMLElement).dataset.compare = '');
        await page.evaluate(() => (document.activeElement as HTMLElement).blur());
        await page.waitForTimeout(650);
        const rest = await page.evaluate(() => {
          const el = document.querySelector<HTMLElement>('[data-compare]')!;
          const props = ['color', 'background-color', 'background-image', 'text-decoration-line', 'text-decoration-color', 'transform', 'scale', 'translate', 'opacity', 'border-color', 'box-shadow', 'height', 'visibility'];
          // Itself and what it holds; what it sits in (an island grows); and, in the island, the drop.
          const all = [el, ...el.querySelectorAll<HTMLElement>('*')];
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) all.push(a);
          const lens = el.closest('#island')?.querySelector<HTMLElement>('[data-lens]');
          if (lens) all.push(lens);
          const state = all.map((n) => props.map((k) => getComputedStyle(n).getPropertyValue(k)).join('|')).join(';');
          el.removeAttribute('data-compare');
          el.focus(); // back where it was, so the next Tab moves on from here
          return state;
        });
        expect(focused.state, `${focused.id}: nothing changes when it is focused`).not.toBe(rest);
      }
    });
  }
});

test.describe('accessibility on a phone @mobile', () => {
  for (const path of ['/research/', '/about/', '/about/?track=study', '/photos/']) {
    test(`no violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      expect(await scan(page)).toEqual([]);
    });
  }
});
