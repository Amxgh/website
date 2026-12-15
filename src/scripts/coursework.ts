/**
 * Coursework sheets on the About page (components/about/Coursework.astro).
 * - A qualification's row opens its sheet the way a project opens on Projects: the surface
 *   grows out of the row and the row's name flies into the title, while the page behind
 *   recedes. Back, Escape, the close button and the scrim close it; focus returns to the row.
 * - A course opens to its description, which develops like a print; "Grade" develops the grade.
 *   One course is open at a time in a sheet, and a sheet opens fresh each time. The university
 *   core opens from its fold the same way.
 * - The corner path follows what is open: ~/about/uta/computer-science/operating-systems.
 * - Address: /about/#<entry>-<qualification>, such as #uta-computer-science. Arriving at one
 *   selects that entry in the chronology behind the sheet.
 */
import { returnFocus, usingKeyboard } from './focus';
import { setPathState } from './path';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SOFT_SPRING =
  'linear(0, 0.006, 0.025 1.6%, 0.2 6.4%, 0.56 13.6%, 0.8 19.4%, 0.93 25%, 1.004 31%, 1.026 37%, 1.022 44%, 1.007 55%, 0.999 70%, 1)';
const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
/** The site's develop (global.css): out of a soft, over-exposed blur, through a brief brightness, to sharp. */
const develop = (lift = 6): Keyframe[] => [
  { opacity: 0, filter: 'blur(14px) brightness(1.9)', transform: `translateY(${lift}px) scale(1.012)` },
  { opacity: 1, filter: 'blur(2px) brightness(1.2)', offset: 0.55 },
  { opacity: 1, filter: 'none', transform: 'none' },
];

