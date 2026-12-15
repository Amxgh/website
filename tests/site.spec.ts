import { expect, test } from '@playwright/test';
import { ROOMS, STATES } from './rooms';

test.describe('moving between rooms without a pause', () => {
  // Chrome will not prerender while automation is attached, so these check the requests and the
  // held arrival; the timings themselves are in docs/VERIFICATION.md.
  const prepared = (page: import('@playwright/test').Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('script[type="speculationrules"]')].flatMap((s) => {
        const rules = JSON.parse(s.textContent || '{}') as { prerender?: { urls?: string[] }[] };
        return (rules.prerender ?? []).flatMap((r) => r.urls ?? []).map((u) => new URL(u, location.href).pathname);
      }),
    );

  test('the rooms a swipe away are prepared once the page is quiet, and a room pointed at at once', async ({ page }) => {
    await page.goto('/research/');
    await expect.poll(() => prepared(page), { timeout: 9000 }).toEqual(expect.arrayContaining(['/projects/', '/photos/']));
    expect(await prepared(page)).not.toContain('/about/');
    await page.locator('#island a[data-room="about"]').hover();
    await expect.poll(() => prepared(page)).toContain('/about/');
  });

  test("the island's glass is drawn once in a visit and applied at once in the next room", async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => document.querySelector('#island')?.hasAttribute('data-glass'), null, { timeout: 8000 });
    expect(await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('glass-map:')).length)).toBe(2);
    await page.locator('#island a[data-room="projects"]').click();
    await page.waitForURL('**/projects/');
    // Remembered, so the new room does not wait for the browser to be idle to have its glass.
    const at = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const t0 = performance.now();
          const check = () => (document.querySelector('#island')?.hasAttribute('data-glass') ? resolve(performance.now() - t0) : requestAnimationFrame(check));
          check();
        }),
    );
    expect(at).toBeLessThan(400);
  });

  test('a room prepared out of sight holds its arrival until it is shown', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __pre: boolean }).__pre = true;
      Object.defineProperty(Document.prototype, 'prerendering', { configurable: true, get: () => (window as unknown as { __pre: boolean }).__pre });
    });
    await page.goto('/projects/');
    await page.waitForTimeout(1500);
    const css = () => page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation).map((a) => a.playState));
    // Held: arrivals wait on their first frame, and the titles have not begun to decode.
    expect(await page.evaluate(() => document.documentElement.classList.contains('prerendering'))).toBe(true);
    const held = await css();
    expect(held.length).toBeGreaterThan(0);
    expect(held.every((s) => s === 'paused')).toBe(true);
    await expect(page.locator('.decoding')).toHaveCount(0);
    // Shown: everything plays from its start, and the titles decode.
    await page.evaluate(() => {
      (window as unknown as { __pre: boolean }).__pre = false;
      document.dispatchEvent(new Event('prerenderingchange'));
    });
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('prerendering'))).toBe(false);
    expect((await css()).some((s) => s === 'running')).toBe(true);
    await expect.poll(() => page.locator('.decoding').count()).toBeGreaterThan(0);
  });
});

test.describe('cues, not instructions', () => {
  test('no room or state explains how to use it', async ({ page }) => {
    // Phrases that tell a visitor what to do with their hands. Descriptions of what a project
    // does ("research told as you scroll") are content and may stay.
    const instruction = /\b(click|tap|press)\b|\besc\b|\bscroll (or|to|down|back)\b|\b(swipe|drag) to\b|\bselect an? \w+ to\b|\bto (open|close|return|step back)\b|\bopen (in projects|project)\b/i;
    for (const path of [...ROOMS.map((r) => r.path), ...STATES, '/about/#uta-computer-science', '/about/?track=study', '/missing-page/']) {
      await page.goto(path);
      await page.waitForTimeout(300);
      const text = await page.evaluate(() => document.body.innerText);
      expect(text.match(instruction)?.[0], path).toBeUndefined();
    }
  });

  test('the research story points onward with a chevron, not a word', async ({ page }) => {
    await page.goto('/research/');
    const hint = page.locator('[data-story-hint]');
    await expect(hint).toHaveText('');
    await expect(hint.locator('svg')).toHaveCount(1);
  });
});

