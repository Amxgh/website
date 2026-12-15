/**
 * The photograph viewer. Opening a photograph lifts it out of the wall and lets it grow until
 * it fills the screen, pushing the rest of the wall away as it comes; closing sends it back
 * into its place and the wall gathers around it again.
 *
 * - The photograph is drawn from the image already on screen, so it responds at once; the
 *   sharper file for the screen replaces it, without a flash, once decoded.
 * - The address follows the photograph (/photos/#<id>): Back closes the viewer, the link can be
 *   shared, and opening that link shows the same photograph.
 * - Close: Esc, the Close button, a click on the dark around the photograph, a scroll, or
 *   dragging the photograph away (up or down). Step: ← and →, the arrows, a sideways swipe.
 * - A native modal <dialog>: focus stays inside while it is open and returns to the
 *   photograph's place on the wall afterwards.
 */
import { returnFocus, usingKeyboard } from './focus';
import type { Wall } from './wall';
import { EASE_IN_OUT, EASE_OUT, SOFT_SPRING, SPRING, finishAll, flip, reducedMotion } from './motion';

export interface Viewer {
  open(index: number): void;
}

/** How the rest of the wall makes way: outward, a little smaller, into the dark. */
const MAKE_WAY = { spread: 1.32, scale: 0.84, opacity: 0, duration: 780, stagger: 120, easing: 'cubic-bezier(0.3, 0, 0.12, 1)' };
const GATHER = { spread: 1.32, scale: 0.84, opacity: 0, duration: 700, stagger: 100, delay: 30, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' };

export function initViewer(wall: Wall): Viewer | undefined {
  const dialog = document.querySelector<HTMLDialogElement>('[data-viewer]');
  if (!dialog) return;
  const dim = dialog.querySelector<HTMLElement>('[data-v-dim]')!;
  const stage = dialog.querySelector<HTMLElement>('[data-v-stage]')!;
  const marks = dialog.querySelector<HTMLElement>('[data-v-marks]')!;
  const bar = dialog.querySelector<HTMLElement>('[data-v-bar]')!;
  const field = (name: string) => dialog.querySelector<HTMLElement>(`[data-v-${name}]`)!;
  const titleEl = field('title');
  const captionEl = field('caption');
  const placeEl = field('place');
  const exposureEl = field('exposure');
  const prev = dialog.querySelector<HTMLButtonElement>('[data-v-step="-1"]')!;
  const next = dialog.querySelector<HTMLButtonElement>('[data-v-step="1"]')!;
  const closeButton = dialog.querySelector<HTMLButtonElement>('[data-v-close]')!;
  const copy = dialog.querySelector<HTMLElement>('[data-copy]');
  const root = document.documentElement;
  const pageTitle = document.title;
  const { tiles } = wall;
  const preloads = new Map<number, HTMLImageElement>();

  let current = -1;
  // Opened with the keyboard? Then focus comes back to the wall with its ring (focus.ts).
  let openedWithKeyboard = usingKeyboard();
  let photo: HTMLImageElement | null = null;
  let running: Animation[] = [];
  let closing = false;
  /** Ends a close that is still animating, at once (when something new is asked for). */
  let settleClose: (() => void) | null = null;

  const info = (i: number) => {
    const t = tiles[i]!;
    const d = t.link.dataset;
    return { t, id: d.id!, title: d.title ?? '', caption: d.caption ?? '', place: d.place ?? '', exposure: d.exposure ?? '' };
  };

  /** The photograph's rectangle: as large as the screen allows, never cropped. A tall
      photograph takes the full height with its caption beside it; otherwise the caption
      gets its own band below. */
  const fit = (ratio: number) => {
    const narrow = innerWidth < 640;
    const padX = narrow ? 12 : Math.max(24, innerWidth * 0.025);
    const padY = narrow ? 12 : Math.max(22, innerHeight * 0.03);
    const side = Math.min(380, innerWidth * 0.27);
    let h = innerHeight - 2 * padY;
    let w = h * ratio;
    let top = padY;
    if (w > innerWidth - 2 * side) {
      const room = innerHeight - padY - bar.offsetHeight - (narrow ? 4 : 12);
      w = innerWidth - 2 * padX;
      h = w / ratio;
      if (h > room) [h, w] = [room, room * ratio];
      top = padY + (room - h) / 2;
    }
    return new DOMRect((innerWidth - w) / 2, top, w, h);
  };

  const place = (el: HTMLElement, r: DOMRectReadOnly) =>
    Object.assign(el.style, { left: `${r.left.toFixed(1)}px`, top: `${r.top.toFixed(1)}px`, width: `${r.width.toFixed(1)}px`, height: `${r.height.toFixed(1)}px` });

  /** An image element for photograph i, showing whatever is already decoded. */
  const makePhoto = (i: number, source: HTMLImageElement) => {
    const { t } = info(i);
    const img = document.createElement('img');
    img.className = 'photo';
    img.alt = t.img.alt;
    img.decoding = 'async';
    img.draggable = false;
    img.style.setProperty('--c', t.color);
    if (source.complete && source.naturalWidth) img.src = source.currentSrc || source.src;
    else {
      img.sizes = `${Math.ceil(fit(t.ratio).width)}px`;
      img.srcset = t.img.srcset;
      img.src = t.img.src;
    }
    return img;
  };

  /** Decode the file the viewer should show for photograph i, off screen. */
  const load = (i: number) => {
    let img = preloads.get(i);
    if (!img) {
      const { t } = info(i);
      img = new Image();
      img.sizes = `${Math.ceil(fit(t.ratio).width)}px`;
      img.srcset = t.img.srcset;
      img.src = t.img.src;
      preloads.set(i, img);
    }
    const ready = img;
    return ready.decode().then(() => ready);
  };
  const preload = (i: number) => {
    if (i >= 0 && i < tiles.length) load(i).catch(() => preloads.delete(i));
  };
  /** Swap in the sharper file once decoded: it is already in memory, so there is no flash. */
  const sharpen = (i: number) =>
    load(i)
      .then((full) => {
        if (current !== i || !photo || closing || photo.currentSrc === full.currentSrc) return;
        photo.sizes = full.sizes;
        photo.srcset = full.srcset;
      })
      .catch(() => preloads.delete(i));

  const fill = (i: number) => {
    const d = info(i);
    const set = (el: HTMLElement, text: string) => {
      el.textContent = text;
      el.hidden = !text;
    };
    set(titleEl, d.title);
    set(captionEl, d.caption);
    set(placeEl, d.place);
    set(exposureEl, d.exposure);
    dialog.setAttribute('aria-label', d.title || d.t.img.alt || 'Photograph');
    prev.disabled = i === 0;
    next.disabled = i === tiles.length - 1;
    if (copy) copy.dataset.copy = new URL(`/photos/#${d.id}`, location.origin).href;
    document.title = `${d.title || 'Photograph'} · ${pageTitle}`;
  };

  const address = (id: string | null) => `${location.pathname}${location.search}${id ? `#${id}` : ''}`;

  /* ── Open ── */
  const open = (i: number, { push = true } = {}) => {
    if (i < 0 || i >= tiles.length) return;
    settleClose?.();
    if (dialog.open) {
      if (i !== current) show(i, i > current ? 1 : -1, { replace: true });
      return;
    }
    finishAll(running);
    const d = info(i);
    const hero = wall.hero();
    const fromHero = hero && hero.index === i;
    const source = fromHero ? hero.img : d.t.img;
    // The tile's frame, not its image (which may be scaled up under the pointer).
    const from = fromHero ? hero.img.getBoundingClientRect() : wall.rectOf(i);
    current = i;
    openedWithKeyboard = usingKeyboard();
    photo = makePhoto(i, source);
    stage.prepend(photo);
    fill(i);
    root.classList.add('viewing');
    wall.hold(true);
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    // Measured once the dialog (and its caption) is laid out; drawn in this same frame.
    const to = fit(d.t.ratio);
    place(photo, to);
    place(marks, to);
    // The rest of the wall makes way, from wherever it is drawn now (even mid close-up).
    const makeWay = wall.push(i, from, to, MAKE_WAY);
    if (hero) wall.dropHero();
    wall.hide(i, true);
    // The address changes the moment the viewer exists, so Back always means "close".
    if (push) history.pushState({ ...history.state, viewer: d.id }, '', address(d.id));

    if (reducedMotion()) finishAll(makeWay);
    else
      running = [
        photo.animate([{ transform: flip(from, to), borderRadius: '2px' }, { transform: 'none', borderRadius: '3px' }], {
          duration: 860,
          easing: SOFT_SPRING,
        }),
        dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 640, delay: 40, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' }),
        bar.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], {
          duration: 560,
          delay: 440,
          easing: EASE_OUT,
          fill: 'backwards',
        }),
        marks.animate([{ opacity: 0, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], {
          duration: 620,
          delay: 600,
          easing: EASE_OUT,
          fill: 'backwards',
        }),
        ...makeWay,
      ];
    sharpen(i);
    preload(i + 1);
    preload(i - 1);
  };

  /* ── Close ── */
  const close = ({ fromHistory = false } = {}) => {
    if (!dialog.open || closing || !photo) return;
    if (!fromHistory && history.state?.viewer) {
      history.back(); // the popstate handler finishes closing
      return;
    }
    finishAll(running);
    closing = true;
    const i = current;
    const leaving = photo;
    // Wherever the photograph was dragged to, it flies home from there.
    const start = { photo: leaving.style.transform || 'none', dim: dim.style.opacity || '1', bar: bar.style.opacity || '1' };
    leaving.style.transform = dim.style.opacity = bar.style.opacity = marks.style.opacity = '';
    for (const el of stage.querySelectorAll('.photo')) if (el !== leaving) el.remove();
    // The wall moves out of sight first, so the photograph's place is on screen.
    wall.bring(i);
    wall.hide(i, true);
    const home = wall.rectOf(i);
    const at = fit(info(i).t.ratio);

    const done = () => {
      if (settleClose !== done) return;
      settleClose = null;
      for (const a of running) a.cancel();
      running = [];
      wall.hide(i, false);
      dialog.close();
      dialog.inert = false;
      root.classList.remove('viewing');
      wall.hold(false);
      leaving.remove();
      if (photo === leaving) photo = null;
      document.title = pageTitle;
      current = -1;
      closing = false;
      if (location.hash) history.replaceState({ ...history.state, viewer: null }, '', address(null));
      returnFocus(tiles[i]?.link, openedWithKeyboard);
    };
    settleClose = done;
    if (reducedMotion()) {
      done();
      return;
    }
    // While the photograph flies home the page is live again: a click on the wall or the
    // island is not lost (it ends this animation at once and does what it asked).
    // (Inert: clicks pass through it, and nothing in it takes focus.)
    dialog.close();
    dialog.inert = true;
    dialog.show();
    const fly = leaving.animate([{ transform: start.photo, borderRadius: '3px' }, { transform: flip(home, at), borderRadius: '2px' }], {
      duration: 660,
      easing: EASE_IN_OUT,
      fill: 'forwards',
    });
    running = [
      fly,
      dim.animate([{ opacity: start.dim }, { opacity: 0 }], { duration: 540, delay: 60, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }),
      bar.animate([{ opacity: start.bar }, { opacity: 0 }], { duration: 160, fill: 'forwards' }),
      marks.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }),
      ...wall.gather(i, home, at, GATHER),
    ];
    fly.finished.then(done, () => {});
  };

  /* ── Step ── */
  const show = (j: number, direction: 1 | -1, { replace = false, from = 'none' } = {}) => {
    if (!photo || closing) return;
    finishAll(running);
    const old = photo;
    const before = current;
    current = j;
    const { t, id } = info(j);
    photo = makePhoto(j, t.img);
    stage.prepend(photo);
    fill(j);
    const to = fit(t.ratio);
    place(photo, to);
    wall.hide(before, false);
    wall.hide(j, true);
    if (replace) history.replaceState({ ...history.state, viewer: id }, '', address(id));
    sharpen(j);
    preload(j + direction);
    if (reducedMotion()) {
      old.remove();
      place(marks, to);
      return;
    }
    old.style.transform = '';
    old.style.pointerEvents = 'none';
    const out = old.animate(
      [
        { transform: from, opacity: 1, filter: 'blur(0px)' },
        { transform: `translateX(${-direction * 64}px) scale(0.96)`, opacity: 0, filter: 'blur(8px)' },
      ],
      { duration: 380, easing: EASE_OUT, fill: 'forwards' },
    );
    out.finished.then(
      () => old.remove(),
      () => old.remove(),
    );
    const prior = marks.getBoundingClientRect();
    place(marks, to);
    running = [
      out,
      photo.animate(
        [
          { transform: `translateX(${direction * 64}px) scale(0.96)`, opacity: 0, filter: 'blur(10px) brightness(1.3)' },
          { transform: 'none', opacity: 1, filter: 'blur(0px) brightness(1)' },
        ],
        { duration: 600, delay: 40, easing: EASE_OUT, fill: 'backwards' },
      ),
      // The crop marks move with the frame rather than blinking.
      marks.animate([{ transform: flip(prior, to) }, { transform: 'none' }], { duration: 560, easing: SPRING }),
    ];
  };

  const step = (direction: 1 | -1, from?: string) => {
    if (!dialog.open || closing) return;
    const j = current + direction;
    if (j < 0 || j >= tiles.length) {
      nudge(direction);
      return;
    }
    show(j, direction, { replace: true, from });
  };

  /** At either end the photograph leans and springs back: there is nothing further. */
  const nudge = (direction: 1 | -1) => {
    if (!photo || reducedMotion()) return;
    const d = -direction * 18;
    running.push(
      photo.animate([{ transform: 'none' }, { transform: `translateX(${d}px)`, offset: 0.3 }, { transform: 'none' }], {
        duration: 460,
        easing: EASE_OUT,
      }),
    );
  };

  /* ── Wiring ── */
  for (const [i, t] of tiles.entries()) {
    t.link.addEventListener('click', (event) => {
      // Modified clicks open the photograph's address in a new tab or window.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(i);
    });
  }
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  closeButton.addEventListener('click', () => close());
  dim.addEventListener('click', () => close());

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault(); // Escape: close with the animation, and keep history in step
    close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  });

  // Scrolling closes (the wall is "behind" the photograph); a sideways swipe steps.
  const wheel = { x: 0, y: 0, at: 0, quiet: 0 };
  dialog.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return; // pinch-zoom
      event.preventDefault();
      const now = performance.now();
      if (now < wheel.quiet || closing) return;
      if (now - wheel.at > 240) wheel.x = wheel.y = 0;
      wheel.at = now;
      wheel.x += event.deltaX;
      wheel.y += event.deltaY;
      if (Math.abs(wheel.y) > 50 && Math.abs(wheel.y) > 1.3 * Math.abs(wheel.x)) {
        wheel.quiet = now + 1200;
        close();
      } else if (Math.abs(wheel.x) > 80 && Math.abs(wheel.x) > 1.5 * Math.abs(wheel.y)) {
        const direction = wheel.x > 0 ? 1 : -1;
        wheel.quiet = now + 450;
        wheel.x = wheel.y = 0;
        step(direction);
      }
    },
    { passive: false },
  );

  // Drag the photograph: up or down to put it back, sideways to step.
  let drag: { id: number; x: number; y: number; at: number; mode: '' | 'away' | 'side'; dx: number; dy: number } | null = null;
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || closing || !photo || event.target !== photo) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now(), mode: '', dx: 0, dy: 0 };
  });
  stage.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id || !photo) return;
    drag.dx = event.clientX - drag.x;
    drag.dy = event.clientY - drag.y;
    if (!drag.mode) {
      if (Math.hypot(drag.dx, drag.dy) < 8) return;
      drag.mode = Math.abs(drag.dy) > Math.abs(drag.dx) ? 'away' : 'side';
      finishAll(running);
      stage.setPointerCapture(event.pointerId);
    }
    if (drag.mode === 'away') {
      const k = Math.min(1, Math.abs(drag.dy) / 520);
      photo.style.transform = `translate(${(drag.dx * 0.45).toFixed(1)}px, ${drag.dy.toFixed(1)}px) scale(${(1 - 0.24 * k).toFixed(4)})`;
      dim.style.opacity = (1 - 0.8 * k).toFixed(3);
      bar.style.opacity = marks.style.opacity = Math.max(0, 1 - k * 3).toFixed(3);
    } else photo.style.transform = `translateX(${(drag.dx * 0.4).toFixed(1)}px)`;
  });
  const release = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!photo || !d.mode) return;
    const speed = Math.abs(d.mode === 'away' ? d.dy : d.dx) / Math.max(1, performance.now() - d.at);
    if (event.type === 'pointerup' && d.mode === 'away' && (Math.abs(d.dy) > 110 || speed > 0.6)) {
      close();
      return;
    }
    if (event.type === 'pointerup' && d.mode === 'side' && (Math.abs(d.dx) > 70 || speed > 0.5)) {
      const j = current + (d.dx < 0 ? 1 : -1);
      if (j >= 0 && j < tiles.length) {
        step(d.dx < 0 ? 1 : -1, photo.style.transform);
        return;
      }
    }
    // Not far enough: everything springs back.
    const back = { photo: photo.style.transform, dim: dim.style.opacity || '1', bar: bar.style.opacity || '1' };
    photo.style.transform = dim.style.opacity = bar.style.opacity = marks.style.opacity = '';
    running.push(
      photo.animate([{ transform: back.photo }, { transform: 'none' }], { duration: 520, easing: SPRING }),
      dim.animate([{ opacity: back.dim }, { opacity: 1 }], { duration: 300, easing: EASE_OUT }),
      bar.animate([{ opacity: back.bar }, { opacity: 1 }], { duration: 300, easing: EASE_OUT }),
      marks.animate([{ opacity: back.bar }, { opacity: 1 }], { duration: 300, easing: EASE_OUT }),
    );
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  addEventListener('popstate', (event) => {
    const id = (event.state as { viewer?: string } | null)?.viewer;
    const i = id ? tiles.findIndex((t) => t.link.dataset.id === id) : -1;
    if (i >= 0) open(i, { push: false });
    else close({ fromHistory: true });
  });

  addEventListener('resize', () => {
    if (!dialog.open || !photo || closing) return;
    const to = fit(info(current).t.ratio);
    place(photo, to);
    place(marks, to);
  });

  // A shared address (/photos/#<id>) opens that photograph; Back then returns to the wall.
  const initial = decodeURIComponent(location.hash.slice(1));
  const first = initial ? tiles.findIndex((t) => t.link.dataset.id === initial) : -1;
  if (first >= 0) {
    history.replaceState({ ...history.state, viewer: null }, '', address(null));
    wall.bring(first);
    open(first);
  }

  return { open: (i) => open(i) };
}
