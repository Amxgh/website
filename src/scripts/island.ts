/**
 * Island behaviour.
 * - Announces which room is pointed at or focused ("island:hint"); the home page rewrites its
 *   greeting.
 * - The glass (scripts/glass.ts): maps drawn for the island's real size, so its rim bends the
 *   page behind it evenly, redrawn when it changes size.
 * - The drop over the current room is a liquid, moved by springs frame by frame (only while it
 *   moves):
 *   · its two edges are separate springs, the one in front quicker than the one behind, so it
 *     stretches as it travels, thins as it stretches, and draws together as it arrives;
 *   · pressed, it lifts and swells (overshooting a little, like jelly) and magnifies what is
 *     under it; it lifts a little while it travels and settles back down;
 *   · dragged along the island it follows the finger, and settles on the room it is let go
 *     over; pressing another room sends it there at once;
 *   · between pages it carries on from where it was, with the speed it had.
 * - A glint on the drop's rim faces the pointer.
 * - `held` (the hover size carried across a page change) is dropped once the pointer moves.
 */
import { Spring, aimFilter, capsuleMap, hasCapsuleMap, setRefraction, type GlassMap } from './glass';
import { hrefOf } from './quiet-links';

let ready = false;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The edge in front, and the edge behind: slow, viscous, settling without a bounce. */
const LEAD = { stiffness: 92, damping: 17 };
const TRAIL = { stiffness: 48, damping: 12.5 };
/** Lifting and setting down: a little overshoot. */
const LIFT = { stiffness: 175, damping: 15 };
const PRESSED = 1.22;
const TRAVELLING = 1.1;
/** The drop splits colour a little more than the bar (it is thicker glass, seen closer). */
const LENS_SPREAD = [1, 0.93, 0.86];

interface Edges {
  left: number;
  right: number;
}

interface Carried {
  l: number;
  r: number;
  vl?: number;
  vr?: number;
  lift?: number;
  vlift?: number;
  /** When it was handed over (stale hand-overs are ignored). */
  t?: number;
}