test.describe('links under the mouse', () => {
  test('hovering a link sets its address aside, so the browser shows none; leaving gives it back', async ({ page }) => {
    await page.goto('/about/');
    const link = page.locator('.island a[data-room="projects"]');
    await link.hover();
    await expect(link).not.toHaveAttribute('href');
    await expect(link).toHaveAttribute('data-quiet-href', '/projects/');
    // Still a link, with a link's pointer.
    await expect(link).toHaveRole('link');
    await expect(link).toHaveCSS('cursor', 'pointer');
    await page.mouse.move(5, 300);
    await expect(link).toHaveAttribute('href', '/projects/');
    await expect(link).not.toHaveAttribute('data-quiet-href');
  });

  test('a plain click still follows the link', async ({ page }) => {
    await page.goto('/about/');
    await page.locator('.island a[data-room="projects"]').click();
    await expect(page).toHaveURL(/\/projects\/$/);
  });

  test('a modified click gets the real link: a new tab', async ({ page, context }) => {
    await page.goto('/about/');
    const opened = context.waitForEvent('page');
    await page.locator('.island a[data-room="research"]').click({ modifiers: ['Control'] });
    await expect(await opened).toHaveURL(/\/research\/$/);
    await expect(page).toHaveURL(/\/about\/$/);
  });

  test('the keyboard always finds ordinary links', async ({ page }) => {
    await page.goto('/about/');
    const link = page.locator('.island a[data-room="photos"]');
    await link.hover();
    await expect(link).not.toHaveAttribute('href');
    await page.keyboard.press('Shift');
    await expect(link).toHaveAttribute('href', '/photos/');
  });
});

test.describe('the drop between rooms', () => {
  test('the browser carries it: it rests where it belongs at once and glides there by transform alone', async ({ page }) => {
    await page.addInitScript(() => {
      addEventListener('pagereveal', (event) => {
        const vt = (event as Event & { viewTransition?: ViewTransition }).viewTransition;
        if (!vt) return;
        // Read once the transition is ready: after the page's own pagereveal handler has run.
        vt.ready.then(() => {
          const lens = document.querySelector<HTMLElement>('#island [data-lens]');
          const here = document.querySelector<HTMLElement>('#island a[aria-current]');
          const glide = document.getAnimations().find((a) => (a.effect as KeyframeEffect | null)?.pseudoElement === '::view-transition-group(island-lens)');
          const props = glide ? [...new Set((glide.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k)))].filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)) : null;
          (window as unknown as { __handoff: unknown }).__handoff = {
            carried: lens?.hasAttribute('data-carried'),
            ll: parseFloat(lens?.style.getPropertyValue('--ll') ?? ''),
            rest: here?.offsetLeft,
            props,
          };
        });
      });
    });
    type Handoff = { carried: boolean; ll: number; rest: number; props: string[] };
    let h: Handoff | null = null;
    // Under heavy load the browser may skip a cross-document transition altogether (the new page
    // took too long to be ready); that is the browser's choice, so try the room change again.
    for (let attempt = 0; attempt < 3 && !h; attempt++) {
      await page.goto('/about/');
      await page.locator('.island a[data-room="photos"]').click();
      await page.waitForURL('**/photos/');
      h = await page
        .waitForFunction(() => {
          const v = (window as unknown as { __handoff?: { props?: unknown } }).__handoff;
          return v?.props ? v : null;
        }, null, { timeout: 5000 })
        .then((r) => r.jsonValue() as Promise<Handoff>)
        .catch(() => null);
    }
    expect(h, 'a view transition carried the drop').toBeTruthy();
    if (!h) return;
    expect(h.carried).toBe(true); // plain glass while it is carried
    expect(Math.abs(h.ll - h.rest)).toBeLessThan(1); // already where it belongs on this page
    expect(h.props).toEqual(['transform']); // so the compositor can run the glide alone
    await expect(page.locator('#island [data-lens]')).not.toHaveAttribute('data-carried', '');
  });
});

