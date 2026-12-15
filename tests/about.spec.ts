import { expect, test, type Page } from '@playwright/test';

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

test.describe('about: coursework', () => {
  const sheet = (page: Page, id: string) => page.locator(`[data-cw-sheet="${id}"]`);
  const course = (page: Page, id: string, c: string) => sheet(page, id).locator(`details.course[data-course="${c}"]`);
  const openUta = async (page: Page) => {
    await page.goto('/about/');
    await page.locator('.span[data-entry="uta"]').click();
    await expect(page.locator('[data-entry-panel="uta"]')).toBeVisible();
  };

  test('the UTA entry lists its qualifications, each with its number of courses', async ({ page }) => {
    await openUta(page);
    const rows = page.locator('[data-entry-panel="uta"] [data-coursework]');
    await expect(rows).toHaveCount(4);
    const seen = await rows.evaluateAll((els) =>
      els.map((el) => ['.q-kind', '.q-name', '.q-count'].map((s) => el.querySelector(s)!.textContent!.trim()).join(' / ')),
    );
    expect(seen).toEqual([
      'Honors Bachelor of Science / Computer Science / 41 courses',
      'Second major / Physics / 12 courses',
      'Minor / Mathematics / 5 courses',
      'Undergraduate certificate / Fundamentals of Artificial Intelligence / 4 courses',
    ]);
    for (const row of await rows.all()) {
      const id = (await row.getAttribute('data-coursework'))!;
      await expect(sheet(page, id).locator('details.course')).toHaveCount(Number((await row.textContent())!.match(/(\d+) courses/)![1]));
    }
  });

  test('a qualification opens its sheet; Escape, outside, the close button and Back close it', async ({ page }) => {
    await openUta(page);
    const row = page.locator('[data-coursework="uta-computer-science"]');
    const cs = sheet(page, 'uta-computer-science');
    const closers: Array<[string, () => Promise<unknown>]> = [
      ['Escape', () => page.keyboard.press('Escape')],
      ['outside', () => page.mouse.click(8, 450)],
      ['the close button', () => cs.locator('.close').click()],
      ['Back', () => page.goBack()],
    ];
    for (const [how, closeIt] of closers) {
      await row.click();
      await expect(cs, how).toBeVisible();
      await expect(page).toHaveURL(/\/about\/#uta-computer-science$/);
      await expect(page.locator('[data-path-state]')).toHaveText('/uta/computer-science');
      expect(await page.title()).toMatch(/^Computer Science · About/);
      await expect(cs.locator('.close-hint')).toContainText('click outside');
      expect(await page.locator('[data-about]').evaluate((el) => (el as HTMLElement).inert), how).toBe(true);
      await page.waitForTimeout(800);
      await closeIt();
      await expect(cs, how).toBeHidden();
      expect(await page.locator('[data-about]').evaluate((el) => (el as HTMLElement).inert), how).toBe(false);
      await expect(page).toHaveURL(/\/about\/$/);
      await expect(page.locator('[data-path-state]')).toHaveText('');
      await expect(row, how).toBeFocused();
    }
  });

  test('a course opens to its catalog description, and then to its grade', async ({ page }) => {
    await page.goto('/about/#uta-computer-science');
    const os = course(page, 'uta-computer-science', 'operating-systems');
    const grade = os.locator('[data-grade-value]');
    await expect(os.locator('.c-desc')).toBeHidden();
    await os.locator('> summary').click();
    await expect(os.locator('.c-desc')).toContainText('Functions and components of an operating system');
    await expect(page.locator('[data-path-state]')).toHaveText('/uta/computer-science/operating-systems');
    await expect(grade).toBeHidden();
    await os.locator('details.grade > summary').click();
    await expect(grade).toBeVisible();
    await expect(grade).toHaveText(/A\s*Spring 2024/);

    // One course at a time: opening another closes the first (and hides its grade).
    const db = course(page, 'uta-computer-science', 'database-systems-and-file-structures');
    await db.locator('> summary').click();
    await expect(db.locator('.c-desc')).toBeVisible();
    await expect(os).not.toHaveAttribute('open', '');
    await expect(page.locator('[data-path-state]')).toHaveText('/uta/computer-science/database-systems-and-file-structures');

    // A sheet opens fresh.
    await page.keyboard.press('Escape');
    await page.locator('[data-coursework="uta-computer-science"]').click();
    await expect(sheet(page, 'uta-computer-science').locator('details.course[open]')).toHaveCount(0);
  });

  test('a course counted by two qualifications says so in both', async ({ page }) => {
    await page.goto('/about/#uta-computer-science');
    await expect(course(page, 'uta-computer-science', 'calculus-i').locator('.c-also')).toHaveText(/Also\s*counts toward\s*· Mathematics/);
    await expect(course(page, 'uta-computer-science', 'general-technical-physics-i').locator('.c-also')).toHaveText(/· Physics$/);
    await expect(course(page, 'uta-computer-science', 'operating-systems').locator('.c-also')).toHaveCount(0);
    for (const id of ['uta-mathematics', 'uta-artificial-intelligence']) {
      for (const also of await sheet(page, id).locator('details.course:not([data-course="discrete-mathematics"]) .c-also').all()) {
        await expect(also).toHaveText(/· Computer Science$/);
      }
    }
    await expect(sheet(page, 'uta-artificial-intelligence').locator('.c-also')).toHaveCount(4);
  });

  test('a transferred course has no grade, and Honors credit is noted', async ({ page }) => {
    await page.goto('/about/#uta-mathematics');
    const calc = course(page, 'uta-mathematics', 'calculus-iii');
    await calc.locator('> summary').click();
    await calc.locator('details.grade > summary').click();
    await expect(calc.locator('[data-grade-value]')).toHaveText('Transfer credit');
    await page.keyboard.press('Escape');

    await page.locator('[data-coursework="uta-artificial-intelligence"]').click();
    const ai = course(page, 'uta-artificial-intelligence', 'artificial-intelligence');
    await ai.locator('> summary').click();
    await ai.locator('details.grade > summary').click();
    await expect(ai.locator('[data-grade-value]')).toHaveText(/B\s*Fall 2025 · Honors credit/);
  });

  test("arriving at a sheet's address opens it over its entry; Back stays on About", async ({ page }) => {
    await page.goto('/about/#uta-physics');
    await expect(sheet(page, 'uta-physics')).toBeVisible();
    await expect(page.locator('.span[data-entry="uta"]')).toHaveAttribute('aria-pressed', 'true');
    await page.goBack();
    await expect(sheet(page, 'uta-physics')).toBeHidden();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.locator('[data-coursework="uta-physics"]')).toBeVisible();
  });

  test('no course codes anywhere in the page', async ({ request }) => {
    const html = await (await request.get('/about/')).text();
    expect(html.match(/\b(CSE|MATH|PHYS|IE|ENGL|COMS|HIST|POLS|MUSI|UNIV|HONR|CHEM|MAE|GOVT|BIOL)[ -]?\d{4}\b/g)).toBeNull();
  });

  test('without JavaScript a sheet opens by its address and its courses still open', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/about/#uta-physics');
    const physics = sheet(page, 'uta-physics');
    await expect(physics).toBeVisible();
    const qm = physics.locator('details.course[data-course="introduction-to-quantum-mechanics"]');
    await qm.locator('> summary').click();
    await expect(qm.locator('.c-desc')).toContainText('Schrodinger equation');
    await qm.locator('details.grade > summary').click();
    await expect(qm.locator('[data-grade-value]')).toHaveText(/A\s*Fall 2025/);
    await context.close();
  });
});

test.describe('about: coursework on a phone @mobile', () => {
  test('a sheet fills the screen, its courses open, and it closes', async ({ page }) => {
    await page.goto('/about/');
    const entry = page.locator('[data-entry-panel="uta"]');
    await entry.locator('summary').first().click();
    await entry.locator('[data-coursework="uta-physics"]').click();
    const physics = page.locator('[data-cw-sheet="uta-physics"]');
    await expect(physics).toBeVisible();
    const box = (await physics.boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(await physics.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    const em = physics.locator('details.course[data-course="intermediate-electricity-and-magnetism"]');
    await em.locator('> summary').click();
    await expect(em.locator('.c-desc')).toBeVisible();
    await physics.locator('.close').click();
    await expect(physics).toBeHidden();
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
