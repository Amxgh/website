/**
 * Swipe between rooms. A firm horizontal swipe moves to the next or previous room in the
 * island's order (Home → Projects → Research → Photos → About):
 * - two fingers on a touchpad,
 * - a finger on a touch screen,
 * - or a quick click-and-drag with a mouse.
 * Swiping left goes forward, right goes back; at either end the island nudges instead.
 *
 * "Firm" means fast and decidedly horizontal, so scrolling, selecting text and tapping never
 * trigger it. It stands down while something is open on top of the page (a project sheet,
 * a photograph), inside anything that scrolls sideways itself, and near a phone's screen edges
 * (where the system's own back gesture lives). Navigation is an ordinary page load, so history,
 * Back and the page transition all behave as if the island had been clicked.
 */
import { prefetch } from 'astro:prefetch';
import { leanTowards } from './island';

const ORDER = ['/', '/projects/', '/research/', '/photos/', '/about/'];
const roomOf = (path: string) => ORDER.indexOf(path.endsWith('/') ? path : `${path}/`);

export function initSwipe() {
  const here = roomOf(location.pathname);
  if (here < 0) return; // not a room (the 404 page)
  let leaving = false;
  prepareNeighbours(here);

  const go = (step: 1 | -1) => {
    if (leaving) return;
    const next = here + step;
    if (next < 0 || next >= ORDER.length) {
      nudge(step);
      return;
    }
    leaving = true;
    const link = document.querySelector<HTMLElement>(`[data-island] a[data-index="${next}"]`);
    if (link) leanTowards(link);
    location.assign(ORDER[next]!);
  };

  const blocked = (target: EventTarget | null) => {
    if (document.querySelector('dialog[open], .sheet[data-open], [data-stage-open]')) return true;
    const el = target instanceof Element ? target : null;
    if (!el) return false;
    if (el.closest('input, textarea, select, [contenteditable], [data-no-swipe]')) return true;
    for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
      const style = getComputedStyle(n);
      if ((style.overflowX === 'auto' || style.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true;
    }
    return false;
  };

  /* ── Touchpad: horizontal wheel events, accumulated over one gesture ── */
  let sum = 0;
  let sumY = 0;
  let start = 0;
  let last = 0;
  let quietUntil = 0;
  let gestureBlocked = false;
  addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return; // pinch-zoom
      const now = performance.now();
      if (now < quietUntil) return; // the rest of a gesture that already moved us
      if (now - last > 200) {
        sum = 0;
        sumY = 0;
        start = now;
        gestureBlocked = blocked(event.target);
      }
      last = now;
      if (gestureBlocked) return;
      sum += event.deltaX;
      sumY += event.deltaY;
      if (Math.abs(sum) > 170 && Math.abs(sum) > 2.2 * Math.abs(sumY) && now - start < 480) {
        quietUntil = now + 1000;
        go(sum > 0 ? 1 : -1);
      }
    },
    { passive: true },
  );

  /* ── Touch ── */
  let touch: { x: number; y: number; t: number; blocked: boolean } | null = null;
  addEventListener(
    'touchstart',
    (event) => {
      const p = event.touches[0];
      if (event.touches.length !== 1 || !p) {
        touch = null;
        return;
      }
      const nearEdge = p.clientX < 24 || p.clientX > innerWidth - 24;
      touch = { x: p.clientX, y: p.clientY, t: performance.now(), blocked: nearEdge || blocked(event.target) };
    },
    { passive: true },
  );
  addEventListener(
    'touchend',
    (event) => {
      const p = event.changedTouches[0];
      if (!touch || touch.blocked || !p) {
        touch = null;
        return;
      }
      const dx = p.clientX - touch.x;
      const dy = p.clientY - touch.y;
      const dt = Math.max(1, performance.now() - touch.t);
      touch = null;
      if (Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy) && Math.abs(dx) / dt > 0.45) go(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );

  /* ── Mouse: click and drag ── */
  let drag: { x: number; y: number; t: number } | null = null;
  addEventListener(
    'pointerdown',
    (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      const el = event.target as Element;
      if (el.closest('a, button, input, textarea, select, label, summary, img, [draggable="true"]') || blocked(el)) return;
      drag = { x: event.clientX, y: event.clientY, t: performance.now() };
    },
    { passive: true },
  );
  addEventListener(
    'pointerup',
    (event) => {
      if (!drag || event.pointerType !== 'mouse') return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      const dt = Math.max(1, performance.now() - drag.t);
      drag = null;
      if (Math.abs(dx) > 140 && Math.abs(dx) > 2.4 * Math.abs(dy) && dt < 650 && Math.abs(dx) / dt > 0.5) {
        getSelection()?.removeAllRanges(); // the drag may have started a text selection
        go(dx < 0 ? 1 : -1);
      }
    },
    { passive: true },
  );
}

/** The rooms on either side are a swipe away: once this room has loaded and the browser is idle,
    prepare them (prerendered where the browser can, fetched elsewhere; skipped on a slow or
    data-saving connection), so a swipe lands without a pause. A room being prepared itself
    waits until it is shown. */
function prepareNeighbours(here: number) {
  const run = () => {
    for (const i of [here - 1, here + 1]) if (ORDER[i]) prefetch(ORDER[i]!, { eagerness: 'immediate' });
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 1500));
  const loaded = () => (document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true }));
  if (document.prerendering) document.addEventListener('prerenderingchange', loaded, { once: true });
  else loaded();
}

/** At the first or last room, the island leans and springs back: there is nothing further. */
function nudge(step: 1 | -1) {
  const island = document.querySelector<HTMLElement>('[data-island]');
  if (!island || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const d = step > 0 ? -10 : 10;
  island.animate(
    [{ translate: '-50% 0' }, { translate: `calc(-50% + ${d}px) 0`, offset: 0.3 }, { translate: `calc(-50% - ${d / 3}px) 0`, offset: 0.65 }, { translate: '-50% 0' }],
    { duration: 520, easing: 'ease-out' },
  );
}