test.describe('five rooms', () => {
  test('the island lists exactly the five rooms and marks the current one', async ({ page }) => {
    for (const room of ROOMS) {
      await page.goto(room.path);
      const island = page.getByRole('navigation', { name: 'Main' });
      const links = island.locator('a[data-room]');
      await expect(links).toHaveCount(5);
      expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(ROOMS.map((r) => r.path));
      const current = island.locator('a[aria-current="page"]');
      await expect(current).toHaveCount(1);
      await expect(current).toHaveAttribute('data-room', room.key);
      // One drop of glass sits on the current room; the island holds rooms only (no email).
      await expect(island.locator('[data-lens]')).toHaveCount(1);
      await expect(island.locator('.copy, [data-copy]')).toHaveCount(0);
      // Home is always one step away: the island's first item ("./Amogh"), and "~" in the corner.
      await expect(island.getByRole('link', { name: 'Amogh (home)' })).toHaveAttribute('href', '/');
      await expect(page.locator('.tl a.home')).toHaveAttribute('href', '/');
      // The corner is a path to where you are; the name is not repeated there.
      if (room.key !== 'home') await expect(page.locator('.tl')).toContainText(`/${room.key}`);
      await expect(page.locator('.tl')).not.toContainText('Modgekar');
    }
  });

  test('every room asks Dark Reader to leave its dark design alone', async ({ page }) => {
    for (const room of ROOMS) {
      await page.goto(room.path);
      await expect(page.locator('head meta[name="darkreader-lock"]')).toHaveCount(1);
    }
  });

  test('every room loads directly and survives a refresh; nothing else is published', async ({ page, request }) => {
    for (const room of ROOMS) {
      expect((await page.goto(room.path))?.status(), room.path).toBe(200);
      expect((await page.reload())?.status(), `${room.path} reloaded`).toBe(200);
    }
    for (const gone of ['/writing/', '/projects/red-blue-nim/', '/photos/fixture-01/', '/research/waam-decision-support/', '/uses/', '/now/']) {
      expect((await request.get(gone)).status(), gone).toBe(404);
    }
  });

  test('the sitemap lists the five rooms and nothing else', async ({ request }) => {
    const index = await (await request.get('/sitemap-index.xml')).text();
    const sitemaps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
    const locs: string[] = [];
    for (const path of sitemaps) {
      const xml = await (await request.get(path)).text();
      locs.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname));
    }
    expect(locs.sort()).toEqual(ROOMS.map((r) => r.path).sort());
  });

  test('moving between rooms keeps history: Back and Forward work', async ({ page }) => {
    await page.goto('/');
    const island = page.getByRole('navigation', { name: 'Main' });
    await island.getByRole('link', { name: 'Projects', exact: true }).click();
    await expect(page).toHaveURL(/\/projects\/$/);
    await island.getByRole('link', { name: 'Photos', exact: true }).click();
    await expect(page).toHaveURL(/\/photos\/$/);
    await expect(island.locator('a[aria-current="page"]')).toHaveAttribute('data-room', 'photos');
    await page.goBack();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(island.locator('a[aria-current="page"]')).toHaveAttribute('data-room', 'projects');
    await page.goForward();
    await expect(page).toHaveURL(/\/photos\/$/);
  });

  test('unknown addresses get the not-found page, with a suggestion', async ({ page }) => {
    const response = await page.goto('/projetcs/');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not found');
    await expect(page.locator('[data-suggestion-link]')).toHaveAttribute('href', '/projects/');
    await expect(page.locator('[data-suggestion]')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  });

  test('the skip link moves focus to the main content', async ({ page }) => {
    await page.goto('/projects/');
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip-link')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('external links only point at verified destinations, and open in a new tab', async ({ page }) => {
    // The universities' catalogs are where About's course descriptions come from.
    const allowed = ['github.com', 'www.linkedin.com', 'catalog.uta.edu', 'catalog.northeastern.edu'];
    for (const room of ROOMS) {
      await page.goto(room.path);
      const links = await page.locator('a[href^="http"]').evaluateAll((as) =>
        (as as HTMLAnchorElement[]).map((a) => ({ href: a.href, target: a.target, rel: a.rel })),
      );
      for (const link of links) {
        expect(allowed, `${room.path}: ${link.href}`).toContain(new URL(link.href).hostname);
        expect(link.target, `${room.path}: ${link.href}`).toBe('_blank');
        expect(link.rel, `${room.path}: ${link.href}`).toContain('noopener');
      }
    }
  });

  test('a firm sideways swipe on a touchpad moves to the next room', async ({ page }) => {
    await page.goto('/projects/');
    await page.mouse.move(700, 450);
    // A firm flick, delivered as one movement so a busy machine cannot slow it down. (A single
    // tilt of a mouse wheel, about 120, is not enough on its own.)
    await page.mouse.wheel(240, 0);
    await expect(page).toHaveURL(/\/research\/$/);
    await expect(page.getByRole('navigation', { name: 'Main' }).locator('a[aria-current="page"]')).toHaveAttribute('data-room', 'research');
    // Back still works as for any navigation.
    await page.goBack();
    await expect(page).toHaveURL(/\/projects\/$/);
  });

  test('swiping past the last room goes nowhere', async ({ page }) => {
    await page.goto('/about/');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(240, 0);
    await page.waitForTimeout(600);
    await expect(page).toHaveURL(/\/about\/$/);
  });

  test('gentle or diagonal scrolling never changes room', async ({ page }) => {
    await page.goto('/projects/');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(120, 0); // one tilt of a mouse wheel
    await page.waitForTimeout(400);
    for (let i = 0; i < 4; i++) await page.mouse.wheel(30, 60);
    await page.waitForTimeout(600);
    await expect(page).toHaveURL(/\/projects\/$/);
  });
});

