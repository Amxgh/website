import { expect, test, type Page } from '@playwright/test';
import { PHOTO } from './rooms';

const room = (page: Page) => page.locator('[data-photos]');
const viewer = (page: Page) => page.locator('[data-viewer]');

/** Step back from the arrival close-up to the wall (a scroll over the page). */
async function toWall(page: Page) {
  await expect(room(page)).toHaveAttribute('data-staged', '');
  if ((await room(page).getAttribute('data-mode')) === 'focus') {
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
  }
  await expect(page.locator('.hero')).toHaveCount(0, { timeout: 3000 });
  await expect(room(page)).toHaveAttribute('data-mode', 'wall');
}

/** The tile nearest the middle of the screen that is fully in view. */
const middleTile = (page: Page) =>
  page.evaluate(() => {
    let best: string | null = null;
    let bestD = Infinity;
    for (const link of document.querySelectorAll<HTMLAnchorElement>('.tile-link')) {
      const r = link.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight - 110 || r.left < 0 || r.right > innerWidth) continue;
      const d = Math.hypot(r.left + r.width / 2 - innerWidth / 2, r.top + r.height / 2 - innerHeight / 2);
      if (d < bestD) [best, bestD] = [link.dataset.id!, d];
    }
    return best;
  });

const columnOffsets = (page: Page) =>
  page.locator('.col').evaluateAll((cols) => cols.map((c) => Math.round(new DOMMatrixReadOnly(getComputedStyle(c).transform).f)));

