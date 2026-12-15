/**
 * The photographs room: a wall of photographs in columns that drift on their own.
 *
 * - The order is shuffled on every visit, then dealt into columns of different widths. The
 *   rhythm of widths is fixed for each column count; which photograph lands where is not.
 * - The page scrolls natively. The wall is a sticky frame, and each column travels its whole
 *   length over the same scroll distance: longer columns move faster, shorter ones slower.
 *   Each column also eases after the scroll with its own lag, so they come to rest one after
 *   another. They start at staggered heights and land together at the bottom.
 * - On arrival the camera is in close on the photograph nearest the middle, with the rest of
 *   the wall pushed back into the dark around it. The first scroll, swipe or key pulls the
 *   camera back and the wall slides in around it; so do Escape and a click anywhere but the
 *   photograph (which opens it).
 * - Opening a photograph (scripts/viewer.ts) pushes the others away; closing draws them back.
 *
 * Without JavaScript the photographs are a plain masonry of CSS columns. With reduced motion
 * the columns scroll with the page and nothing drifts or zooms.
 */
import { initViewer, type Viewer } from './viewer';
import { EASE_IN_OUT, flip, reducedMotion } from './motion';

export interface Tile {
  li: HTMLElement;
  link: HTMLAnchorElement;
  img: HTMLImageElement;
  ratio: number;
  color: string;
  index: number;
  col: number;
  /** Where it sits in its column (measured with the wall), for the loupe on touch screens. */
  top?: number;
  height?: number;
}

export interface PushOptions {
  /** How far tiles fly, relative to how much the photograph grows. */
  spread: number;
  scale: number;
  opacity: number;
  duration: number;
  /** Extra delay for the farthest tile; nearer tiles move first. */
  stagger: number;
  easing: string;
  delay?: number;
}