test.describe('the island', () => {
  test('is glass without a border, and the glint on its drop faces the pointer', async ({ page }) => {
    await page.goto('/projects/');
    const island = page.locator('[data-island]');
    const lens = page.locator('[data-lens]');
    await expect(lens).toHaveAttribute('data-ready', '');
    // No rim lines: no inset rings, no outer ring, no drawn border.
    const look = await island.evaluate((el) => ({
      shadow: getComputedStyle(el).boxShadow,
      before: getComputedStyle(el, '::before').content,
      border: getComputedStyle(el).borderTopWidth,
    }));
    expect(look.shadow).not.toContain('inset');
    expect(look.shadow.match(/rgba?\(/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(look.before).toBe('none');
    expect(look.border).toBe('0px');
    const glint = () => lens.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--gx')));
    const box = (await lens.boundingBox())!;
    await page.mouse.move(box.x - 300, box.y + box.height / 2);
    await expect.poll(glint).toBeLessThan(15);
    await page.mouse.move(box.x + box.width + 300, box.y + box.height / 2);
    await expect.poll(glint).toBeGreaterThan(85);
  });

  test('pressed, the drop lifts and swells; let go, it settles back', async ({ page }) => {
    await page.goto('/projects/');
    const lens = page.locator('[data-lens]');
    await expect(lens).toHaveAttribute('data-ready', '');
    const lift = () => lens.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--lift')) || 1);
    const box = (await lens.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect.poll(lift).toBeGreaterThan(1.12);
    await page.mouse.up();
    await expect.poll(lift, { timeout: 4000 }).toBeLessThan(1.005);
    await expect(page).toHaveURL(/\/projects\/$/);
  });
});

test.describe('layout', () => {
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [...ROOMS.map((r) => r.path), ...STATES]) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }

  test('headings outrank the text beneath them', async ({ page }) => {
    await page.goto('/projects/');
    const size = (sel: string) => page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const h1 = await size('h1');
    const h2 = await size('h2.group-head');
    const entry = await size('.row .t');
    expect(h1).toBeGreaterThan(h2);
    expect(h2).toBeGreaterThan(entry);
  });

  test('custom text selection colours are applied', async ({ page }) => {
    await page.goto('/');
    const selection = await page.evaluate(() => {
      for (const sheet of document.styleSheets) {
        for (const rule of sheet.cssRules) if (rule.cssText.startsWith('::selection')) return rule.cssText;
      }
      return null;
    });
    expect(selection).toContain('background');
  });
});

test.describe('motion', () => {
  test('nothing animates while idle', async ({ page }) => {
    test.setTimeout(90_000);
    const running = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.playState === 'running')
          .map((a) => (a as CSSAnimation).animationName || a.id || 'animation'),
      );
    for (const room of ROOMS) {
      await page.goto(room.path);
      await page.mouse.move(5, 5);
      // Arrivals finish (the longest, the research pulse, ends ~3.7 s in)...
      await expect.poll(running, { timeout: 10_000, message: room.path }).toEqual([]);
      // ...and nothing starts again on its own.
      await page.waitForTimeout(2000);
      expect(await running(), room.path).toEqual([]);
    }
  });

  test('reduced motion: no reveals, no camera, perspective changes are instant', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/projects/');
    await expect(page.locator('html')).not.toHaveClass(/decode-pending/);
    expect(await page.locator('.decode-fx').count()).toBe(0);
    await page.goto('/');
    expect(await page.locator('.name .ch').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
    await page.goto('/photos/');
    // No close-up and no drifting: the wall scrolls with the page.
    await expect(page.locator('[data-photos]')).toHaveAttribute('data-still', '');
    await expect(page.locator('.hero')).toHaveCount(0);
    await expect(page.locator('[data-photos]')).toHaveAttribute('data-mode', 'wall');
    await context.close();
  });
});

test.describe('swiping on a phone @mobile', () => {
  test('a firm swipe with a finger moves between rooms', async ({ page }) => {
    await page.goto('/research/');
    // The flick is timed, so it waits for the page to be idle: in a cold browser the first room of
    // a visit spends a moment drawing the island's glass, and a finger held up by that would be
    // too slow to count as firm.
    await page.evaluate(() => new Promise((done) => requestIdleCallback(() => done(null), { timeout: 4000 })));
    await page.waitForTimeout(400);
    const cdp = await page.context().newCDPSession(page);
    const y = 300;
    // A quick flick: few events, so the gesture stays fast even on a busy machine.
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 330, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 230, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 120, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page).toHaveURL(/\/photos\/$/);
  });
});
