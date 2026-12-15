/**
 * Coursework, laid out in place (components/about/Qualifications.astro).
 * - A qualification's row lays its courses out beneath the rows: the space opens to fit, the
 *   name flies from the row into the list's caption and the groups develop in, top to bottom.
 *   Another row swaps the list; the open row puts it away. The rows never move.
 * - A course opens to its description, which develops like a print; "Grade" develops the grade.
 *   One course is open at a time in a list. The university core opens from its fold the same way.
 * - The same rows live in two places: the entry on the About page, and its beat in the lens
 *   (scripts/lens.ts reads what is open here for its path, and keeps what opens in view).
 * - Address: /about/#<entry>-<qualification> (the entry on the page), and
 *   /about/?track=<key>#<entry>-<qualification> (the lens). Arriving at one opens that list.
 * - The corner path follows what is open: ~/about/uta/computer-science/operating-systems.
 */
import { EASE_OUT, EASE_IN_OUT, SOFT_SPRING, reducedMotion } from './motion';
import { setPathState } from './path';

/** The site's develop (global.css): out of a soft, over-exposed blur, through a brief brightness, to sharp. */
const develop = (lift = 6): Keyframe[] => [
  { opacity: 0, filter: 'blur(14px) brightness(1.9)', transform: `translateY(${lift}px) scale(1.012)` },
  { opacity: 1, filter: 'blur(2px) brightness(1.2)', offset: 0.55 },
  { opacity: 1, filter: 'none', transform: 'none' },
];

/** What is open in `root`: the qualification and the course being read in its list. */
export function openIn(root: ParentNode | null | undefined): { entry: string; q: string; course?: string } | null {
  if (!root) return null;
  const panel = [...root.querySelectorAll<HTMLElement>('.q-panel[data-open]')].find((p) => p.getClientRects().length > 0);
  if (!panel) return null;
  const course = panel.querySelector<HTMLElement>('details.course[open]')?.dataset.course;
  return { entry: panel.dataset.qEntry!, q: panel.dataset.q!, course };
}

