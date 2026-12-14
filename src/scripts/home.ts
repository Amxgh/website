/**
 * Home page behaviour.
 * - The clock in the corner shows the time in Boston (updated once a minute; no animation).
 * - The lead line rewrites itself to describe whichever room is pointed at in the island.
 * - Focus pull: with a mouse over the name, letters near the pointer stay sharp while the
 *   rest soften very slightly, as if a lens were following your attention.
 */
import { site } from '~/site.config';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function clock() {
  const el = document.querySelector<HTMLElement>('[data-clock]');
  if (!el) return;
  const format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: site.timeZone });
  const city = site.location.split(',')[0];
  const tick = () => {
    el.textContent = `${city} ${format.format(new Date())}`;
    el.setAttribute('aria-label', `Local time in ${city}: ${format.format(new Date())}`);
  };
  tick();
  // Align to the next minute, then tick once a minute.
  setTimeout(() => {
    tick();
    setInterval(tick, 60_000);
  }, 60_000 - (Date.now() % 60_000));
}

function lead() {
  const stack = document.querySelector<HTMLElement>('[data-lead]');
  if (!stack) return;
  const base = stack.querySelector<HTMLElement>('[data-lead-default]')!;
  const alts = new Map([...stack.querySelectorAll<HTMLElement>('[data-lead-room]')].map((el) => [el.dataset.leadRoom!, el]));
  let shown: HTMLElement = base;
  let timer = 0;
  const show = (next: HTMLElement) => {
    if (next === shown) return;
    shown.hidden = true;
    next.hidden = false;
    shown = next;
  };
  window.addEventListener('island:hint', (event) => {
    const room = (event as CustomEvent<string | null>).detail;
    window.clearTimeout(timer);
    // Leaving the island returns to the greeting after a beat, so passing between items
    // does not flicker back and forth.
    if (!room || !alts.has(room)) timer = window.setTimeout(() => show(base), room ? 0 : 260);
    else show(alts.get(room)!);
  });
}

function focusPull() {
  const name = document.querySelector<HTMLElement>('[data-focus-pull]');
  if (!name || reduced() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const chars = [...name.querySelectorAll<HTMLElement>('.ch')];
  let centres: Array<[number, number]> = [];
  let frame = 0;
  let pointer: [number, number] | null = null;
  const measure = () => {
    centres = chars.map((c) => {
      const r = c.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
  };
  const apply = () => {
    frame = 0;
    if (!pointer) {
      for (const c of chars) c.style.filter = '';
      return;
    }
    const [px, py] = pointer;
    chars.forEach((c, i) => {
      const [cx, cy] = centres[i]!;
      const d = Math.hypot(cx - px, (cy - py) * 1.4);
      const blur = Math.min(1, Math.max(0, (d - 110) / 460)) * 2.1;
      c.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : '';
    });
  };
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(apply);
  };
  const area = name.closest('section') ?? name;
  area.addEventListener('pointerenter', measure);
  area.addEventListener('pointermove', (e) => {
    const event = e as PointerEvent;
    if (event.pointerType !== 'mouse') return;
    pointer = [event.clientX, event.clientY];
    queue();
  });
  area.addEventListener('pointerleave', () => {
    pointer = null;
    queue();
  });
  addEventListener('resize', measure, { passive: true });
  addEventListener('scroll', measure, { passive: true });
}

export function initHome() {
  clock();
  lead();
  focusPull();
}