export interface Wall {
  tiles: Tile[];
  /** Where tile i is drawn right now. */
  rectOf(i: number): DOMRect;
  /** Scroll so that tile i sits in view, with its columns already there. */
  bring(i: number): void;
  /** Hide tile i while the viewer draws its photograph. */
  hide(i: number, hidden: boolean): void;
  /** Push the tiles around i away as its photograph grows from `from` to `to`. */
  push(i: number, from: DOMRectReadOnly, to: DOMRectReadOnly, options: PushOptions): Animation[];
  /** The reverse: the tiles start pushed away from `to` and settle home around `from`. */
  gather(i: number, from: DOMRectReadOnly, to: DOMRectReadOnly, options: PushOptions): Animation[];
  /** Stop or restart the columns (they stand still while a photograph is open). */
  hold(on: boolean): void;
  /** The arrival close-up, if it is showing. */
  hero(): { index: number; img: HTMLImageElement } | null;
  /** End the close-up at once: the viewer is taking over from it. */
  dropHero(): void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Relative column widths for each column count: a deliberate rhythm, not equal strips. */
const WIDTHS: Record<number, number[]> = {
  2: [1.3, 0.8],
  3: [1, 1.3, 0.84],
  4: [1.08, 0.84, 1.3, 0.94],
  5: [1, 1.34, 0.82, 1.16, 0.92],
  6: [1, 1.3, 0.84, 1.14, 0.88, 1.22],
};
/** How far each column starts below the others, as a share of its first photograph's height.
    Columns clear of the title start level with it; the rest start below it. */
const DROPS: Record<number, number[]> = {
  2: [0, 0.42],
  3: [0.32, 0, 0.56],
  4: [0.2, 0.58, 0, 0.4],
  5: [0.14, 0.46, 0, 0.56, 0.26],
  6: [0.16, 0.48, 0, 0.58, 0.28, 0.08],
};
/** Each column's share of the wall's length. Unequal lengths make the columns travel at
    different speeds (the longest keeps pace with the scroll; the others drift behind). */
const SHARES: Record<number, number[]> = {
  2: [1, 0.72],
  3: [0.88, 1, 0.8],
  4: [0.9, 0.8, 1, 0.85],
  5: [0.9, 1, 0.8, 0.94, 0.84],
  6: [0.9, 1, 0.8, 0.95, 0.85, 0.92],
};
/** How long each column takes to catch up with the scroll (ms, a time constant). */
const LAGS = [105, 165, 130, 190, 148];

/** The camera's pull-back from the close-up to the wall. */
const PULL_MS = 1000;
const PULL_EASE = 'cubic-bezier(0.6, 0, 0.2, 1)';

/** Where a tile at `r` goes when the photograph that was at `from` grows to `to`: outward
    along the line from that photograph, as if the wall itself were being pushed apart. */
function pushOf(r: DOMRectReadOnly, from: DOMRectReadOnly, to: DOMRectReadOnly, spread: number) {
  const fx = from.left + from.width / 2;
  const fy = from.top + from.height / 2;
  const tx = to.left + to.width / 2;
  const ty = to.top + to.height / 2;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const k = Math.max(1.15, (to.height / Math.max(1, from.height)) * spread);
  return {
    dx: tx + (cx - fx) * k - cx,
    dy: ty + (cy - fy) * k - cy,
    distance: Math.hypot(cx - fx, cy - fy),
  };
}

export function initWall() {
  const root = document.querySelector<HTMLElement>('[data-photos]');
  if (!root || root.dataset.ready !== undefined) return;
  const frame = root.querySelector<HTMLElement>('[data-frame]');
  const head = root.querySelector<HTMLElement>('[data-head]');
  const list = root.querySelector<HTMLElement>('[data-tiles]');
  const colsEl = root.querySelector<HTMLElement>('[data-cols]');
  if (!frame || !head || !list || !colsEl) return;
  const items = [...list.querySelectorAll<HTMLElement>('[data-tile]')];
  if (items.length === 0) return;
  root.dataset.ready = '';

  // A different wall on every visit: the order the page's inline script drew while loading
  // (it has already started loading the close-up), or a fresh shuffle.
  const early = (window as { __wallOrder?: string[] }).__wallOrder;
  const idOf = (li: HTMLElement) => li.querySelector<HTMLElement>('[data-photo-link]')?.dataset.id ?? '';
  if (early && early.length === items.length) {
    const rank = new Map(early.map((id, i) => [id, i]));
    items.sort((a, b) => (rank.get(idOf(a)) ?? 0) - (rank.get(idOf(b)) ?? 0));
  } else
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j]!, items[i]!];
    }
  const preloaded = (window as { __wallHero?: { id: string; src: string } }).__wallHero;
  const tiles: Tile[] = items.map((li, index) => {
    const link = li.querySelector<HTMLAnchorElement>('[data-photo-link]')!;
    const img = link.querySelector('img')!;
    link.dataset.index = String(index);
    if (img.complete && img.naturalWidth) img.dataset.loaded = '';
    else {
      const done = () => (img.dataset.loaded = '');
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    }
    return {
      li,
      link,
      img,
      ratio: Number(img.dataset.ratio) || img.width / img.height || 0.75,
      color: li.style.getPropertyValue('--c') || '#141414',
      index,
      col: 0,
    };
  });
  // The plain list was the wall without scripts; columns replace it.
  list.remove();

  const still = reducedMotion();
  if (still) root.dataset.still = '';
  // No pointer to hover with (phones, tablets): the loupe stands in for the hover lift.
  const touch = matchMedia('(hover: none)');
  root.dataset.live = '';
  root.dataset.mode = 'wall';

  /* ── Columns ── */
  type Col = { el: HTMLOListElement; tiles: Tile[]; fr: number; width: number; height: number; travel: number; y: number; lag: number };
  let cols: Col[] = [];
  let range = 0;
  let sectionTop = 0;
  let frameH = innerHeight;

  const deal = (n: number) => {
    const fr = WIDTHS[n]!;
    const shares = SHARES[n]!;
    const sum = fr.reduce((a, b) => a + b, 0);
    colsEl.replaceChildren();
    cols = fr.map((f, i) => {
      const el = document.createElement('ol');
      el.className = 'col';
      el.style.setProperty('--w', String(f));
      colsEl.append(el);
      return { el, tiles: [], fr: f, width: 0, height: 0, travel: 0, y: 0, lag: LAGS[i % LAGS.length]! };
    });
    // Each photograph goes to the column that is shortest for its share.
    const lengths = fr.map(() => 0);
    for (const t of tiles) {
      let best = 0;
      let bestScore = Infinity;
      for (let i = 0; i < fr.length; i++) {
        const score = (lengths[i]! + fr[i]! / sum / t.ratio) / shares[i]!;
        if (score < bestScore) [best, bestScore] = [i, score];
      }
      lengths[best]! += fr[best]! / sum / t.ratio;
      t.col = best;
      cols[best]!.tiles.push(t);
    }
    // Columns read top to bottom; the shuffled order is kept within each.
    for (const c of cols) c.el.append(...c.tiles.map((t) => t.li));
  };

  // About two photographs to a column on screen, whatever their shape.
  const ratios = tiles.map((t) => t.ratio).sort((a, b) => a - b);
  const typical = ratios[Math.floor(ratios.length / 2)] ?? 0.75;

  const measure = () => {
    const width = frame.clientWidth;
    const style = getComputedStyle(colsEl);
    const edge = parseFloat(style.paddingLeft) || 0;
    const gap = parseFloat(style.columnGap) || 0;
    const target = clamp((frame.clientHeight || innerHeight) * 0.46 * typical, 150, 420);
    const n = clamp(Math.round((width - 2 * edge + gap) / (target + gap)), 2, 6);
    const sizes = cols.map((c) => c.width);
    if (n !== cols.length) deal(n);
    const avail = width - 2 * edge - (cols.length - 1) * gap;
    const sum = cols.reduce((a, c) => a + c.fr, 0);
    frameH = frame.clientHeight || innerHeight;
    const below = head.offsetHeight;
    const level = parseFloat(getComputedStyle(head).paddingTop) || 0;
    const text = head.querySelector('[data-head-text]')?.getBoundingClientRect();
    const left = frame.getBoundingClientRect().left;
    let x = edge;
    cols.forEach((c, i) => {
      c.width = (avail * c.fr) / sum;
      const first = c.tiles[0]?.ratio ?? 0.75;
      // The wall wraps around the title: columns to its right rise level with it.
      const start = text && left + x > text.right + 2 * gap ? level : below;
      c.el.style.setProperty('--top', `${(still ? 0 : start + DROPS[cols.length]![i]! * (c.width / first)).toFixed(1)}px`);
      // Tell the browser how wide each photograph is drawn (before it chooses a file).
      const want = `${Math.ceil(c.width)}px`;
      if (Math.abs((sizes[i] ?? 0) - c.width) > 1 || c.tiles.some((t) => t.img.sizes !== want)) for (const t of c.tiles) t.img.sizes = want;
      x += c.width + gap;
    });
    for (const c of cols) {
      c.height = c.el.offsetHeight; // includes the drop and the room kept for the island
      c.travel = still ? 0 : Math.max(0, c.height - frameH);
    }
    // The loupe needs to know where each photograph sits, and how far it may lift.
    if (touch.matches) {
      for (const c of cols) {
        const origin = c.el.getBoundingClientRect().top;
        for (const t of c.tiles) {
          const r = t.li.getBoundingClientRect();
          t.top = r.top - origin;
          t.height = r.height;
          const long = Math.max(r.width, r.height) || 1;
          t.link.style.setProperty('--lift', (1 + (2 * 1.1 * gap) / long).toFixed(4));
        }
      }
    }
    range = Math.max(0, ...cols.map((c) => c.travel));
    root.style.setProperty('--range', `${Math.round(range)}px`);
    sectionTop = root.getBoundingClientRect().top + scrollY;
  };

  /* ── Drift ── */
  const progress = (sy = scrollY) => (range > 0 ? clamp((sy - sectionTop) / range, 0, 1) : 0);

  /* ── The loupe, on touch screens ── */
  // A touch screen has no hover, so the scroll is the pointer: the photograph passing through
  // the middle of the screen lifts toward you, as one under the pointer does on a desk, and sets
  // down again as it moves on (--near, 0 to 1, along a soft bell). Driven only by the scroll, so
  // nothing moves while the wall is still; only a transform changes.
  const near = new Map<Tile, number>();
  const loupe = (sy: number) => {
    if (held) return; // the wall is holding still under the viewer: leave it as it is
    if (!touch.matches || still || mode !== 'wall') {
      for (const [t] of near) t.link.style.removeProperty('--near');
      near.clear();
      return;
    }
    // The frame is stuck to the top while the wall travels; before and after, it scrolls.
    const top = sectionTop - sy + clamp(sy - sectionTop, 0, range);
    const mid = frameH * 0.47; // the middle of what the island leaves in view
    const reach = frameH * 0.4;
    for (const c of cols) {
      for (const t of c.tiles) {
        if (t.top === undefined || t.height === undefined) continue;
        const d = Math.abs(top + c.y + t.top + t.height / 2 - mid) / reach;
        // A narrow bell: one photograph to a column is well up at a time, and neighbours
        // passing the middle together hand over without crowding their gutter.
        const bell = d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d);
        const k = bell * bell;
        const was = near.get(t) ?? 0;
        if (k < 0.004) {
          if (was) {
            t.link.style.removeProperty('--near');
            near.delete(t);
          }
          continue;
        }
        if (Math.abs(k - was) < 0.004) continue;
        t.link.style.setProperty('--near', k.toFixed(3));
        near.set(t, k);
      }
    }
  };
  const paint = (c: Col) => (c.el.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, 0)`);
  let raf = 0;
  let last = 0;
  let held = false;

  const tick = (now: number) => {
    raf = 0;
    if (held) return;
    const dt = Math.min(64, now - last || 16);
    last = now;
    const sy = scrollY; // read before the columns are written to
    const p = progress(sy);
    let moving = false;
    for (const c of cols) {
      const target = -p * c.travel;
      const y = Math.abs(target - c.y) < 0.3 ? target : c.y + (target - c.y) * (1 - Math.exp(-dt / c.lag));
      if (y !== c.y) {
        c.y = y;
        paint(c);
      }
      if (y !== target) moving = true;
    }
    loupe(sy);
    if (moving) raf = requestAnimationFrame(tick);
  };
  const kick = () => {
    if (raf || held || still) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  /** Put every column (or one) where the scroll says, at once. */
  const snap = (only?: Col) => {
    const sy = scrollY;
    const p = progress(sy);
    for (const c of only ? [only] : cols) {
      c.y = -p * c.travel;
      paint(c);
    }
    loupe(sy);
  };

  // The title stays behind the wall and drifts up slowly, so the photographs pass over it
  // (nearer things move faster) until it has gone.
  let rise = -1;
  const liftHead = () => {
    const v = still ? 0 : Math.round(clamp(scrollY - sectionTop, 0, 4 * head.offsetHeight) * 0.3);
    if (v === rise) return;
    rise = v;
    root.style.setProperty('--rise', `${v}px`);
  };

  /* ── The arrival close-up ── */
  let mode: 'focus' | 'pulling' | 'wall' = 'wall';
  let hero: { t: Tile; img: HTMLImageElement } | null = null;
  let pulls: Animation[] = [];

  const setMode = (m: typeof mode) => {
    mode = m;
    root.dataset.mode = m === 'focus' ? 'focus' : 'wall';
  };

  /** The close-up's rectangle: as tall as the screen allows between the corners and the
      island, centred, unless that would cover the title; then the band below the title. */
  const focusRect = (t: Tile) => {
    const f = frame.getBoundingClientRect();
    const text = head.querySelector('[data-head-text]')?.getBoundingClientRect();
    const island = document.querySelector<HTMLElement>('[data-island]');
    // The island's resting place, not its rect: on arrival it may still be rising.
    const islandTop = island ? innerHeight - (parseFloat(getComputedStyle(island).bottom) || 0) - island.offsetHeight : innerHeight;
    const edge = parseFloat(getComputedStyle(colsEl).paddingLeft) || 16;
    const bottom = islandTop - 18;
    const box = (top: number) => {
      const maxH = Math.max(160, bottom - top);
      const maxW = f.width - 2 * edge;
      let h = maxH;
      let w = h * t.ratio;
      if (w > maxW) [w, h] = [maxW, maxW / t.ratio];
      return new DOMRect(f.left + (f.width - w) / 2, top + (maxH - h) / 2, w, h);
    };
    const tall = box(f.top + 52);
    if (!text || tall.left > text.right + 24) return tall;
    // Beside the title rather than under it, if there is room.
    const beside = new DOMRect(text.right + 24, tall.top, tall.width, tall.height);
    if (beside.right <= f.right - edge) return beside;
    return box(text.bottom + 22);
  };

  const visible = (r: DOMRectReadOnly, margin = 0.25) =>
    r.bottom > -innerHeight * margin && r.top < innerHeight * (1 + margin) && r.right > -innerWidth * margin && r.left < innerWidth * (1 + margin);

  /** Push the wall back around tile t and show its photograph large (no animation). */
  const stageFocus = (t: Tile) => {
    const rect = focusRect(t);
    const from = t.li.getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    const zoom = rect.height / from.height;
    const scale = (1 + (zoom - 1) * 0.35).toFixed(3);
    for (const other of tiles) {
      if (other === t) continue;
      const r = other.li.getBoundingClientRect();
      if (!visible(r, 0.6)) {
        other.link.style.transform = other.link.style.opacity = '';
        continue;
      }
      // Close enough that the nearest neighbours still show at the edges, in the dark.
      const p = pushOf(r, from, rect, 0.66);
      other.link.style.transform = `translate(${p.dx.toFixed(1)}px, ${p.dy.toFixed(1)}px) scale(${scale})`;
      other.link.style.opacity = '0.3';
    }
    const img = hero?.img ?? document.createElement('img');
    Object.assign(img.style, {
      left: `${(rect.left - f.left).toFixed(1)}px`,
      top: `${(rect.top - f.top).toFixed(1)}px`,
      width: `${rect.width.toFixed(1)}px`,
      height: `${rect.height.toFixed(1)}px`,
    });
    if (!hero) {
      img.className = 'hero';
      img.alt = ''; // the photograph is described on its tile
      img.decoding = 'async';
      img.setAttribute('fetchpriority', 'high');
      const sizes = `${Math.ceil(rect.width)}px`;
      if (preloaded && preloaded.id === t.link.dataset.id) {
        // The small file the page started loading early; the sharp one replaces it once it is
        // decoded (the develop blur covers the step up).
        img.src = preloaded.src;
        img.addEventListener(
          'load',
          () => {
            const sharp = new Image();
            sharp.sizes = sizes;
            sharp.srcset = t.img.srcset;
            sharp.src = t.img.src;
            sharp
              .decode()
              .then(() => {
                if (!img.isConnected) return;
                img.sizes = sizes;
                img.srcset = sharp.srcset;
              })
              .catch(() => {});
          },
          { once: true },
        );
      } else {
        img.sizes = sizes;
        img.srcset = t.img.srcset;
        img.src = t.img.src;
      }
      img.style.setProperty('--c', t.color);
      img.addEventListener('load', () => (img.dataset.loaded = ''), { once: true });
      img.addEventListener('error', () => (img.dataset.loaded = ''), { once: true });
      img.addEventListener('click', () => viewer?.open(t.index));
      frame.append(img);
      hero = { t, img };
      t.link.style.visibility = 'hidden';
    }
  };

  const enterFocus = () => {
    const f = frame.getBoundingClientRect();
    const cx = f.left + f.width / 2;
    const cy = f.top + f.height * 0.55;
    // From the narrower columns, so that stepping back reads as the camera pulling away.
    const widths = cols.map((c) => c.width).sort((a, b) => a - b);
    const narrow = widths[Math.floor((widths.length - 1) / 2)] ?? Infinity;
    let best: Tile | null = null;
    let bestD = Infinity;
    for (const t of tiles) {
      if (cols[t.col]!.width > narrow + 1) continue;
      const r = t.li.getBoundingClientRect();
      if (r.bottom < f.top || r.top > f.bottom) continue;
      const d = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
      if (d < bestD) [best, bestD] = [t, d];
    }
    if (!best) return;
    // The photograph already loading for the close-up takes that place on the wall.
    const early = preloaded?.id;
    const ready = early ? tiles.find((t) => t.link.dataset.id === early) : undefined;
    if (ready && ready !== best) {
      trade(ready, best);
      measure();
      snap();
      best = ready;
    }
    stageFocus(best);
    setMode('focus');
  };

  /** Swap two photographs' places on the wall. */
  const trade = (a: Tile, b: Tile) => {
    const ca = cols[a.col]!;
    const cb = cols[b.col]!;
    const ia = ca.tiles.indexOf(a);
    const ib = cb.tiles.indexOf(b);
    ca.tiles[ia] = b;
    cb.tiles[ib] = a;
    [a.col, b.col] = [b.col, a.col];
    const mark = document.createComment('');
    a.li.replaceWith(mark);
    b.li.replaceWith(a.li);
    mark.replaceWith(b.li);
  };

  /** Clear the close-up entirely: the wall at rest. */
  const endFocus = () => {
    const done = pulls;
    pulls = [];
    for (const a of done) a.cancel();
    if (hero) {
      hero.img.remove();
      hero.t.link.style.visibility = '';
    }
    hero = null;
    for (const t of tiles) t.link.style.transform = t.link.style.opacity = '';
    if (mode !== 'wall') setMode('wall');
    held = false;
    kick();
  };

  /** The camera pulls back: the photograph settles into its place and the wall slides in. */
  const leaveFocus = () => {
    if (mode !== 'focus' || !hero) return;
    if (reducedMotion()) {
      endFocus();
      return;
    }
    setMode('pulling');
    held = true; // the columns wait for the camera, then catch up with any scrolling
    const { t, img } = hero;
    const home = t.li.getBoundingClientRect();
    const at = img.getBoundingClientRect();
    const fly = img.animate([{ transform: 'none' }, { transform: flip(home, at) }], {
      duration: PULL_MS,
      easing: EASE_IN_OUT,
      fill: 'forwards',
    });
    pulls.push(fly);
    const cx = home.left + home.width / 2;
    const cy = home.top + home.height / 2;
    const moving = tiles.filter((x) => x !== t && x.link.style.transform);
    const far = Math.max(1, ...moving.map((x) => Math.hypot(x.li.getBoundingClientRect().left - cx, x.li.getBoundingClientRect().top - cy)));
    for (const x of moving) {
      const r = x.li.getBoundingClientRect();
      const start = { transform: x.link.style.transform, opacity: x.link.style.opacity || '1' };
      x.link.style.transform = x.link.style.opacity = '';
      pulls.push(
        x.link.animate([start, { opacity: 1, offset: 0.62 }, { transform: 'none', opacity: 1 }], {
          duration: PULL_MS,
          delay: (Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy) / far) * 110,
          easing: PULL_EASE,
          fill: 'backwards',
        }),
      );
    }
    fly.finished.then(
      () => {
        if (mode === 'pulling') endFocus();
      },
      () => {},
    );
  };

  /* ── Input ── */
  addEventListener(
    'scroll',
    () => {
      liftHead();
      if (mode === 'focus') leaveFocus();
      kick();
    },
    { passive: true },
  );
  addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
      if (mode === 'pulling') {
        event.preventDefault(); // one deliberate step back, not a scroll as well
        return;
      }
      if (mode !== 'focus') return;
      // Sideways swipes belong to the island (moving between rooms).
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || Math.abs(event.deltaY) < 1) return;
      event.preventDefault();
      leaveFocus();
    },
    { passive: false },
  );
  let touchStart: { x: number; y: number } | null = null;
  addEventListener('touchstart', (e) => (touchStart = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY }), { passive: true });
  addEventListener(
    'touchmove',
    (e) => {
      if (mode !== 'focus' || !touchStart) return;
      const p = e.touches[0]!;
      if (Math.hypot(p.clientX - touchStart.x, p.clientY - touchStart.y) > 12) leaveFocus();
    },
    { passive: true },
  );
  // The close-up reads as something to close: a click beside the photograph steps back too
  // (on the photograph itself it opens it), and so does Escape.
  frame.addEventListener(
    'click',
    (event) => {
      if (mode !== 'focus' || !hero || event.target === hero.img) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopPropagation(); // not an open of the photograph that happened to be under it
      leaveFocus();
    },
    true,
  );
  document.addEventListener('keydown', (event) => {
    if (mode !== 'focus' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      leaveFocus();
      return;
    }
    const el = event.target as HTMLElement;
    if (el.closest('input, textarea, [contenteditable], a, button, dialog[open]')) return;
    if (['ArrowDown', 'ArrowRight', 'PageDown', ' ', 'End'].includes(event.key)) {
      event.preventDefault();
      leaveFocus();
    }
  });

  /** Where a tile's top will be once its column has caught up with the scroll (columns ease,
      so where it is drawn right now may be on its way somewhere else). */
  const settledTop = (t: Tile) => {
    if (still) return t.li.getBoundingClientRect().top;
    return frame.getBoundingClientRect().top - progress() * cols[t.col]!.travel + t.li.offsetTop;
  };

  // Keyboard: Tab follows each column top to bottom; arrows move across the wall.
  // A photograph under the pointer lifts off the wall: it grows by the same distance whatever its
  // size (a little more than the gap, on its longer side), so it clearly comes forward and only
  // just meets its neighbours' edges, and only a transform changes. Measured once per photograph,
  // on first approach.
  const liftOf = (link: HTMLElement) => {
    if (link.style.getPropertyValue('--lift')) return;
    const gap = parseFloat(getComputedStyle(colsEl).columnGap) || 12;
    const long = Math.max(link.offsetWidth, link.offsetHeight) || 1;
    link.style.setProperty('--lift', (1 + (2 * 1.1 * gap) / long).toFixed(4));
  };
  colsEl.addEventListener('pointerover', (event) => {
    const link = (event.target as Element).closest<HTMLElement>('.tile-link');
    if (link) liftOf(link);
  });
  // Keyboard focus is shown the same way: the photograph lifts (no ring).
  colsEl.addEventListener('focusin', (event) => {
    const link = (event.target as Element).closest<HTMLElement>('.tile-link');
    if (link) liftOf(link);
  });

  colsEl.addEventListener('keydown', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('[data-photo-link]');
    if (!link || event.altKey || event.ctrlKey || event.metaKey) return;
    const t = tiles[Number(link.dataset.index)]!;
    const col = cols[t.col]!;
    const k = col.tiles.indexOf(t);
    let next: Tile | undefined;
    if (event.key === 'ArrowDown') next = col.tiles[k + 1];
    else if (event.key === 'ArrowUp') next = col.tiles[k - 1];
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const side = cols[t.col + (event.key === 'ArrowRight' ? 1 : -1)];
      if (side) {
        const y = settledTop(t) + t.li.offsetHeight / 2;
        let bestD = Infinity;
        for (const s of side.tiles) {
          const d = Math.abs(settledTop(s) + s.li.offsetHeight / 2 - y);
          if (d < bestD) [next, bestD] = [s, d];
        }
      }
    } else return;
    event.preventDefault();
    next?.link.focus({ preventScroll: true }); // the wall brings it into view itself
  });
  // A focused photograph is always brought into view (the browser cannot work out where a
  // drifting column will be, so the wall does it).
  colsEl.addEventListener('focusin', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('[data-photo-link]');
    if (!link || document.querySelector('dialog[open]')) return;
    if (mode !== 'wall') endFocus();
    const t = tiles[Number(link.dataset.index)]!;
    const top = settledTop(t);
    const f = frame.getBoundingClientRect();
    if (top >= f.top + 8 && top + t.li.offsetHeight <= f.bottom - 96) {
      snap(cols[t.col]); // it is in view where its column settles: put the column there now
      return;
    }
    bring(t.index, true);
  });

  /* ── The wall, as the viewer sees it ── */
  function bring(i: number, onlyItsColumn = false) {
    const t = tiles[i];
    if (!t) return;
    if (still) {
      t.li.scrollIntoView({ block: 'center', behavior: 'instant' });
      return;
    }
    const col = cols[t.col]!;
    let target = scrollY;
    if (col.travel > 0) {
      const want = frameH / 2 - (t.li.offsetTop + t.li.offsetHeight / 2);
      target = sectionTop + clamp(-want / col.travel, 0, 1) * range;
      scrollTo({ top: target, behavior: 'instant' });
    }
    liftHead();
    snap(onlyItsColumn ? col : undefined);
    kick();
    // Focusing with Tab, the browser then scrolls the element "into view" by its own reckoning,
    // as if it moved with the page. Before the next frame is drawn, put the page back.
    requestAnimationFrame(() => {
      if (Math.abs(scrollY - target) < 1) return;
      scrollTo({ top: target, behavior: 'instant' });
      liftHead();
      snap(onlyItsColumn ? col : undefined);
      kick();
    });
  }

  const wall: Wall = {
    tiles,
    rectOf: (i) => tiles[i]!.li.getBoundingClientRect(),
    bring: (i) => bring(i),
    hide(i, hidden) {
      const t = tiles[i];
      if (t) t.link.style.visibility = hidden ? 'hidden' : '';
    },
    push(i, from, to, o) {
      const moving = tiles.flatMap((t) => {
        if (t.index === i) return [];
        const r = t.li.getBoundingClientRect();
        return visible(r) ? [{ t, r, p: pushOf(r, from, to, o.spread) }] : [];
      });
      const far = Math.max(1, ...moving.map((m) => m.p.distance));
      return moving.map(({ t, p }) => {
        // Start from wherever the tile is drawn now (it may still be in the close-up).
        const now = getComputedStyle(t.link);
        const start = { transform: now.transform, opacity: now.opacity };
        for (const a of t.link.getAnimations()) a.cancel();
        return t.link.animate(
          [start, { transform: `translate(${p.dx.toFixed(1)}px, ${p.dy.toFixed(1)}px) scale(${o.scale})`, opacity: o.opacity }],
          { duration: o.duration, delay: (o.delay ?? 0) + (p.distance / far) * o.stagger, easing: o.easing, fill: 'both' },
        );
      });
    },
    gather(i, from, to, o) {
      for (const t of tiles) for (const a of t.link.getAnimations()) a.cancel();
      const moving = tiles.flatMap((t) => {
        if (t.index === i) return [];
        const r = t.li.getBoundingClientRect();
        return visible(r) ? [{ t, p: pushOf(r, from, to, o.spread) }] : [];
      });
      const far = Math.max(1, ...moving.map((m) => m.p.distance));
      return moving.map(({ t, p }) =>
        t.link.animate(
          [
            { transform: `translate(${p.dx.toFixed(1)}px, ${p.dy.toFixed(1)}px) scale(${o.scale})`, opacity: o.opacity },
            { transform: 'none', opacity: 1 },
          ],
          { duration: o.duration, delay: (o.delay ?? 0) + (p.distance / far) * o.stagger, easing: o.easing, fill: 'backwards' },
        ),
      );
    },
    hold(on) {
      held = on;
      if (!on) kick();
    },
    hero: () => (hero && mode === 'focus' ? { index: hero.t.index, img: hero.img } : null),
    dropHero() {
      if (!hero) return;
      hero.img.remove();
      hero.t.link.style.visibility = '';
      hero = null;
      const done = pulls;
      pulls = [];
      for (const a of done) a.cancel();
      for (const t of tiles) t.link.style.transform = t.link.style.opacity = '';
      setMode('wall');
    },
  };

  /* ── Start ── */
  measure();
  snap();
  liftHead();
  const deepLink = location.hash.length > 1;
  if (!still && !deepLink && scrollY <= sectionTop + 2) enterFocus();
  root.dataset.staged = '';

  new ResizeObserver(() => {
    const p = progress();
    // Sizes changed: each photograph measures its lift again (when next approached, with a
    // pointer; at once, on a touch screen).
    for (const link of colsEl.querySelectorAll<HTMLElement>('.tile-link')) link.style.removeProperty('--lift');
    measure();
    if (range > 0 && !held) scrollTo({ top: sectionTop + p * range, behavior: 'instant' });
    snap();
    if (mode === 'focus' && hero) stageFocus(hero.t);
  }).observe(frame);

  // A tablet docked to a pointer, or freed from one: the loupe comes or goes with the hover.
  touch.addEventListener('change', () => {
    measure();
    snap();
  });

  const viewer: Viewer | undefined = initViewer(wall);
}