export function initIsland() {
  if (ready) return;
  ready = true;
  const island = document.querySelector<HTMLElement>('[data-island]');
  if (!island) return;
  island.dataset.noSwipe = ''; // sideways movement here moves the drop, not the page
  const wrap = island.querySelector<HTMLElement>('[data-rooms]')!;
  const links = [...island.querySelectorAll<HTMLAnchorElement>('a[data-room]')];
  const lens = island.querySelector<HTMLElement>('[data-lens]');
  const current = links.findIndex((l) => l.hasAttribute('aria-current'));
  const refract = document.documentElement.classList.contains('refract');
  const barFilter = island.querySelector<SVGFilterElement>('[data-filter="bar"]');
  const lensFilter = island.querySelector<SVGFilterElement>('[data-filter="lens"]');
  const lensImage = lensFilter?.querySelector('feImage') ?? null;

  const hint = (room: string | null) => window.dispatchEvent(new CustomEvent('island:hint', { detail: room }));
  for (const link of links) {
    link.addEventListener('pointerenter', () => hint(link.dataset.room ?? null));
    link.addEventListener('focus', () => hint(link.dataset.room ?? null));
    link.addEventListener('blur', () => hint(null));
  }
  island.addEventListener('pointerleave', () => {
    hint(null);
    island.classList.remove('held');
  });
  if (island.classList.contains('held')) {
    const drop = (event: PointerEvent) => {
      if (!island.contains(event.target as Node)) island.classList.remove('held');
      removeEventListener('pointermove', drop);
    };
    addEventListener('pointermove', drop);
  }

  /* ── Geometry, in the rooms' own coordinates (unaffected by the island's hover scale) ── */
  const edgesOf = (i: number): Edges => ({ left: links[i]!.offsetLeft, right: links[i]!.offsetLeft + links[i]!.offsetWidth });
  const toLocal = (clientX: number) => {
    const r = wrap.getBoundingClientRect();
    return (clientX - r.left) * (wrap.offsetWidth / (r.width || 1));
  };
  const nearest = (x: number) => {
    let best = 0;
    let bestDistance = Infinity;
    links.forEach((l, i) => {
      const d = Math.abs(l.offsetLeft + l.offsetWidth / 2 - x);
      if (d < bestDistance) [best, bestDistance] = [i, d];
    });
    return best;
  };

  /* ── The glass: maps for the bar's and the drop's real sizes ── */
  let lensMap: GlassMap | null = null;
  let mapTimer = 0;
  const drawMaps = () => {
    if (!refract || !barFilter || !lensFilter) return;
    const w = island.offsetWidth;
    const h = island.offsetHeight;
    if (!w || !h) return;
    // A narrow rim: the bar stays calm over text and photographs.
    const bar = capsuleMap(w, h, Math.min(h * 0.32, 12), 8);
    aimFilter(barFilter, bar, 2 * bar.depth, { width: w, height: h });
    if (lens && current >= 0) {
      // The drop is small: a thin rim and a slight bend, or the label itself gets pulled in.
      const lh = lens.offsetHeight || h - 10;
      const lw = links[current]!.offsetWidth || lh * 2;
      lensMap = capsuleMap(lw, lh, Math.min(lh * 0.28, 8), 2.5);
      aimFilter(lensFilter, lensMap, 2 * lensMap.depth, { width: lw, height: lh }, LENS_SPREAD);
    }
    island.dataset.glass = '';
  };
  const redrawSoon = () => {
    window.clearTimeout(mapTimer);
    mapTimer = window.setTimeout(drawMaps, 120);
  };
  /** Drawing the maps is real work on a slow phone (a few hundred milliseconds): the first time
      in a visit it waits for the page to be idle, not arriving (until then the glass is simply
      frosted); after that the maps are remembered (glass.ts) and a new room applies them at
      once. */
  const drawWhenIdle = () => {
    const draw = () => {
      if (hasCapsuleMap(island.offsetWidth, island.offsetHeight, Math.min(island.offsetHeight * 0.32, 12), 8)) drawMaps();
      else if (typeof requestIdleCallback === 'function') requestIdleCallback(() => drawMaps(), { timeout: 2500 });
      else setTimeout(drawMaps, 300); // Safari
    };
    // Not while the island rises into place on a first visit: refraction is re-rendered on every
    // frame the glass moves, and the arrival is better spent on the page.
    const arriving = island.getAnimations().find((a) => (a as CSSAnimation).animationName === 'island-in' && a.playState !== 'finished');
    if (arriving) arriving.finished.then(draw, draw);
    else draw();
  };

  addEventListener('pageswap', () => {
    try {
      sessionStorage.setItem('island-held', island.matches(':hover') ? '1' : '');
    } catch {
      /* storage unavailable */
    }
  });

  if (!lens || current < 0) {
    drawWhenIdle();
    new ResizeObserver(redrawSoon).observe(island);
    return;
  }

  /* ── The drop ── */
  const home = edgesOf(current);
  const L = new Spring(home.left, LEAD.stiffness, LEAD.damping);
  const R = new Spring(home.right, LEAD.stiffness, LEAD.damping);
  const lift = new Spring(1, LIFT.stiffness, LIFT.damping);
  let pressing = false;
  let dragging = false;

  /* The glint faces the pointer: its angle from the drop's centre, on the drop's rim. */
  let pointer: { x: number; y: number } | null = null;
  const aimGlint = () => {
    if (!pointer) return;
    const r = lens.getBoundingClientRect();
    const a = Math.atan2(pointer.y - (r.top + r.height / 2), pointer.x - (r.left + r.width / 2));
    lens.style.setProperty('--gx', `${(50 + 50 * Math.cos(a)).toFixed(1)}%`);
    lens.style.setProperty('--gy', `${(50 + 50 * Math.sin(a)).toFixed(1)}%`);
  };
  let aimFrame = 0;
  addEventListener(
    'pointermove',
    (event) => {
      pointer = { x: event.clientX, y: event.clientY };
      if (!aimFrame)
        aimFrame = requestAnimationFrame(() => {
          aimFrame = 0;
          aimGlint();
        });
    },
    { passive: true },
  );

  const render = () => {
    const l = L.value;
    const r = R.value;
    const w = Math.max(6, r - l);
    const k = lift.value;
    const rest = Math.max(6, R.target - L.target);
    // A liquid keeps its volume: stretched, it thins; squeezed, it fattens a little.
    const sy = Math.min(1.08, Math.max(0.74, Math.sqrt(rest / w)));
    const up = Math.min(1, Math.max(0, (k - 1) / (PRESSED - 1)));
    lens.style.setProperty('--ll', `${l.toFixed(2)}px`);
    lens.style.setProperty('--lr', `${r.toFixed(2)}px`);
    lens.style.setProperty('--lift', k.toFixed(4));
    lens.style.setProperty('--sy', sy.toFixed(4));
    lens.style.setProperty('--clear', up.toFixed(3));
    lens.toggleAttribute('data-lifted', up > 0.04);
    // The labels in the bar give way exactly where the drop is (it shows them itself), except
    // while a page change carries it (Base.astro): then it is plain glass over whole labels.
    if (!lens.hasAttribute('data-carried')) {
      const c = (l + r) / 2;
      const half = (w / 2) * k + 1;
      wrap.style.setProperty('--cl', `${(c - half).toFixed(1)}px`);
      wrap.style.setProperty('--cr', `${(c + half).toFixed(1)}px`);
    }
    // Lifted, the glass bends more, and its colour splits more, at the rim.
    if (lensMap && lensFilter && lensImage) {
      lensImage.setAttribute('width', w.toFixed(1));
      setRefraction(lensFilter, 2 * lensMap.depth * (1 + 0.7 * up), LENS_SPREAD);
    }
    aimGlint();
  };

  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
    last = now;
    // The edge on the side the drop is heading for leads; the other trails.
    const heading = (L.target + R.target - L.value - R.value) / 2;
    const [front, back] = heading >= 0 ? [R, L] : [L, R];
    front.stiffness = LEAD.stiffness;
    front.damping = LEAD.damping;
    back.stiffness = TRAIL.stiffness;
    back.damping = TRAIL.damping;
    lift.target = pressing || dragging ? PRESSED : Math.abs(heading) > 3 ? TRAVELLING : 1;
    L.step(dt);
    R.step(dt);
    lift.step(dt);
    render();
    if (L.settled && R.settled && lift.settled && !pressing && !dragging) {
      L.snap();
      R.snap();
      lift.snap();
      render();
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  const run = () => {
    if (reduced()) {
      L.snap();
      R.snap();
      lift.snap(1);
      render();
      return;
    }
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  const goTo = (e: Edges) => {
    L.target = e.left;
    R.target = e.right;
    run();
  };
  const markTarget = (i: number | null) => links.forEach((l, k) => l.classList.toggle('target', k === i && k !== current));

  /* Start: carry on from the previous page if it left the drop moving, else rest here. The
     page's inline script (Base.astro) has already put it where it was before first paint. */
  const resume = () => {
    const raw = lens.dataset.resume;
    if (!raw) return false;
    delete lens.dataset.resume;
    let carried: Carried;
    try {
      carried = JSON.parse(raw) as Carried;
    } catch {
      return false;
    }
    const here = edgesOf(current);
    L.value = carried.l;
    R.value = carried.r;
    L.velocity = carried.vl ?? 0;
    R.velocity = carried.vr ?? 0;
    lift.value = carried.lift ?? 1;
    lift.velocity = carried.vlift ?? 0;
    L.target = here.left;
    R.target = here.right;
    render();
    run();
    return true;
  };
  if (!resume()) {
    L.snap(home.left);
    R.snap(home.right);
    render();
  }
  lens.dataset.ready = '';
  addEventListener('island:resume', () => resume());

  // Leaving: hand the drop's exact state to the next page, so the motion continues.
  addEventListener('pageswap', () => {
    try {
      const state: Carried = { l: L.value, r: R.value, vl: L.velocity, vr: R.velocity, lift: lift.value, vlift: lift.velocity, t: Date.now() };
      sessionStorage.setItem('lens-state', JSON.stringify(state));
    } catch {
      /* the next page glides from the room it came from instead */
    }
  });

  drawWhenIdle();
  // Fonts arriving or the window changing size move the rooms: keep the drop on its room and
  // redraw the glass for the new size.
  let pressed: number | null = null;
  new ResizeObserver(() => {
    redrawSoon();
    if (frame || dragging) return;
    const e = edgesOf(pressed ?? current);
    L.snap(e.left);
    R.snap(e.right);
    render();
  }).observe(wrap);

  /* ── Press: the drop lifts; pressing another room sends it there at once ── */
  let held = false; // the press is still down (not yet released over the room)
  links.forEach((link, i) => {
    link.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      pressing = true;
      run();
      if (i === current) return;
      pressed = i;
      held = true;
      markTarget(i);
      goTo(edgesOf(i));
    });
    // Released over the room: the click that follows changes the page; the drop carries on.
    link.addEventListener('pointerup', () => {
      held = false;
    });
    for (const type of ['pointercancel', 'pointerleave'] as const) {
      link.addEventListener(type, () => {
        if (pressed === i && held && !dragging) {
          // Pressed, then slid off without letting go: the drop goes back.
          pressed = null;
          held = false;
          markTarget(null);
          goTo(edgesOf(current));
        }
      });
    }
  });
  addEventListener('pointerup', () => {
    if (!pressing) return;
    pressing = false;
    run();
  });

  /* ── Drag: the drop follows the finger and settles where it is let go ── */
  let start: { x: number; id: number } | null = null;
  island.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    start = { x: event.clientX, id: event.pointerId };
    pressing = true;
    pointer = { x: event.clientX, y: event.clientY };
    run();
  });
  island.addEventListener('pointermove', (event) => {
    if (!start || event.pointerId !== start.id) return;
    if (!dragging) {
      if (Math.abs(event.clientX - start.x) < 6) return;
      dragging = true;
      island.setPointerCapture(event.pointerId);
      island.classList.add('dragging');
    }
    // The drop takes the width of the room under the finger, centred on the finger.
    const x = toLocal(event.clientX);
    const under = nearest(x);
    const half = links[under]!.offsetWidth / 2;
    const centre = Math.min(wrap.offsetWidth - half, Math.max(half, x));
    markTarget(under);
    goTo({ left: centre - half, right: centre + half });
  });
  const release = (event: PointerEvent) => {
    if (!start || event.pointerId !== start.id) return;
    start = null;
    pressing = false;
    if (!dragging) {
      run();
      return;
    }
    dragging = false;
    island.classList.remove('dragging');
    // Settle on the room under the finger (the drop itself may still be catching up).
    const i = nearest(toLocal(event.clientX));
    if (i === current || event.type === 'pointercancel') {
      pressed = null;
      markTarget(null);
      goTo(edgesOf(current));
      return;
    }
    pressed = i;
    goTo(edgesOf(i));
    location.assign(hrefOf(links[i]!));
  };
  // (After a drag the pointer was captured by the island, so the click it leaves behind lands
  // on the island, not on a link: the drag's own navigation is the only one.)
  island.addEventListener('pointerup', release);
  island.addEventListener('pointercancel', release);
}

/** The drop heads for `link` (used when a swipe moves to another room). */
export function leanTowards(link: HTMLElement): Animation | undefined {
  link.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true }));
  return undefined;
}
