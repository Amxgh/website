import { expect, test } from '@playwright/test';

const row = (id: string) => `.row[data-project="${id}"]`;

test.describe('projects', () => {
  test('the index is grouped by area and every project is numbered', async ({ page }) => {
    await page.goto('/projects/');
    await expect(page.locator('h2.group-head')).toHaveCount(4);
    const rows = page.locator('.row[data-project]');
    expect(await rows.count()).toBeGreaterThanOrEqual(10);
    const numbers = await rows.locator('.n').allTextContents();
    expect(numbers).toEqual(numbers.map((_, i) => String(i + 1).padStart(2, '0')));
  });

  test('the reveal plays once per visit, and the real text is there throughout', async ({ page }) => {
    await page.goto('/projects/', { waitUntil: 'commit' });
    await page.waitForFunction(() => document.querySelector('.decode-fx'), null, { timeout: 3000 });
    // The overlay is decoration (aria-hidden); the real title is in the DOM the whole time.
    await expect(page.locator(`${row('linux-checkpoint-restart')} .t`)).toContainText('Transparent checkpoint-restart for Linux');
    await expect(page.locator('.decode-fx')).toHaveCount(0, { timeout: 4000 });
    await page.goto('/');
    await page.goto('/projects/');
    await expect(page.locator('html')).not.toHaveClass(/decode-pending/);
    expect(await page.locator('.decode-fx').count()).toBe(0);
  });

  test('pointing at a project previews it in the loupe', async ({ page }) => {
    await page.goto('/projects/');
    await page.locator(row('sift-and-hog')).hover();
    await expect(page.locator('[data-preview="sift-and-hog"]')).toBeVisible();
    await expect(page.locator('[data-preview]:visible')).toHaveCount(1);
  });

  test('a project opens in place at its own address, and closes back to the list', async ({ page }) => {
    await page.goto('/projects/');
    await page.locator(row('unix-shell')).click();
    const sheet = page.locator('.sheet#unix-shell');
    await expect(sheet).toBeVisible();
    await expect(page).toHaveURL(/\/projects\/#unix-shell$/);
    await expect(page).toHaveTitle(/^A Unix shell in C · Projects/);
    await expect(sheet).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(page.locator(row('unix-shell'))).toBeFocused();
  });

  test('Back closes an open project; Forward reopens it', async ({ page }) => {
    await page.goto('/projects/');
    await page.locator(row('riscv-collatz')).click();
    await expect(page.locator('#riscv-collatz')).toBeVisible();
    await page.goBack();
    await expect(page.locator('#riscv-collatz')).toBeHidden();
    await expect(page).toHaveURL(/\/projects\/$/);
    await page.goForward();
    await expect(page.locator('#riscv-collatz')).toBeVisible();
  });

  test('a shared address opens the project directly; closing leaves the list', async ({ page }) => {
    await page.goto('/projects/#transfer-learning');
    await expect(page.locator('#transfer-learning')).toBeVisible();
    await page.locator('#transfer-learning [data-close]').click();
    await expect(page.locator('#transfer-learning')).toBeHidden();
    await expect(page).toHaveURL(/\/projects\/$/);
  });

  test('a sheet has no pager: one project at a time, closed by Escape, the close button or a click outside', async ({ page }) => {
    await page.goto('/projects/');
    await page.locator(row('linux-checkpoint-restart')).click();
    const sheet = page.locator('#linux-checkpoint-restart');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('.pager, [data-pager]')).toHaveCount(0);
    // No instructions: the close button and the pointer over the dark are the cues.
    await expect(sheet.locator('.sheet-close')).toHaveText('');
    await expect(sheet.locator('.close')).toBeVisible();
    await expect(page.locator('.scrim')).toHaveCSS('cursor', 'zoom-out');
  });

  test('the loupe is a way in: clicking the preview opens that project', async ({ page }) => {
    await page.goto('/projects/');
    // A row clear of the island (rows near the bottom of the screen sit behind it).
    await page.locator(row('riscv-collatz')).hover();
    await expect(page.locator('[data-preview="riscv-collatz"]')).toBeVisible();
    await page.locator('[data-loupe]').click();
    await expect(page.locator('#riscv-collatz')).toBeVisible();
    await expect(page).toHaveURL(/#riscv-collatz$/);
  });

  test('rows say they can be opened', async ({ page }) => {
    await page.goto('/projects/');
    const first = page.locator('.row[data-project]').first();
    await first.hover();
    await expect(first.locator('.go')).toBeVisible();
    await expect(first).toHaveCSS('cursor', 'pointer');
  });

  test('the ways in are drawn, not written: an arrow on the preview, a grid beside an area', async ({ page }) => {
    await page.goto('/projects/');
    const open = page.locator('[data-preview]:not([hidden]) .p-open');
    await expect(open).toHaveText('');
    await expect(open.locator('svg')).toHaveCount(1);
    const area = page.locator('[data-area]').first();
    await area.hover();
    await expect(area.locator('.area-go')).toHaveText('');
    await expect(area.locator('.area-go svg')).toBeVisible();
  });

  test('only the latest hand lights a heading: the keys on one, the mouse on another, never both', async ({ page }) => {
    await page.goto('/projects/');
    await page.waitForTimeout(1500);
    const lit = () =>
      page.locator('button.area').evaluateAll((areas) =>
        areas.filter((a) => getComputedStyle(a.querySelector('.area-go')!).opacity === '1').map((a) => (a as HTMLElement).dataset.area),
      );
    // The keys reach the first area.
    for (let i = 0; i < 14 && !(await page.evaluate(() => document.activeElement?.classList.contains('area'))); i++) await page.keyboard.press('Tab');
    const first = await page.evaluate(() => (document.activeElement as HTMLElement).dataset.area);
    await expect.poll(lit).toEqual([first]);
    // The mouse on another: that one lights, and the focused one goes quiet but keeps its focus.
    const other = page.locator('button.area').nth(1);
    await other.hover();
    await expect.poll(lit).toEqual([await other.getAttribute('data-area')]);
    expect(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.area)).toBe(first);
    // The keys again, with the mouse still resting there: only where focus goes is lit.
    await page.keyboard.press('Tab');
    await expect.poll(lit).toEqual([]);
    await expect(page.locator('.row:focus .go')).not.toHaveCSS('opacity', '0');
  });

  test('a project pointed at goes quiet when the pointer moves on to a heading', async ({ page }) => {
    await page.goto('/projects/');
    await page.waitForTimeout(1500);
    const row = page.locator('.row').first();
    await row.hover();
    await expect(row).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.locator('button.area').nth(1).hover();
    // The heading lights; the row the loupe still shows does not.
    await expect(row).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(row.locator('.n')).not.toHaveCSS('color', 'rgb(131, 105, 255)');
    const lit = await page.locator('.row').evaluateAll((rows) => rows.filter((r) => getComputedStyle(r).backgroundColor !== 'rgba(0, 0, 0, 0)').length);
    expect(lit).toBe(0);
  });

  test('an area opens as its own view, at its own address, and Escape leaves it', async ({ page }) => {
    await page.goto('/projects/');
    const area = page.locator('button.area[data-area="learning"]');
    await expect(area).toBeEnabled();
    const count = await page.locator('section[data-group="learning"] .row').count();
    await area.click();
    const view = page.locator('[data-area-view="learning"]');
    await expect(view).toBeVisible();
    await expect(page).toHaveURL(/\/projects\/\?area=learning$/);
    await expect(view.locator('a.tile')).toHaveCount(count);
    // A project opens from the area and closes back into it.
    await view.locator('a.tile').first().click();
    await expect(page.locator('.sheet[data-open]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.sheet[data-open]')).toHaveCount(0);
    await expect(view).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(view).toBeHidden();
    await expect(page).toHaveURL(/\/projects\/$/);
  });

  test('an area address opens the area directly', async ({ page }) => {
    await page.goto('/projects/?area=systems');
    await expect(page.locator('[data-area-view="systems"]')).toBeVisible();
  });

  test('deeper detail takes more than one click: the data model sits inside "Look closer"', async ({ page }) => {
    await page.goto('/projects/#miscellaneous-guild-bot');
    const sheet = page.locator('#miscellaneous-guild-bot');
    await expect(sheet).toBeVisible();
    const more = sheet.locator('details.more').filter({ has: page.locator('details.table') });
    await expect(more).toHaveCount(1);
    await expect(more).not.toHaveAttribute('open', '');
    const table = more.locator('details.table').first();
    await expect(table).toBeHidden();
    await more.locator('> summary').click();
    await expect(table).toBeVisible();
    await expect(table.locator('.keys')).toBeHidden();
    await table.locator('> summary').click();
    await expect(table.locator('.keys')).toBeVisible();
  });

  test('"Look closer" draws only what has a shape worth drawing, and keeps it closed until asked', async ({ page }) => {
    await page.goto('/projects/');
    const sheets = await page.locator('[data-sheet]').evaluateAll((els) =>
      els.map((el) => ({
        id: el.id,
        drawings: el.querySelectorAll('details.more .dia').length,
        tools: el.querySelectorAll('details.more .tools').length,
        loose: el.querySelectorAll('.dia:not(details.more .dia), .tools:not(details.more .tools)').length,
        open: el.querySelectorAll('details.more[open]').length,
      })),
    );
    for (const s of sheets) {
      expect(s.loose, s.id).toBe(0);
      expect(s.open, s.id).toBe(0);
    }
    // Concurrent execution (the checkpoint's signal, the shell's fork), a layout in memory, a
    // search tree and image operations; everything simpler stays as words.
    expect(sheets.filter((s) => s.drawings > 0).map((s) => s.id).sort()).toEqual(
      ['image-transformations', 'linux-checkpoint-restart', 'red-blue-nim', 'riscv-collatz', 'unix-shell'],
    );
    expect(sheets.find((s) => s.id === 'riscv-collatz')!.drawings).toBe(1);
    // This website's tools are a framed sheet, not a flowchart.
    expect(sheets.filter((s) => s.tools > 0).map((s) => s.id)).toEqual(['amxgh-com']);
  });

  test('"How it is built" sets each tool beside what it does', async ({ page }) => {
    await page.goto('/projects/#amxgh-com');
    const more = page.locator('#amxgh-com details.more').filter({ hasText: 'How it is built' });
    await more.locator('> summary').click();
    const sheet = more.locator('.tools');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('dt').first()).toHaveText('Astro');
    expect(await sheet.locator('dt').count()).toBe(await sheet.locator('dd').count());
    await expect(sheet.locator('.corner')).toHaveCount(4);
    await expect(more.locator('.flow, .step')).toHaveCount(0);
  });

  test('the life of a checkpoint is two lanes, with the signal crossing from the other one', async ({ page }) => {
    await page.goto('/projects/#linux-checkpoint-restart');
    const more = page.locator('#linux-checkpoint-restart details.more').filter({ hasText: 'The life of a checkpoint' });
    await more.locator('> summary').click();
    const flow = more.getByRole('group', { name: 'The life of a checkpoint' });
    await expect(flow).toBeVisible();
    await expect(flow.locator('.head')).toHaveText(['The program', 'Another shell']);
    await expect(flow.locator('.send.to-left.accent')).toHaveCount(1);
    await expect(flow.locator('.step.accent')).toContainText('kill -12 <PID>');
    // The words are real text, in reading order.
    await expect(flow).toHaveAttribute('role', 'group');
    await expect(flow).toContainText('setcontext');
    // The signal's arrow reaches the step it interrupts, beside it on the same row (once the
    // drawing has drawn itself in).
    await expect
      .poll(() => flow.evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length), { timeout: 4000 })
      .toBe(0);
    const [send, target] = await Promise.all([flow.locator('.send').boundingBox(), flow.locator('.step').filter({ hasText: 'Saves the registers' }).boundingBox()]);
    expect(Math.abs(send!.y + send!.height / 2 - (target!.y + target!.height / 2))).toBeLessThan(2);
  });

  test('a drawing draws itself in when its section opens, again when reopened, then stands still', async ({ page }) => {
    await page.goto('/projects/#linux-checkpoint-restart');
    const more = page.locator('#linux-checkpoint-restart details.more').first();
    await expect(page.locator('#linux-checkpoint-restart')).toBeVisible();
    const running = () =>
      more.evaluate((d) => document.getAnimations().filter((a) => d.contains((a.effect as KeyframeEffect | null)?.target ?? null) && a.playState === 'running').length);
    await more.locator('> summary').click();
    expect(await running()).toBeGreaterThan(5);
    await expect.poll(running, { timeout: 4000 }).toBe(0);
    await more.locator('> summary').click();
    await expect(more).not.toHaveAttribute('open', '');
    await page.waitForTimeout(500);
    await more.locator('> summary').click();
    expect(await running()).toBeGreaterThan(5);
    await expect.poll(running, { timeout: 4000 }).toBe(0);
  });

  test('the scrim closes too', async ({ page }) => {
    await page.goto('/projects/');
    await page.locator(row('unix-shell')).click();
    await expect(page.locator('#unix-shell')).toBeVisible();
    await page.mouse.click(30, 450); // the list behind, left of the sheet
    await expect(page.locator('#unix-shell')).toBeHidden();
  });

  test('modified clicks leave the page alone', async ({ page, context }) => {
    await page.goto('/projects/');
    const opened = context.waitForEvent('page');
    await page.locator(row('unix-shell')).click({ modifiers: ['Control'] });
    const tab = await opened;
    await expect(tab).toHaveURL(/\/projects\/#unix-shell$/);
    await expect(page.locator('#unix-shell')).toBeHidden();
  });

  test('rapid opening and closing ends in one consistent state', async ({ page }) => {
    await page.goto('/projects/');
    for (const id of ['unix-shell', 'riscv-collatz', 'red-blue-nim']) {
      await page.locator(row(id)).click();
      await page.keyboard.press('Escape');
    }
    await page.locator(row('sift-and-hog')).click();
    await expect(page.locator('#sift-and-hog')).toBeVisible();
    await expect(page.locator('.sheet[data-open]')).toHaveCount(1);
    await expect(page).toHaveURL(/#sift-and-hog$/);
  });

  test('without JavaScript, a project address still opens its sheet', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/projects/#unix-shell');
    await expect(page.locator('#unix-shell')).toBeVisible();
    await page.goto('/projects/');
    await expect(page.locator('#unix-shell')).toBeHidden();
    await context.close();
  });
});