export function initCoursework() {
  const all = [...document.querySelectorAll<HTMLElement>('[data-quals]')];
  if (all.length === 0) return;
  const page = document.querySelector<HTMLElement>('[data-about]');
  const lens = document.querySelector<HTMLElement>('[data-chrono-lens]');
  const inLens = (el: Element) => !!lens?.contains(el);
  for (const row of document.querySelectorAll<HTMLElement>('[data-coursework]')) row.setAttribute('aria-expanded', 'false');

  const running = new Set<Animation>();
  const track = (a: Animation) => {
    running.add(a);
    a.finished.catch(() => {}).finally(() => running.delete(a));
    return a;
  };
  /** A new choice never waits for an old animation: whatever is still moving jumps to its end. */
  const settleIn = (quals: HTMLElement) => {
    for (const a of [...running]) {
      const target = (a.effect as KeyframeEffect | null)?.target;
      if (target && quals.contains(target)) a.finish();
    }
  };

  const rowsOf = (quals: HTMLElement) => [...quals.querySelectorAll<HTMLElement>('[data-coursework]')];
  const panelOf = (quals: HTMLElement, key: string) => quals.querySelector<HTMLElement>(`[data-q-panel="${key}"]`);
  const openPanel = (quals: HTMLElement) => quals.querySelector<HTMLElement>('.q-panel[data-open]');
  const partsOf = (panel: HTMLElement) => [...panel.querySelectorAll<HTMLElement>(':scope > .group, :scope > .q-foot')];

  /* ── The path in the corner, and the address ── */
  // The lens names its own track first and reads what is open here itself (scripts/lens.ts).
  const updatePath = (from: Element) => {
    if (inLens(from)) {
      lens!.dispatchEvent(new CustomEvent('coursework:change'));
      return;
    }
    if (lens && !lens.hidden) return;
    const open = openIn(page);
    setPathState(open ? [open.entry, open.q, ...(open.course ? [open.course] : [])] : null);
  };
  const setAddress = (key: string | null) => {
    const url = `${location.pathname}${location.search}${key ? `#${key}` : ''}`;
    if (url !== `${location.pathname}${location.search}${location.hash}`) history.replaceState(history.state, '', url);
  };

  /* ── Laying a list out, swapping it, putting it away ── */
  const show = (quals: HTMLElement, key: string | null) => {
    for (const row of rowsOf(quals)) row.setAttribute('aria-expanded', String(row.dataset.coursework === key));
    for (const panel of quals.querySelectorAll<HTMLElement>('.q-panel')) {
      const on = panel.dataset.qPanel === key;
      panel.toggleAttribute('data-open', on);
      // A list put away opens fresh next time.
      if (!on) for (const d of panel.querySelectorAll<HTMLDetailsElement>('details[open]')) d.open = false;
    }
  };

  /** The stage grows or shrinks from the height it had to the height it has now. */
  const resize = (stage: HTMLElement, from: number, duration: number) => {
    const to = stage.offsetHeight;
    if (Math.abs(to - from) < 1) return null;
    return track(
      stage.animate([{ height: `${from}px`, overflow: 'clip' }, { height: `${to}px`, overflow: 'clip' }], {
        duration,
        easing: EASE_OUT,
      }),
    );
  };

  // A list being put away holds its last frame until it has gone; a new choice ends that at once.
  const putting = new Map<HTMLElement, Animation[]>();
  const finishPutting = (quals: HTMLElement) => {
    const anims = putting.get(quals);
    if (!anims) return;
    putting.delete(quals);
    for (const a of anims) a.cancel();
    show(quals, null);
  };
  // The page's address names a list on the page while the lens is shut, and the lens's own.
  const owns = (quals: HTMLElement) => (inLens(quals) ? !lens!.hidden : !lens || lens.hidden);

  const choose = (row: HTMLElement, { animate = true, reveal = true } = {}) => {
    const quals = row.closest<HTMLElement>('[data-quals]')!;
    const stage = quals.querySelector<HTMLElement>('[data-q-stage]')!;
    const key = row.dataset.coursework!;
    finishPutting(quals);
    const before = openPanel(quals);
    const closing = before?.dataset.qPanel === key;
    settleIn(quals);
    const from = stage.offsetHeight;
    const r0 = row.querySelector<HTMLElement>('[data-q-name]')?.getBoundingClientRect();

    if (closing) {
      for (const r of rowsOf(quals)) r.setAttribute('aria-expanded', 'false');
      if (owns(quals)) setAddress(null);
      // Putting the list away: it fades as the space closes under it.
      if (!animate || reducedMotion()) {
        show(quals, null);
      } else {
        const anims = [
          track(before!.animate([{ opacity: 1 }, { opacity: 0, filter: 'blur(4px)' }], { duration: 220, easing: 'ease-out', fill: 'forwards' })),
          track(stage.animate([{ height: `${from}px`, overflow: 'clip' }, { height: '0px', overflow: 'clip' }], { duration: 460, easing: EASE_IN_OUT, fill: 'forwards' })),
        ];
        putting.set(quals, anims);
        void Promise.all(anims.map((a) => a.finished)).then(
          () => {
            if (putting.get(quals) !== anims) return;
            finishPutting(quals);
            updatePath(quals);
          },
          () => {},
        );
      }
      updatePath(quals);
      return;
    }

    show(quals, key);
    const panel = panelOf(quals, key)!;
    if (owns(quals)) setAddress(key);
    updatePath(quals);
    // Once the list has its room, its head comes into view if it opened low down.
    const ask = () => reveal && row.dispatchEvent(new CustomEvent('coursework:reveal', { bubbles: true, detail: { el: row, instant: !animate } }));
    if (!animate || reducedMotion()) {
      ask();
      return;
    }

    // The space opens (or changes) to fit the new list.
    const grew = resize(stage, from, before ? 520 : 620);
    if (grew) grew.finished.then(ask, () => {});
    else ask();
    // The name flies from its row into the caption.
    const caption = panel.querySelector<HTMLElement>('[data-q-caption]');
    const r1 = caption?.getBoundingClientRect();
    if (caption && r0 && r1 && r1.height > 0) {
      track(
        caption.animate(
          [
            {
              transform: `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px) scale(${(r0.height / r1.height).toFixed(3)})`,
              transformOrigin: '0 0',
              opacity: 0.7,
            },
            { transform: 'none', transformOrigin: '0 0', opacity: 1 },
          ],
          { duration: 720, easing: SOFT_SPRING },
        ),
      );
    }
    const em = panel.querySelector<HTMLElement>('.q-caption em');
    if (em) track(em.animate(develop(4), { duration: 560, delay: 160, easing: EASE_OUT, fill: 'backwards' }));
    // The groups develop in, top to bottom: the first few one after another, the rest together.
    partsOf(panel).forEach((part, i) =>
      track(part.animate(develop(10), { duration: 620, delay: 200 + Math.min(i, 4) * 70, easing: EASE_OUT, fill: 'backwards' })),
    );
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
      const timer = setTimeout(done, reducedMotion() ? 0 : 900);
    });

  /** Once what just opened has grown, ask for all of it to be in view (the page, or the lens). */
  const revealOnceGrown = async (el: HTMLElement, grow: HTMLElement = el) => {
    await grown(grow);
    if (!(el as HTMLDetailsElement).open) return;
    el.dispatchEvent(new CustomEvent('coursework:reveal', { bubbles: true, detail: { el } }));
  };

  for (const quals of all) {
    quals.addEventListener(
      'toggle',
      (event) => {
        const el = event.target as HTMLDetailsElement;
        if (el.matches('details.course')) {
          updatePath(quals);
          if (!el.open) {
            // A course closed with its grade showing hides the grade again.
            const grade = el.querySelector<HTMLDetailsElement>('details.grade');
            if (grade) grade.open = false;
            return;
          }
          if (!reducedMotion()) track(el.querySelector<HTMLElement>('.c-body')!.animate(develop(), { duration: 620, easing: EASE_OUT }));
          void revealOnceGrown(el);
        } else if (el.matches('details.fold') && el.open) {
          const list = el.querySelector<HTMLElement>('.courses');
          if (list && !reducedMotion()) track(list.animate(develop(), { duration: 620, easing: EASE_OUT }));
          void revealOnceGrown(el);
        } else if (el.matches('details.grade') && el.open) {
          const value = el.querySelector<HTMLElement>('[data-grade-value]');
          if (value && !reducedMotion()) track(value.animate(develop(4), { duration: 900, easing: EASE_OUT }));
          const course = el.closest<HTMLElement>('details.course');
          if (course) void revealOnceGrown(course, el);
        }
      },
      true,
    );

    quals.addEventListener('click', (event) => {
      const row = (event.target as Element).closest<HTMLElement>('[data-coursework]');
      if (!row) return;
      const mouse = event as MouseEvent;
      if (mouse.button !== 0 || mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.altKey) return;
      event.preventDefault();
      choose(row);
    });
  }

  /* ── On the page: keep what opens in view, and follow the entry shown ── */
  page?.addEventListener('coursework:reveal', (event) => {
    const { el, instant } = (event as CustomEvent<{ el: HTMLElement; instant?: boolean }>).detail;
    if (!el || inLens(el)) return;
    const r = el.getBoundingClientRect();
    const behavior = instant || reducedMotion() ? 'instant' : 'smooth';
    // A list just laid out: its head comes up if it opened low on the screen.
    if (el.matches('[data-coursework]')) {
      if (r.top > innerHeight * 0.55) scrollBy({ top: r.top - innerHeight * 0.18, behavior });
      return;
    }
    // A course (or its grade) opened low down: all of it comes into view, its head kept on screen.
    const over = r.bottom - (innerHeight - 140);
    const room = r.top - 96;
    if (over > 0 && room > 0) scrollBy({ top: Math.min(over, room), behavior });
  });
  // The entry shown changes, or the lens closes over the page: the path and the address follow
  // whatever is laid out on the page now.
  const followPage = () => {
    if (lens && !lens.hidden) return;
    const open = openIn(page);
    setAddress(open ? `${open.entry}-${open.q}` : null);
    setPathState(open ? [open.entry, open.q, ...(open.course ? [open.course] : [])] : null);
  };
  document.querySelector('[data-chronology]')?.addEventListener('chronology:changed', followPage);
  lens?.addEventListener('lens:closed', followPage);

  /** Open a list from an address: in the lens (when it shows that track), or on the page. */
  const arrive = (key: string, { animate = false } = {}) => {
    const lensRow = lens && !lens.hidden ? [...lens.querySelectorAll<HTMLElement>(`[data-coursework="${key}"]`)].find((r) => !r.closest('[hidden]')) : null;
    if (lensRow) {
      if (lensRow.getAttribute('aria-expanded') !== 'true') choose(lensRow, { animate });
      else lensRow.dispatchEvent(new CustomEvent('coursework:reveal', { bubbles: true, detail: { el: lensRow, instant: !animate } }));
      return;
    }
    const pageRow = page?.querySelector<HTMLElement>(`[data-coursework="${key}"]`);
    if (!pageRow) return;
    const entry = pageRow.closest<HTMLElement>('[data-entry-panel]')?.dataset.entryPanel;
    if (entry) document.querySelector('[data-chronology]')?.dispatchEvent(new CustomEvent('chronology:select', { detail: entry }));
    if (pageRow.getAttribute('aria-expanded') !== 'true') choose(pageRow, { animate, reveal: false });
    requestAnimationFrame(() => pageRow.scrollIntoView({ block: 'center', behavior: 'instant' }));
  };

  // An address typed or followed while on the page.
  addEventListener('hashchange', () => {
    const key = decodeURIComponent(location.hash.slice(1));
    if (key) arrive(key, { animate: true });
  });

  /* ── Start: honour #<entry>-<qualification>, once the lens has opened for ?track= ── */
  const initial = decodeURIComponent(location.hash.slice(1));
  if (initial) requestAnimationFrame(() => arrive(initial));
}
