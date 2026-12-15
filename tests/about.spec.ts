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

  test('the chronology is professional and educational: study, research and work, and the UTA honours', async ({ page }) => {
    await page.goto('/about/');
    expect((await page.locator('.track-name').allTextContents()).map((t) => t.trim()).sort()).toEqual(['Research', 'Study', 'Work']);
    await expect(page.locator('.chronology')).not.toContainText(/community|guild/i);
    await page.locator('.span[data-entry="uta"]').click();
    const details = page.locator('[data-entry-panel="uta"] .entry-details');
    await expect(details).toContainText("On the Dean's List for six semesters in a row, from fall 2023 to spring 2026.");
    await expect(details).toContainText('A member of Tau Beta Pi, the engineering honor society.');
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

test.describe('about: the chronology by track', () => {
  test('a row opens like a drawer under the pointer: each span shows its role, and its name an arrow', async ({ page }) => {
    await page.goto('/about/');
    const study = page.locator('.track[data-track="study"]');
    const notes = study.locator('.span-note');
    await expect(notes.first()).toHaveCSS('opacity', '0');
    await study.scrollIntoViewIfNeeded();
    const closed = (await study.boundingBox())!.height;
    const box = (await study.boundingBox())!;
    await page.mouse.move(box.x + box.width - 40, box.y + 12);
    await expect.poll(async () => (await study.boundingBox())!.height).toBeGreaterThan(closed + 20);
    await expect(notes.first()).toHaveCSS('opacity', '1');
    expect((await notes.allTextContents()).map((t) => t.trim())).toEqual(['Honors BS Computer Science and Physics', 'MS Computer Science']);
    await expect(study.locator('.track-go')).toHaveCSS('opacity', '1');
    // The other rows stay closed.
    await expect(page.locator('.track[data-track="work"] .span-note').first()).toHaveCSS('opacity', '0');
  });

  test('a track opens in the lens over the page: the drum starts with it, the page behind recedes out of reach', async ({ page }) => {
    await page.goto('/about/');
    const name = page.locator('.track-name[data-open-track="research"]');
    await name.click();
    const lens = page.locator('[data-chrono-lens]');
    await expect(lens).toBeVisible();
    await expect(page).toHaveURL(/\/about\/\?track=research$/);
    await expect(name).toHaveAttribute('aria-expanded', 'true');
    // The track pressed first, then the others, then the way back.
    expect(await lens.locator('[data-drum-slot]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.drumSlot))).toEqual(['research', 'study', 'work', 'about']);
    await expect(lens.locator('[data-drum-slot="research"]')).toHaveAttribute('data-front', '');
    await expect(page.locator('[data-about]')).toHaveJSProperty('inert', true);
    await expect(page.locator('[data-path-state]')).toHaveText('/research');
    await expect(lens.locator('[data-lens-page="research"]')).toBeVisible();
    await expect(lens.locator('[data-lens-next-name]')).toHaveText('Study');
  });

  test('scrolling reads through every track in turn, then lets go back to About', async ({ page }) => {
    await page.goto('/about/');
    await page.locator('.track-name[data-open-track="study"]').click();
    const lens = page.locator('[data-chrono-lens]');
    await expect(lens).toBeVisible();
    await page.mouse.move(700, 450);
    const seen = new Set<string>([new URL(page.url()).search]);
    for (let i = 0; i < 60 && (await lens.isVisible()); i++) {
      await page.mouse.wheel(0, 220);
      await page.waitForTimeout(220);
      seen.add(new URL(page.url()).search);
    }
    await expect(lens).toBeHidden();
    expect([...seen]).toEqual(expect.arrayContaining(['?track=study', '?track=work', '?track=research']));
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.locator('[data-about]')).toHaveJSProperty('inert', false);
    expect(await page.evaluate(() => document.documentElement.classList.contains('lens-open'))).toBe(false);
  });

  test("each entry's bar is its progress: an end mark and the end date when it has ended, now on what is under way", async ({ page }) => {
    await page.goto('/about/?track=study');
    const lens = page.locator('[data-chrono-lens]');
    const uta = lens.locator('[data-lens-page="study"] [data-beat]').first();
    const neu = lens.locator('[data-lens-page="study"] [data-beat]').nth(1);
    await expect(uta).toHaveAttribute('data-ended', '');
    await expect(uta.locator('.beat-start')).toHaveText('Aug 2022');
    await expect(uta.locator('.beat-end')).toHaveText('May 2026');
    await expect(uta.locator('.beat-cap')).toBeVisible();
    await expect(uta.locator('.beat-now')).toBeHidden();
    // The cap sits level with the end date.
    const [cap, end] = await Promise.all([uta.locator('.beat-cap').boundingBox(), uta.locator('.beat-end').boundingBox()]);
    expect(Math.abs(cap!.y + cap!.height / 2 - (end!.y + end!.height / 2))).toBeLessThan(14);
    expect(await uta.locator('.beat-fill').evaluate((el) => el.getBoundingClientRect().height / el.parentElement!.getBoundingClientRect().height)).toBeGreaterThan(0.98);
    await expect(neu).not.toHaveAttribute('data-ended', '');
    await expect(neu.locator('.beat-now')).toBeVisible();
    await expect(neu.locator('.beat-now')).toContainText('now');
    await expect(neu.locator('.beat-end')).toContainText('May 2028');
  });

  test('the close ring, the dark around the frame, Escape and Back each close it; focus returns to the name', async ({ page }) => {
    await page.goto('/about/');
    const name = page.locator('.track-name[data-open-track="work"]');
    const lens = page.locator('[data-chrono-lens]');
    await name.click();
    await expect(lens).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(lens).toBeHidden();
    await expect(name).toBeFocused();
    await expect(page).toHaveURL(/\/about\/$/);

    await name.click();
    await expect(lens).toBeVisible();
    await lens.locator('[data-lens-close]').click();
    await expect(lens).toBeHidden();

    await name.click();
    await expect(lens).toBeVisible();
    await page.mouse.click(12, 450); // the dark at the edge, outside the frame
    await expect(lens).toBeHidden();

    await name.click();
    await expect(lens).toBeVisible();
    await page.goBack();
    await expect(lens).toBeHidden();
    await expect(page).toHaveURL(/\/about\/$/);
  });

  test('a name on the drum goes to that track; the way back closes the lens', async ({ page }) => {
    await page.goto('/about/?track=study');
    const lens = page.locator('[data-chrono-lens]');
    await expect(lens).toBeVisible();
    await lens.locator('[data-lens-go="work"]').click();
    await expect(lens.locator('[data-drum-slot="work"]')).toHaveAttribute('data-front', '', { timeout: 4000 });
    await expect(page).toHaveURL(/\?track=work$/);
    // From the last track, the way back is the next name on the drum.
    await lens.locator('[data-lens-go="research"]').click();
    await expect(page).toHaveURL(/\?track=research$/, { timeout: 6000 });
    await lens.locator('[data-lens-go="about"]').click();
    await expect(lens).toBeHidden({ timeout: 6000 });
  });
});

test.describe('about: the colophon', () => {
  test('credits the idea and how it was built, and links the source', async ({ page }) => {
    await page.goto('/about/');
    const colophon = page.locator('.colophon');
    await expect(colophon).toContainText('Entirely my idea and my design');
    await expect(colophon).toContainText('Claude Code');
    await expect(colophon).toContainText('ChatGPT');
    await expect(colophon).not.toContainText('cookies');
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
      'Honors Bachelor of Science / Computer Science / 31 courses',
      'Second major / Physics / 12 courses',
      'Minor / Mathematics / 6 courses',
      'Undergraduate certificate / Fundamentals of Artificial Intelligence / 4 courses',
    ]);
    // The count is what a visitor sees: the folded university core is not part of it.
    for (const row of await rows.all()) {
      const id = (await row.getAttribute('data-coursework'))!;
      const shown = await sheet(page, id).evaluate((el) => [...el.querySelectorAll('details.course')].filter((c) => !c.closest('details.fold')).length);
      expect(shown, id).toBe(Number((await row.textContent())!.match(/(\d+) courses/)![1]));
    }
  });

  test('the university core waits, closed, at the end of the sheet', async ({ page }) => {
    await page.goto('/about/#uta-computer-science');
    const cs = sheet(page, 'uta-computer-science');
    const fold = cs.locator('details.fold');
    await expect(fold).toHaveCount(1);
    await expect(fold).not.toHaveAttribute('open', '');
    await expect(fold.locator('> summary')).toHaveText(/University core · 10/);
    expect(await fold.evaluate((el) => el === el.closest('.column')!.lastElementChild && el.closest('.column') === el.closest('.columns')!.lastElementChild)).toBe(true);
    await expect(cs.locator('.sheet-summary')).toHaveCount(0);
    const music = course(page, 'uta-computer-science', 'music-appreciation');
    await expect(music).toBeHidden();
    await fold.locator('> summary').click();
    await expect(music).toBeVisible();

    // A course opened at the bottom of the sheet, and then its grade, come fully into view.
    await music.locator('> summary').click();
    await music.locator('details.grade > summary').click();
    await expect(music.locator('[data-grade-value]')).toHaveText(/A\s*Fall 2023/);
    await expect
      .poll(async () => {
        const [c, s] = await Promise.all([music.boundingBox(), cs.boundingBox()]);
        return c!.y >= s!.y && c!.y + c!.height <= s!.y + s!.height;
      })
      .toBe(true);
  });

  test('Northeastern: courses under way and ahead show their state, never a grade', async ({ page }) => {
    await page.goto('/about/');
    await page.locator('.span[data-entry="northeastern"]').click();
    const row = page.locator('[data-entry-panel="northeastern"] [data-coursework]');
    await expect(row).toHaveCount(1);
    expect(await row.evaluate((el) => ['.q-kind', '.q-name', '.q-count'].map((s) => el.querySelector(s)!.textContent!.trim()).join(' / '))).toBe(
      'Master of Science / Computer Science / 4 courses',
    );
    await row.click();
    const neu = sheet(page, 'northeastern-computer-science');
    await expect(neu).toBeVisible();
    await expect(neu.locator('.group-name')).toHaveText([/Core · 2/, /Breadth · 2/]);
    await expect(neu.locator('details.grade')).toHaveCount(0);
    const expected: Array<[string, string, string]> = [
      ['programming-design-paradigm', 'in-progress', 'In progress · Fall 2026'],
      ['computer-systems', 'in-progress', 'In progress · Fall 2026'],
      ['algorithms', 'enrolled', 'Enrolled · Spring 2027'],
      ['machine-learning', 'enrolled', 'Enrolled · Spring 2027'],
    ];
    for (const [id, status, line] of expected) {
      const c = course(page, 'northeastern-computer-science', id);
      await expect(c).toHaveAttribute('data-status', status);
      await c.locator('> summary').click();
      await expect(c.locator('.c-when')).toHaveText(line);
    }
  });

  test('no Latin honours, no honors research, no GPA', async ({ request }) => {
    const html = await (await request.get('/about/')).text();
    expect(html).not.toMatch(/cum laude/i);
    expect(html).not.toMatch(/honors independent research/i);
    expect(html).not.toMatch(/\bGPA\b|grade point/i);
  });

  test('a qualification opens its sheet; Escape, outside, the close button and Back close it', async ({ page }) => {
    await openUta(page);
    const row = page.locator('[data-entry-panel="uta"] [data-coursework="uta-computer-science"]');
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
      await expect(cs.locator('.close')).toBeVisible();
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
    await page.locator('[data-entry-panel="uta"] [data-coursework="uta-computer-science"]').click();
    await expect(sheet(page, 'uta-computer-science').locator('details.course[open]')).toHaveCount(0);
  });

  test('a course counted by two qualifications is simply listed in both', async ({ page }) => {
    await page.goto('/about/#uta-computer-science');
    for (const [c, sheets] of [
      ['calculus-i', ['uta-computer-science', 'uta-mathematics']],
      ['general-technical-physics-i', ['uta-computer-science', 'uta-physics']],
      ['fundamentals-of-machine-learning', ['uta-computer-science', 'uta-artificial-intelligence']],
    ] as const) {
      for (const id of sheets) await expect(course(page, id, c), `${c} in ${id}`).toHaveCount(1);
    }
    // No note says so: a course row is its point, its name and its chevron.
    for (const summary of await sheet(page, 'uta-computer-science').locator('details.course > summary').all()) {
      expect(await summary.evaluate((el) => [...el.children].map((c) => c.className.split(' ')[0]))).toEqual(['dot', 'c-name', 'c-icon']);
    }
  });

  test('a transferred course has no grade, only its term, and Honors credit is noted', async ({ page }) => {
    await page.goto('/about/#uta-mathematics');
    const transferred: Array<[string, string]> = [
      ['calculus-iii', 'Summer 2025'],
      ['differential-equations', 'Spring 2025'],
    ];
    for (const [id, term] of transferred) {
      const c = course(page, 'uta-mathematics', id);
      await c.locator('> summary').click();
      await c.locator('details.grade > summary').click();
      await expect(c.locator('[data-grade-value]')).toHaveText(`Transfer credit · ${term}`);
    }
    await page.keyboard.press('Escape');

    await page.locator('[data-entry-panel="uta"] [data-coursework="uta-computer-science"]').click();
    const cs = sheet(page, 'uta-computer-science');
    await cs.locator('details.fold > summary').click();
    const history = course(page, 'uta-computer-science', 'history-of-the-united-states-1865-to-present');
    await expect(history.locator('.c-name')).toHaveText('History of the United States, 1865 to Present');
    await history.locator('> summary').click();
    await history.locator('details.grade > summary').click();
    await expect(history.locator('[data-grade-value]')).toHaveText('Transfer credit · Summer 2025');
    await page.keyboard.press('Escape');

    await page.locator('[data-entry-panel="uta"] [data-coursework="uta-artificial-intelligence"]').click();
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
    await expect(page.locator('[data-entry-panel="uta"] [data-coursework="uta-physics"]')).toBeVisible();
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
    await page.locator('.track-row[data-open-track="study"]').click();
    const study = page.locator('[data-lens-page="study"]');
    await expect(study).toBeVisible();
    await study.locator('[data-coursework="uta-physics"]').click();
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
  test('nothing is told before it is asked for: the background and interests are folded, the chronology is three rows', async ({ page }) => {
    await page.goto('/about/');
    await expect(page.locator('.axis')).toBeHidden();
    await expect(page.locator('[data-entry-panel]').first()).toBeHidden();
    const folds = page.locator('[data-intro-fold]');
    await expect(folds).toHaveCount(2);
    for (const fold of await folds.all()) {
      await expect(fold).not.toHaveAttribute('open', '');
      await expect(fold.locator('> summary')).toBeVisible();
    }
    await expect(page.locator('.prose')).toBeHidden();
    await folds.first().locator('> summary').click();
    await expect(page.locator('.prose')).toBeVisible();
    const rows = page.locator('.track-row');
    expect((await rows.locator('.tr-name').allTextContents()).map((t) => t.trim())).toEqual(['Study', 'Work', 'Research']);
  });

  test('a track row opens the lens; a swipe reads on to the next track, and the last lets go', async ({ page }) => {
    await page.goto('/about/');
    await page.locator('.track-row[data-open-track="work"]').click();
    const lens = page.locator('[data-chrono-lens]');
    await expect(lens).toBeVisible();
    await expect(page).toHaveURL(/\?track=work$/);
    const cdp = await page.context().newCDPSession(page);
    const swipe = async () => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 650 }] });
      for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 650 - i * 40 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(900);
    };
    const seen = new Set<string>([new URL(page.url()).search]);
    for (let i = 0; i < 20 && (await lens.isVisible()); i++) {
      await swipe();
      seen.add(new URL(page.url()).search);
    }
    await expect(lens).toBeHidden();
    expect([...seen]).toEqual(expect.arrayContaining(['?track=work', '?track=research', '?track=study']));
    await expect(page.locator('.track-row[data-open-track="work"]')).toBeVisible();
  });
});