test.describe('photographs', () => {
  test('pointed at, a photograph grows whole into its own gutter, touching nothing', async ({ page }) => {
    await page.goto('/photos/');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
    await expect(page.locator('[data-photos]')).toHaveAttribute('data-mode', 'wall');
    await page.waitForTimeout(1200);
    const index = await page.evaluate(() =>
      [...document.querySelectorAll('.cols .tile-link')].findIndex((l) => {
        const r = l.getBoundingClientRect();
        return r.top > 60 && r.bottom < 800 && r.left > 40 && r.right < 1400; // clear of the island
      }),
    );
    expect(index).toBeGreaterThanOrEqual(0);
    const link = page.locator('.cols .tile-link').nth(index);
    await link.hover();
    await expect.poll(() => link.evaluate((el) => Number(getComputedStyle(el).scale))).toBeGreaterThan(1.005);
    await page.waitForTimeout(800);
    const r = await link.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(document.querySelector('[data-cols]')!).columnGap);
      const long = Math.max((el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight);
      const grown = Math.max(box.width, box.height);
      const touching = [...document.querySelectorAll('.cols .tile-link')]
        .filter((o) => o !== el)
        .map((o) => o.getBoundingClientRect())
        .filter((o) => !(o.right <= box.left || o.left >= box.right || o.bottom <= box.top || o.top >= box.bottom)).length;
      return { perSide: (grown - long) / 2, gap, touching, image: getComputedStyle(el.querySelector('.tile-img')!).scale };
    });
    expect(r.image).toBe('none'); // the photograph is not zoomed inside its frame
    expect(r.touching).toBe(0);
    expect(r.perSide).toBeGreaterThan(r.gap * 0.3);
    expect(r.perSide).toBeLessThanOrEqual(r.gap * 0.5);
  });

  test('arrives in close on one photograph; the first scroll pulls the camera back', async ({ page }) => {
    await page.goto('/photos/');
    await expect(room(page)).toHaveAttribute('data-mode', 'focus');
    const hero = page.locator('.hero');
    await expect(hero).toBeVisible();
    // The close-up is well larger than the photograph's place on the wall.
    const sizes = await page.evaluate(() => {
      const hidden = [...document.querySelectorAll<HTMLElement>('.tile-link')].find((l) => l.style.visibility === 'hidden')!;
      return { hero: document.querySelector('.hero')!.getBoundingClientRect().height, tile: hidden.closest('li')!.getBoundingClientRect().height };
    });
    expect(sizes.hero).toBeGreaterThan(sizes.tile * 1.4);

    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
    await expect(room(page)).toHaveAttribute('data-mode', 'wall');
    await expect(hero).toHaveCount(0, { timeout: 3000 });
    // The first scroll was the step back, not a scroll.
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('.tile-link[style*="hidden"]')).toHaveCount(0);
  });

  test('the wall is shuffled on every visit', async ({ page }) => {
    const order = () => page.locator('.tile-link').evaluateAll((ls) => (ls as HTMLAnchorElement[]).map((l) => l.dataset.id));
    await page.goto('/photos/');
    await expect(room(page)).toHaveAttribute('data-staged', '');
    const first = await order();
    await page.reload();
    await expect(room(page)).toHaveAttribute('data-staged', '');
    const second = await order();
    expect(first.length).toBeGreaterThan(10);
    expect([...second].sort()).toEqual([...first].sort());
    expect(second).not.toEqual(first);
  });

  test('photographs carry no numbers, on the wall or in the viewer', async ({ page }) => {
    await page.goto(`/photos/#${PHOTO}`);
    await expect(viewer(page)).toHaveAttribute('open', '');
    expect(await page.locator('.tile-link').first().innerText()).toBe('');
    const total = await page.locator('.tile-link').count();
    await expect(viewer(page)).not.toContainText(new RegExp(`\\b\\d{1,3}\\s*/\\s*${total}\\b`));
    await expect(viewer(page)).not.toContainText(/Photograph \d/);
    await expect(page.locator('main')).not.toContainText(new RegExp(`\\b\\d{1,3}\\s*/\\s*${total}\\b`));
  });

  test('columns drift at their own speeds and land together at the end', async ({ page }) => {
    const settle = async () => {
      let last: number[] = [];
      await expect
        .poll(async () => {
          const a = await columnOffsets(page);
          await page.waitForTimeout(150);
          last = await columnOffsets(page);
          return a.join() === last.join();
        })
        .toBe(true);
      return last;
    };
    await page.goto('/photos/');
    await toWall(page);
    await page.mouse.move(700, 450);
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 150);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
    // Each column comes to rest (and stops) having travelled its own distance.
    expect(new Set(await settle()).size).toBeGreaterThan(1);

    // At the bottom of the page every column's last photograph arrives, level, above the island.
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const gaps = () =>
      page.evaluate(() => {
        const island = document.querySelector('[data-island]')!.getBoundingClientRect().top;
        return [...document.querySelectorAll('.col')].map((c) => island - c.lastElementChild!.getBoundingClientRect().bottom);
      });
    await expect
      .poll(async () => {
        const g = await gaps();
        return g.length > 1 && g.every((x) => x > 0) && Math.max(...g) - Math.min(...g) < 4;
      }, { timeout: 8000 })
      .toBe(true);
  });

  // (The close-up is an arrival: it plays once per visit, so each of these starts a fresh one.)
  test('a click beside the close-up steps back to the wall, and opens nothing', async ({ page }) => {
    await page.goto('/photos/');
    await expect(room(page)).toHaveAttribute('data-mode', 'focus');
    await expect(page.locator('.hero')).toBeVisible();
    const hero = (await page.locator('.hero').boundingBox())!;
    const x = hero.x > 120 ? hero.x / 2 : hero.x + hero.width + 40;
    await page.mouse.click(x, hero.y + hero.height / 2);
    await expect(room(page)).toHaveAttribute('data-mode', 'wall');
    await expect(page.locator('.hero')).toHaveCount(0, { timeout: 3000 });
    await expect(viewer(page)).not.toHaveAttribute('open', '');
    expect(await page.evaluate(() => location.hash)).toBe('');
  });

  test('Escape steps back from the close-up', async ({ page }) => {
    await page.goto('/photos/');
    await expect(room(page)).toHaveAttribute('data-mode', 'focus');
    await expect(page.locator('.hero')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(room(page)).toHaveAttribute('data-mode', 'wall');
    await expect(page.locator('.hero')).toHaveCount(0, { timeout: 3000 });
    await expect(viewer(page)).not.toHaveAttribute('open', '');
  });

  test('the wall dims under the pointer with a veil, so the title behind it stays covered', async ({ page }) => {
    await page.goto('/photos/');
    await toWall(page);
    const id = (await middleTile(page))!;
    await page.locator(`.tile-link[data-id="${id}"]`).hover();
    const other = page.locator(`.col .tile-link:not([data-id="${id}"])`).first();
    await expect.poll(() => other.evaluate((el) => getComputedStyle(el, '::after').opacity)).toBe('0.28');
    expect(await other.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });

  test('moving between photographs never lifts the dark; resting off them does, gently', async ({ page }) => {
    await page.goto('/photos/');
    await toWall(page);
    await expect
      .poll(async () => {
        const before = await columnOffsets(page);
        await page.waitForTimeout(250);
        return JSON.stringify(before) === JSON.stringify(await columnOffsets(page));
      })
      .toBe(true);
    // Two photographs side by side in neighbouring columns, the gap between them, and a third
    // photograph to watch.
    const spot = await page.evaluate(() => {
      const cols = [...document.querySelectorAll<HTMLElement>('.col')];
      for (let y = 200; y <= innerHeight - 160; y += 10) {
        const hit = cols.map((c) =>
          [...c.querySelectorAll<HTMLElement>('.tile-link')].find((t) => {
            const r = t.getBoundingClientRect();
            return r.top < y - 20 && r.bottom > y + 20;
          }),
        );
        for (let i = 0; i + 1 < cols.length; i++) {
          const [a, b] = [hit[i], hit[i + 1]];
          if (!a || !b) continue;
          const [ra, rb] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
          const far = [...document.querySelectorAll<HTMLElement>('.col .tile-link')].find((t) => {
            const r = t.getBoundingClientRect();
            return t !== a && t !== b && r.bottom > 0 && r.top < innerHeight;
          })!;
          return { y, a: ra.left + ra.width / 2, gap: (ra.right + rb.left) / 2, b: rb.left + rb.width / 2, far: far.dataset.id! };
        }
      }
      throw new Error('no two photographs side by side');
    });
    const veil = () => page.locator(`.tile-link[data-id="${spot.far}"]`).evaluate((el) => Number(getComputedStyle(el, '::after').opacity));
    await page.mouse.move(spot.a, spot.y);
    await expect.poll(veil).toBeGreaterThan(0.27);
    // Through the gap and on to the next photograph: the rest of the wall stays as it is.
    await page.mouse.move(spot.gap, spot.y);
    await page.mouse.move(spot.b, spot.y);
    await page.waitForTimeout(200);
    expect(await veil()).toBeGreaterThan(0.27);
    // Resting off the photographs, the dark lifts.
    await page.mouse.move(spot.gap, spot.y);
    await expect.poll(veil, { timeout: 4000 }).toBeLessThan(0.05);
  });

  test('the title stays put behind the wall: the photographs scroll over it', async ({ page }) => {
    await page.goto('/photos/');
    await toWall(page);
    await page.mouse.move(700, 450);
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 120);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
    const head = await page.locator('[data-head]').evaluate((el) => {
      const cs = getComputedStyle(el);
      const cols = getComputedStyle(document.querySelector('[data-cols]')!);
      return { opacity: cs.opacity, z: Number(cs.zIndex), colsZ: Number(cols.zIndex), y: new DOMMatrixReadOnly(cs.translate === 'none' ? undefined : `translate(${cs.translate.split(' ').join(',')})`).f };
    });
    expect(head.opacity).toBe('1'); // not faded: covered
    expect(head.z).toBeLessThan(head.colsZ);
    expect(head.y).toBeLessThan(0); // it drifts up, more slowly than the wall
  });

  test('selecting a photograph opens it at its own address; Escape puts it back', async ({ page }) => {
    await page.goto('/photos/');
    await toWall(page);
    const id = (await middleTile(page))!;
    const tile = page.locator(`.tile-link[data-id="${id}"]`);
    await tile.click();
    await expect(viewer(page)).toHaveAttribute('open', '');
    await expect(page).toHaveURL(new RegExp(`/photos/#${id}$`));
    // The rest of the wall makes way.
    expect(await page.locator('.tile-link').evaluateAll((ls) => ls.filter((l) => l.getAnimations().length > 0).length)).toBeGreaterThan(2);
    // The photograph fills the height of the screen, uncropped.
    const photo = page.locator('[data-viewer] .photo');
    await expect.poll(async () => (await photo.boundingBox())!.height).toBeGreaterThan(900 * 0.85);
    await expect(photo).toHaveAttribute('alt', (await tile.locator('img').getAttribute('alt'))!);
    await expect(page).toHaveTitle(/· Photos/);

    await page.keyboard.press('Escape');
    await expect(viewer(page)).not.toHaveAttribute('open', '', { timeout: 3000 });
    await expect(page).toHaveURL(/\/photos\/$/);
    await expect(tile).toBeFocused();
    await expect(tile).toBeVisible();
  });

  test('Back closes the viewer; Forward reopens it', async ({ page }) => {
    await page.goto('/photos/');
    await toWall(page);
    const id = (await middleTile(page))!;
    await page.locator(`.tile-link[data-id="${id}"]`).click();
    await expect(viewer(page)).toHaveAttribute('open', '');
    await page.goBack();
    await expect(viewer(page)).not.toHaveAttribute('open', '', { timeout: 3000 });
    await expect(page).toHaveURL(/\/photos\/$/);
    await page.goForward();
    await expect(viewer(page)).toHaveAttribute('open', '');
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
  });

  test('arrows step through the photographs without stacking history', async ({ page }) => {
    await page.goto('/photos/');
    await toWall(page);
    const id = (await middleTile(page))!;
    await page.locator(`.tile-link[data-id="${id}"]`).click();
    await expect(viewer(page)).toHaveAttribute('open', '');
    const order = await page.locator('.tile-link').evaluateAll((ls) =>
      (ls as HTMLAnchorElement[]).sort((a, b) => Number(a.dataset.index) - Number(b.dataset.index)).map((l) => l.dataset.id!),
    );
    const at = order.indexOf(id);
    const next = order[at + 1] ?? order[at - 1]!;
    await page.keyboard.press(order[at + 1] ? 'ArrowRight' : 'ArrowLeft');
    await expect(page).toHaveURL(new RegExp(`#${next}$`));
    await expect(page.locator('[data-viewer] .photo').first()).toHaveAttribute('alt', (await page.locator(`.tile-link[data-id="${next}"] img`).getAttribute('alt'))!);
    await page.goBack();
    await expect(viewer(page)).not.toHaveAttribute('open', '', { timeout: 3000 });
    await expect(page).toHaveURL(/\/photos\/$/);
  });

  test('a scroll over the open photograph puts it back', async ({ page }) => {
    await page.goto(`/photos/#${PHOTO}`);
    await expect(viewer(page)).toHaveAttribute('open', '');
    await page.waitForTimeout(900);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
    await expect(viewer(page)).not.toHaveAttribute('open', '', { timeout: 3000 });
    await expect(page).toHaveURL(/\/photos\/$/);
  });

  test('a click in the dark around the photograph closes it', async ({ page }) => {
    await page.goto(`/photos/#${PHOTO}`);
    await expect(viewer(page)).toHaveAttribute('open', '');
    await page.waitForTimeout(900);
    await page.mouse.click(40, 300);
    await expect(viewer(page)).not.toHaveAttribute('open', '', { timeout: 3000 });
  });

  test('a shared address opens that photograph; Back returns to the wall', async ({ page }) => {
    await page.goto(`/photos/#${PHOTO}`);
    await expect(viewer(page)).toHaveAttribute('open', '');
    await expect(page.locator('.hero')).toHaveCount(0);
    await expect(page.locator('[data-viewer] .photo')).toHaveAttribute('alt', (await page.locator(`.tile-link[data-id="${PHOTO}"] img`).getAttribute('alt'))!);
    await page.goBack();
    await expect(viewer(page)).not.toHaveAttribute('open', '', { timeout: 3000 });
    await expect(page).toHaveURL(/\/photos\/$/);
  });

  test('rapid opening and closing ends in one consistent state', async ({ page }) => {
    await page.goto('/photos/');
    await toWall(page);
    const id = (await middleTile(page))!;
    for (let i = 0; i < 3; i++) {
      await page.locator(`.tile-link[data-id="${id}"]`).click();
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(1200);
    await expect(viewer(page)).not.toHaveAttribute('open', '');
    await expect(page.locator('html')).not.toHaveClass(/viewing/);
    await expect(page.locator('.tile-link[style*="hidden"]')).toHaveCount(0);
    await page.locator(`.tile-link[data-id="${id}"]`).click();
    await expect(viewer(page)).toHaveAttribute('open', '');
    await expect(page.locator('[data-viewer] .photo')).toHaveCount(1, { timeout: 2000 });
  });

  test('modified clicks open the photograph in a new tab', async ({ page, context }) => {
    await page.goto('/photos/');
    await toWall(page);
    const id = (await middleTile(page))!;
    const opened = context.waitForEvent('page');
    await page.locator(`.tile-link[data-id="${id}"]`).click({ modifiers: ['Control'] });
    const tab = await opened;
    await expect(tab).toHaveURL(new RegExp(`/photos/#${id}$`));
    await expect(viewer(page)).not.toHaveAttribute('open', '');
  });

  test('keyboard: arrows move across the wall and the focused photograph is always in view', async ({ page }) => {
    await page.goto('/photos/');
    await toWall(page);
    await page.locator('.col').first().locator('.tile-link').first().focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => document.activeElement!.getBoundingClientRect().toJSON() as DOMRect);
    expect(r.top).toBeGreaterThanOrEqual(0);
    expect(r.bottom).toBeLessThanOrEqual(900);
    await page.keyboard.press('Enter');
    await expect(viewer(page)).toHaveAttribute('open', '');
  });

  test('without JavaScript the photographs are a plain masonry', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/photos/');
    await expect(page.locator('[data-tiles]')).toBeVisible();
    const imgs = page.locator('[data-tiles] img');
    expect(await imgs.count()).toBeGreaterThan(10);
    for (const alt of await imgs.evaluateAll((is) => is.map((i) => i.getAttribute('alt') ?? ''))) {
      expect(alt.length).toBeGreaterThan(10);
      expect(alt).not.toMatch(/TODO/);
    }
    await context.close();
  });
});