test.describe('projects on a phone @mobile', () => {
  test('every drawing fits the screen', async ({ page }) => {
    for (const id of ['linux-checkpoint-restart', 'unix-shell', 'riscv-collatz', 'red-blue-nim', 'image-transformations', 'amxgh-com']) {
      await page.goto('about:blank');
      await page.goto(`/projects/#${id}`);
      const sheet = page.locator(`#${id}`);
      await expect(sheet).toBeVisible();
      for (const d of await sheet.locator('details.more').all()) await d.evaluate((el) => ((el as HTMLDetailsElement).open = true));
      // Measured once the drawings have drawn themselves in.
      await expect.poll(() => sheet.evaluate((el) => document.getAnimations().filter((a) => el.contains((a.effect as KeyframeEffect | null)?.target ?? null)).length)).toBe(0);
      const spill = await sheet.evaluate((el) => {
        const c = el.querySelector('.closer')!.getBoundingClientRect();
        return [...el.querySelectorAll('.dia *, .tools *')].filter((n) => {
          const r = n.getBoundingClientRect();
          return r.width > 0 && (r.left < c.left - 1 || r.right > c.right + 1);
        }).length;
      });
      expect(spill, id).toBe(0);
    }
  });

  test('a project opens as a full sheet and closes', async ({ page }) => {
    await page.goto('/projects/');
    await page.locator(row('unix-shell')).click();
    const sheet = page.locator('#unix-shell');
    await expect(sheet).toBeVisible();
    const box = (await sheet.boundingBox())!;
    expect(box.width).toBeGreaterThan(page.viewportSize()!.width - 40);
    await page.locator('#unix-shell [data-close]').click();
    await expect(sheet).toBeHidden();
  });
});