export function initCoursework() {
  const root = document.querySelector<HTMLElement>('[data-cw-sheets]');
  if (!root) return;
  const sheets = new Map([...root.querySelectorAll<HTMLElement>('[data-cw-sheet]')].map((el) => [el.dataset.cwSheet!, el]));
  const page = document.querySelector<HTMLElement>('[data-about]');
  const baseTitle = document.title;

  let current: string | null = null;
  // Where the latest request is heading (null: closed), so a close asked for mid-opening is kept.
  let target: string | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  const exclusive = (task: () => Promise<void>) => {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  };
  const running = new Set<Animation>();
  const track = (a: Animation) => {
    running.add(a);
    a.finished.catch(() => {}).finally(() => running.delete(a));
    return a;
  };
  // A new action never waits for an old animation: whatever is still moving jumps to its end.
  const settleAll = () => {
    for (const a of [...running]) a.finish();
  };

  // A qualification's row can appear twice (in its entry and in its track's view): the one
  // that is on the page now.
  const rowOf = (id: string) => {
    const rows = [...document.querySelectorAll<HTMLElement>(`[data-coursework="${id}"]`)];
    return rows.find((r) => r.getClientRects().length > 0) ?? rows[0] ?? null;
  };
  const titleOf = (id: string) => sheets.get(id)?.querySelector<HTMLElement>('[data-cw-title]') ?? null;
  const partsOf = (sheet: HTMLElement) => [...sheet.querySelectorAll<HTMLElement>('.sheet-head, .sheet-title em, .sheet-summary, .group, .sheet-foot')];
  const visible = (r: DOMRect) => r.bottom > 0 && r.top < innerHeight && r.width > 0;
  /** The surface as a clip of the sheet: from a source rectangle to the whole sheet. */
  const clipFrom = (sheet: DOMRect, r: DOMRect, radius: number) =>
    `inset(${r.top - sheet.top}px ${sheet.right - r.right}px ${sheet.bottom - r.bottom}px ${r.left - sheet.left}px round ${radius}px)`;
  /** Move `el` (by transform) from where `from` is to where it is now. */
  const flight = (el: HTMLElement, from: DOMRect) => {
    const to = el.getBoundingClientRect();
    return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.height / (to.height || 1)})`;
  };

  /* ── The path in the corner: the sheet, then the course being read ── */
  const updatePath = () => {
    const sheet = current ? sheets.get(current) : null;
    if (!sheet) {
      setPathState(null);
      return;
    }
    const course = sheet.querySelector<HTMLElement>('details.course[open]')?.dataset.course;
    setPathState([...sheet.dataset.path!.split('/'), ...(course ? [course] : [])]);
  };

  const show = (id: string | null) => {
    for (const [key, sheet] of sheets) sheet.toggleAttribute('data-open', key === id);
    // While a sheet is open the page behind it is out of reach (the island is not part of it).
    if (page) page.inert = id !== null;
    current = id;
    document.title = id ? `${titleOf(id)?.textContent?.trim()} · ${baseTitle}` : baseTitle;
    updatePath();
  };

  /** A sheet opens fresh: every course closed, scrolled to the top. */
  const reset = (sheet: HTMLElement) => {
    for (const d of sheet.querySelectorAll<HTMLDetailsElement>('details[open]')) d.open = false;
    sheet.scrollTop = 0;
  };

  const animateOpen = (id: string) => {
    const sheet = sheets.get(id)!;
    const title = titleOf(id)!;
    const row = rowOf(id);
    // The page behind recedes around the middle of the screen.
    if (page) page.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`;
    document.documentElement.classList.add('sheet-open');
    reset(sheet);
    show(id);
    const r0 = row?.getBoundingClientRect();
    if (reduced() || !r0 || !visible(r0)) return Promise.resolve();
    const r1 = sheet.getBoundingClientRect();
    // 1. The surface grows out of the row, like a drop spreading.
    const surface = track(
      sheet.animate([{ clipPath: clipFrom(r1, r0, 10), opacity: 0.6 }, { opacity: 1, offset: 0.35 }, { clipPath: 'inset(0px 0px 0px 0px round 22px)', opacity: 1 }], {
        duration: 760,
        easing: SOFT_SPRING,
      }),
    );
    // 2. The qualification's name flies from the row into the title.
    const t0 = row?.querySelector<HTMLElement>('[data-q-name]')?.getBoundingClientRect();
    if (t0 && visible(t0)) {
      track(
        title.animate([{ transform: flight(title, t0), transformOrigin: '0 0', opacity: 0.85 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], {
          duration: 760,
          easing: SOFT_SPRING,
        }),
      );
    }
    // 3. Everything else develops once the surface has mostly opened.
    partsOf(sheet).forEach((part, i) =>
      track(
        part.animate(
          [
            { opacity: 0, transform: 'translateY(16px)', filter: 'blur(6px)' },
            { opacity: 1, transform: 'none', filter: 'none' },
          ],
          { duration: 560, delay: 200 + i * 55, easing: OUT, fill: 'backwards' },
        ),
      ),
    );
    return surface.finished.catch(() => {});
  };

  const animateClose = (id: string) => {
    const sheet = sheets.get(id)!;
    const title = titleOf(id)!;
    const row = rowOf(id);
    document.documentElement.classList.remove('sheet-open');
    if (page) page.inert = false;
    const done = () => {
      show(null);
      reset(sheet);
      // Clear the held end states so the sheet is whole the next time it opens.
      for (const el of [sheet, title, ...partsOf(sheet)]) for (const a of el.getAnimations()) a.cancel();
    };
    const r0 = row?.getBoundingClientRect();
    if (reduced() || !r0 || !visible(r0)) {
      done();
      return Promise.resolve();
    }
    const r1 = sheet.getBoundingClientRect();
    partsOf(sheet).forEach((part) => track(part.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' })));
    const t0 = row?.querySelector<HTMLElement>('[data-q-name]')?.getBoundingClientRect();
    if (t0 && visible(t0) && sheet.scrollTop < 40) {
      // It lands as the row's own name: it fades out over the last stretch of the flight.
      track(
        title.animate(
          [{ transform: 'none', transformOrigin: '0 0', opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: flight(title, t0), transformOrigin: '0 0', opacity: 0 }],
          { duration: 520, easing: IN_OUT, fill: 'forwards' },
        ),
      );
    } else {
      track(title.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' }));
    }
    const surface = track(
      sheet.animate([{ clipPath: 'inset(0px 0px 0px 0px round 22px)', opacity: 1 }, { clipPath: clipFrom(r1, r0, 10), opacity: 0.4 }], {
        duration: 520,
        easing: IN_OUT,
        fill: 'forwards',
      }),
    );
    return surface.finished.catch(() => {}).then(done);
  };

  // Opened with the keyboard? Then focus comes back to the row with its ring (focus.ts).
  let openedWithKeyboard = usingKeyboard();
  const open = (id: string, { push = true } = {}) => {
    target = id;
    openedWithKeyboard = usingKeyboard();
    settleAll();
    return exclusive(async () => {
      if (!sheets.has(id) || current === id || target !== id) return;
      if (current) show(null);
      if (push) history.pushState({ ...history.state, coursework: id }, '', `#${id}`);
      const opened = animateOpen(id);
      sheets.get(id)!.focus({ preventScroll: true });
      await opened;
    });
  };

  const close = ({ fromHistory = false } = {}) => {
    target = null;
    settleAll();
    return exclusive(async () => {
      const id = current;
      if (!id || target !== null) return;
      // An opened sheet added a history entry: leaving it is "Back" (popstate closes).
      if (!fromHistory && history.state?.coursework) {
        history.back();
        return;
      }
      if (location.hash) history.replaceState({ ...history.state, coursework: null }, '', location.pathname + location.search);
      await animateClose(id);
      returnFocus(rowOf(id), openedWithKeyboard);
    });
  };

  /* ── Courses: the description develops, then the grade ── */
  /** Resolves once a disclosure has finished growing (its height transition ends), or soon. */
  const grown = (el: HTMLElement) =>
    new Promise<void>((resolve) => {
      const done = () => {
        el.removeEventListener('transitionend', onEnd);
        clearTimeout(timer);
        resolve();
      };
      const onEnd = (event: TransitionEvent) => {
        if (event.target === el && event.propertyName === 'block-size') done();
      };
      el.addEventListener('transitionend', onEnd);
      const timer = setTimeout(done, reduced() ? 0 : 900);
    });
  /** Once what just opened has grown, bring all of it into view, keeping its head on screen. */
  const revealInSheet = async (el: HTMLElement, grow: HTMLElement = el) => {
    const sheet = el.closest<HTMLElement>('[data-cw-sheet]');
    if (!sheet) return;
    await grown(grow);
    if (!(el as HTMLDetailsElement).open) return;
    const s = sheet.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const over = r.bottom - (s.bottom - 24);
    const room = r.top - s.top - 24;
    if (over > 0 && room > 0) sheet.scrollBy({ top: Math.min(over, room), behavior: reduced() ? 'instant' : 'smooth' });
  };

  root.addEventListener(
    'toggle',
    (event) => {
      const el = event.target as HTMLDetailsElement;
      if (el.matches('details.course')) {
        updatePath();
        if (!el.open) {
          // A course closed with its grade showing hides the grade again.
          const grade = el.querySelector<HTMLDetailsElement>('details.grade');
          if (grade) grade.open = false;
          return;
        }
        if (!reduced()) track(el.querySelector<HTMLElement>('.c-body')!.animate(develop(), { duration: 620, easing: OUT }));
        revealInSheet(el);
      } else if (el.matches('details.fold') && el.open) {
        const list = el.querySelector<HTMLElement>('.courses');
        if (list && !reduced()) track(list.animate(develop(), { duration: 620, easing: OUT }));
        revealInSheet(el);
      } else if (el.matches('details.grade') && el.open) {
        const value = el.querySelector<HTMLElement>('[data-grade-value]');
        if (value && !reduced()) track(value.animate(develop(4), { duration: 900, easing: OUT }));
        const course = el.closest<HTMLElement>('details.course');
        if (course) revealInSheet(course, el);
      }
    },
    true,
  );

  /* ── Input ── */
  document.addEventListener('click', (event) => {
    const el = event.target as Element;
    if (el.closest('[data-cw-close]')) {
      event.preventDefault();
      close();
      return;
    }
    const row = el.closest<HTMLElement>('[data-coursework]');
    if (!row) return;
    const mouse = event as MouseEvent;
    if (mouse.button !== 0 || mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.altKey) return;
    event.preventDefault();
    open(row.dataset.coursework!);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !(current || target)) return;
    event.preventDefault();
    close();
  });

  addEventListener('popstate', (event) => {
    const want = (event.state as { coursework?: string | null } | null)?.coursework ?? null;
    const id = want && sheets.has(want) ? want : null;
    if (!id && (current || target)) close({ fromHistory: true });
    else if (id && id !== current) open(id, { push: false });
  });

  // A sheet's address typed or followed while on the page.
  addEventListener('hashchange', () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!sheets.has(id) || id === current || id === target) return;
    history.replaceState({ ...history.state, coursework: id }, '');
    open(id, { push: false });
  });

  /* ── Start: honour #<entry>-<qualification> ── */
  const initial = decodeURIComponent(location.hash.slice(1));
  if (sheets.has(initial)) {
    // Back from the sheet stays on About, with the sheet closed.
    history.replaceState({ ...history.state, coursework: null }, '', location.pathname + location.search);
    history.pushState({ ...history.state, coursework: initial }, '', `#${initial}`);
    const entry = sheets.get(initial)!.dataset.path!.split('/')[0];
    document.querySelector('[data-chronology]')?.dispatchEvent(new CustomEvent('chronology:select', { detail: entry }));
    target = initial;
    if (page) page.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`;
    document.documentElement.classList.add('sheet-open');
    show(initial);
    sheets.get(initial)!.focus({ preventScroll: true });
  } else {
    history.replaceState({ ...history.state, coursework: null }, '');
  }
}
