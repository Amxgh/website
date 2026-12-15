/**
 * About chronology. Two presentations of the same entries:
 * - Axis mode (wide screens): study, research and work as spans on one time axis.
 *   Selecting a span (click, Enter/Space) develops its details below; ←/→ move between spans.
 * - List mode (narrow screens; also what browsers without JavaScript get): every entry, newest
 *   first, each one expandable.
 * "now" follows today's date in the browser, so the marker never goes stale between builds.
 * A list of courses opened from its address asks for its entry ("chronology:select"); a change
 * of entry is announced ("chronology:changed") so the address and the corner path can follow
 * the list laid out in the entry shown (scripts/coursework.ts).
 *
 * Each track (study, work, research) also opens on its own, in the lens (scripts/lens.ts):
 * from its name beside the axis, its row on a phone, or the chronology's heading.
 *
 * On phones the page's background and interests fold away until asked for.
 */

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initAbout() {
  const root = document.querySelector<HTMLElement>('[data-chronology]');
  if (!root) return;
  const spans = [...root.querySelectorAll<HTMLButtonElement>('.span[data-entry]')];
  const panels = new Map([...root.querySelectorAll<HTMLElement>('[data-entry-panel]')].map((el) => [el.dataset.entryPanel!, el]));
  const wide = matchMedia('(min-width: 48.01rem)');
  let selected = spans.find((s) => s.getAttribute('aria-pressed') === 'true')?.dataset.entry ?? spans[0]?.dataset.entry ?? '';

  // Order the bars' arrival left to right.
  [...spans]
    .sort((a, b) => Number(a.dataset.from) - Number(b.dataset.from))
    .forEach((s, i) => s.querySelector<HTMLElement>('.bar')?.style.setProperty('--o', String(i)));

  // "now" from the visitor's clock, clamped to the axis; planned ends are drawn from it too.
  const start = Number(root.dataset.start);
  const end = Number(root.dataset.end);
  const today = new Date();
  const now = today.getFullYear() + today.getMonth() / 12;
  if (end > start) root.style.setProperty('--now', `${Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100)).toFixed(3)}%`);
  for (const span of spans) {
    const from = Number(span.dataset.from);
    const to = Number(span.dataset.to);
    if (!span.dataset.to || !(to > from)) continue;
    const split = Math.min(100, Math.max(0, ((now - from) / (to - from)) * 100));
    span.parentElement?.style.setProperty('--split', `${split.toFixed(2)}%`);
  }

  const select = (id: string, animate = true) => {
    const changed = id !== selected;
    selected = id;
    for (const s of spans) s.setAttribute('aria-pressed', String(s.dataset.entry === id));
    for (const [key, panel] of panels) {
      const on = key === id;
      if (on === !panel.hidden) continue;
      panel.hidden = !on;
      if (on && animate && !reduced()) {
        panel.animate(
          [
            { opacity: 0, filter: 'blur(10px) brightness(1.5)', transform: 'translateY(8px)' },
            { opacity: 1, filter: 'none', transform: 'none' },
          ],
          { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        );
      }
    }
    if (changed) root.dispatchEvent(new CustomEvent('chronology:changed', { detail: id }));
  };

  const apply = () => {
    if (wide.matches) {
      select(selected, false);
    } else {
      for (const panel of panels.values()) panel.hidden = false;
    }
    root.dataset.ready = '';
  };
  apply();
  wide.addEventListener('change', apply);

  root.addEventListener('chronology:select', (event) => {
    const id = (event as CustomEvent<string>).detail;
    const panel = panels.get(id);
    if (!panel) return;
    if (wide.matches) select(id, false);
    const list = panel.querySelector<HTMLDetailsElement>('details.entry-mobile');
    if (list) list.open = true;
  });

  spans.forEach((span, i) => {
    span.addEventListener('click', () => select(span.dataset.entry!));
    span.addEventListener('keydown', (event) => {
      const move = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!move) return;
      event.preventDefault();
      const next = spans[(i + move + spans.length) % spans.length]!;
      next.focus();
      select(next.dataset.entry!);
    });
  });

  // The bars arrive once per visit: a track view may hide the axis and show it again.
  const bars = root.querySelectorAll<HTMLElement>('.bar');
  bars[bars.length - 1]?.addEventListener('animationend', () => (root.dataset.arrived = ''), { once: true });

  /* ── Folds: closed on phones until asked for, open on wider screens ── */
  const folds = [...document.querySelectorAll<HTMLDetailsElement>('[data-intro-fold]')];
  const fold = (quietly: boolean) => {
    for (const f of folds) {
      if (f.open !== wide.matches) {
        if (quietly) f.dataset.quiet = '';
        f.open = wide.matches;
      }
      f.dataset.managed = '';
    }
    if (quietly) requestAnimationFrame(() => requestAnimationFrame(() => folds.forEach((f) => delete f.dataset.quiet)));
  };
  fold(true);
  wide.addEventListener('change', () => fold(true));
}