test.describe('photographs on a phone @mobile', () => {
  test('a swipe steps back from the close-up; a tap opens a photograph across the screen', async ({ page }) => {
    await page.goto('/photos/');
    await expect(room(page)).toHaveAttribute('data-mode', 'focus');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 600 }] });
    for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 600 - i * 10 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(room(page)).toHaveAttribute('data-mode', 'wall');
    await expect(page.locator('.hero')).toHaveCount(0, { timeout: 3000 });
    await expect(page.locator('.col')).toHaveCount(2);
    // The columns ease after the camera pulls back; a tap aimed while they still move can land
    // between two photographs, as it would for anyone. Aim once they are at rest.
    await expect
      .poll(async () => {
        const before = await columnOffsets(page);
        await page.waitForTimeout(250);
        return JSON.stringify(before) === JSON.stringify(await columnOffsets(page));
      })
      .toBe(true);

    const id = (await middleTile(page))!;
    await page.locator(`.tile-link[data-id="${id}"]`).tap();
    await expect(viewer(page)).toHaveAttribute('open', '');
    const width = page.viewportSize()!.width;
    await expect.poll(async () => (await page.locator('[data-viewer] .photo').boundingBox())!.width).toBeGreaterThan(width - 40);
    // The caption sits below the photograph, not over it.
    const photo = (await page.locator('[data-viewer] .photo').boundingBox())!;
    const bar = (await page.locator('[data-v-bar] .info').boundingBox())!;
    expect(bar.y).toBeGreaterThanOrEqual(photo.y + photo.height - 1);
  });

  test('dragging the photograph down puts it back', async ({ page }) => {
    await page.goto(`/photos/#${PHOTO}`);
    await expect(viewer(page)).toHaveAttribute('open', '');
    await page.waitForTimeout(900);
    const box = (await page.locator('[data-viewer] .photo').boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + i * 25 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(viewer(page)).not.toHaveAttribute('open', '', { timeout: 3000 });
  });
});
