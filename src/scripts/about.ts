import { returnFocus, usingKeyboard } from './focus';

/**
 * About chronology. Two presentations of the same entries:
 * - Axis mode (wide screens): study, research and work as spans on one time axis.
 *   Selecting a span (click, Enter/Space) develops its details below; ←/→ move between spans.
 * - List mode (narrow screens; also what browsers without JavaScript get): every entry, newest
 *   first, each one expandable.
 * "now" follows today's date in the browser, so the marker never goes stale between builds.
 * A coursework sheet opened from its address asks for its entry ("chronology:select"), so the
 * entry is behind the sheet and its row is there to return to.
 *
 * Each track (study, work, research) also opens on its own: from its name beside the axis, or
 * from its row on a phone. The view lists the track's entries oldest first down a thread that
 * draws itself through time, each entry developing as the line reaches it, while the name that
 * was pressed flies into the view's title. Address: /about/?track=<key>; the back control,
 * Escape and Back close it.
 *
 * On phones the page's background and interests fold away until asked for.
 */

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initAbout() {
  const root = document.querySelector<HTMLElement>('[data-chronology]');
  if (!root) return;
  const spans = [...root.querySelectorAll<HTMLButtonElement>('[data-entry]')];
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
    // On a phone the entry lives in its track's view: open that behind the sheet.
    const key = panel.dataset.track;
    if (!wide.matches && key && views.has(key) && current !== key) {
      history.replaceState({ ...history.state, track: key }, '', address(key));
      void show(key, { animate: false });
    }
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

  /* ── A track on its own ── */
  const timelineEl = root.querySelector<HTMLElement>('[data-timeline]');
  const views = new Map([...root.querySelectorAll<HTMLElement>('[data-track-view]')].map((v) => [v.dataset.trackView!, v]));
  const openers = [...root.querySelectorAll<HTMLButtonElement>('[data-open-track]')];
  const openerOf = (key: string) => openers.find((b) => b.dataset.openTrack === key && b.getClientRects().length > 0);
  let current: string | null = null;
  let viaKeys = false;
  let returnTo = 0;
  let busy: Animation[] = [];
  let generation = 0;
  const halt = () => {
    for (const a of busy) a.cancel();
    busy = [];
  };
  const address = (key: string | null) => `${location.pathname}${key ? `?track=${key}` : ''}${location.hash}`;

  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const develop: Keyframe[] = [
    { opacity: 0, filter: 'blur(8px)', transform: 'translateY(10px)' },
    { opacity: 1, filter: 'blur(0px)', transform: 'none' },
  ];
  const play = (el: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    if (el) busy.push(el.animate(frames, { easing: EASE, fill: 'backwards', ...options }));
  };

  /** The view arrives: the name that was pressed flies into its title, and its thread draws
      itself down through time while each entry develops as the line reaches it. */
  const arrive = (view: HTMLElement, from: DOMRect | undefined) => {
    const title = view.querySelector<HTMLElement>('.track-title');
    play(view.querySelector('.track-back'), develop, { duration: 420 });
    if (title) {
      const to = title.getBoundingClientRect();
      if (from && from.height > 0 && to.height > 0) {
        const scale = Math.max(0.2, from.height / to.height);
        play(
          title,
          [
            { transform: `translate(${(from.left - to.left).toFixed(1)}px, ${(from.top - to.top).toFixed(1)}px) scale(${scale.toFixed(3)})`, opacity: 0.3 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 700 },
        );
      } else play(title, develop, { duration: 560, delay: 60 });
    }
    play(view.querySelector('.track-years'), develop, { duration: 520, delay: 220 });
    const line = view.querySelector<HTMLElement>('.thread-line');
    if (!line) return;
    const height = Math.max(1, line.offsetHeight);
    const draw = Math.min(1500, Math.max(800, height * 0.85));
    const start = 260;
    // The line eases out (cubic), so it reaches a depth y at the time its curve says.
    const reach = (y: number) => start + draw * (1 - Math.cbrt(Math.max(0, 1 - Math.min(1, y / height))));
    busy.push(
      line.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
        duration: draw,
        delay: start,
        easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
        fill: 'backwards',
      }),
    );
    const top = line.getBoundingClientRect().top;
    for (const beat of view.querySelectorAll<HTMLElement>('[data-beat]')) {
      const node = beat.querySelector<HTMLElement>('.beat-node');
      const bar = beat.querySelector<HTMLElement>('.beat-bar');
      const at = reach((node?.getBoundingClientRect().top ?? top) - top);
      play(node, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, delay: at });
      play(beat.querySelector('.beat-year'), develop, { duration: 480, delay: at });
      play(beat.querySelector('.beat-body'), develop, { duration: 640, delay: at + 70 });
      if (bar) {
        const end = reach(bar.getBoundingClientRect().bottom - top);
        play(bar, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: Math.max(240, end - at), delay: at + 40, easing: 'linear' });
      }
    }
  };

  /** The view lets go, a little quicker than it came. */
  const leave = (view: HTMLElement) => {
    const out = view.animate(
      [
        { opacity: 1, filter: 'blur(0px)', transform: 'none' },
        { opacity: 0, filter: 'blur(4px)', transform: 'translateY(-6px)' },
      ],
      { duration: 220, easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' },
    );
    busy.push(out);
    return out.finished.then(
      () => true,
      () => false,
    );
  };

  const show = async (key: string | null, { animate = true, reveal = false } = {}) => {
    if (key === current) return;
    const turn = ++generation;
    halt();
    const moving = animate && !reduced();
    const leaving = current ? views.get(current) : undefined;
    const back = current;
    const pressed = key ? openerOf(key) : undefined;
    const from = (pressed?.querySelector<HTMLElement>('[data-track-name]') ?? pressed)?.getBoundingClientRect();
    current = key;
    for (const b of openers) b.setAttribute('aria-expanded', String(b.dataset.openTrack === key));
    if (!leaving) returnTo = scrollY;
    if (leaving && moving && !(await leave(leaving))) return;
    if (turn !== generation) return;
    if (leaving) {
      for (const a of leaving.getAnimations()) a.cancel();
      leaving.hidden = true;
    }
    if (key) {
      const view = views.get(key)!;
      root.dataset.trackOpen = '';
      view.hidden = false;
      // The view takes the chronology's place. On a phone it comes up to the top of the screen
      // (the rows that open it sit low on the page); elsewhere only if it is above the screen.
      const before = scrollY;
      if (reveal || !wide.matches || view.getBoundingClientRect().top < 0) view.scrollIntoView({ block: 'start', behavior: 'instant' });
      const shift = scrollY - before;
      if (moving) arrive(view, from && new DOMRect(from.left, from.top - shift, from.width, from.height));
      view.querySelector<HTMLElement>('[data-close-track]')?.focus({ preventScroll: true });
    } else {
      delete root.dataset.trackOpen;
      scrollTo({ top: returnTo, behavior: 'instant' });
      if (moving) play(timelineEl, develop, { duration: 520 });
      if (back) returnFocus(openerOf(back), viaKeys);
    }
  };

  const open = (key: string) => {
    if (current === key || !views.has(key)) return;
    viaKeys = usingKeyboard();
    history.pushState({ ...history.state, track: key }, '', address(key));
    void show(key);
  };
  const close = () => {
    if (!current) return;
    if (history.state?.track) history.back();
    else {
      history.replaceState({ ...history.state, track: null }, '', address(null));
      void show(null);
    }
  };

  for (const b of openers) b.addEventListener('click', () => open(b.dataset.openTrack!));
  root.addEventListener('click', (event) => {
    if ((event.target as Element).closest('[data-close-track]')) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !current || event.defaultPrevented) return;
    if (document.documentElement.classList.contains('sheet-open')) return;
    event.preventDefault();
    close();
  });
  addEventListener('popstate', (event) => {
    const want = (event.state as { track?: string | null } | null)?.track ?? null;
    const next = want && views.has(want) ? want : null;
    if (next !== current) void show(next);
  });

  // Arriving at a track's address: the view is simply there.
  const initial = new URL(location.href).searchParams.get('track');
  if (initial && views.has(initial)) {
    history.replaceState({ ...history.state, track: initial }, '', address(initial));
    void show(initial, { animate: false, reveal: true });
  }
}
