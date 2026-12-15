/**
 * The lens: About's chronology, one track at a time, laid over the page like a viewfinder.
 *
 * - A track's name (beside its row on the axis, or its row on a phone) opens the lens. The page
 *   recedes behind a scrim, four corner marks open out from the row that was pressed, and the
 *   name flies into a drum of names that turns like a focus ring: the track being read in front,
 *   the next ones turned away below it, and last of all the way back, "About".
 * - The scroll reads through the tracks: the one opened first, then the others. Each is its own
 *   page; scrolling reads down it, holds at its end, and then turns to the next: the drum turns
 *   a notch, the page racks out of focus as the next one focuses in, its thread drawing itself
 *   and each entry developing as the line reaches it, and the bracket on the ruler of years
 *   glides to the new track's years. Every one of these follows the scroll, both ways. Past the
 *   last track, the lens lets go: everything dissolves and the page comes back into focus, and
 *   when the scroll has come to the end the lens closes. Where the scroll comes to rest between
 *   two pages, it settles on the nearer one.
 * - Each entry's bar is its progress: filled for what has happened, with an end mark and the end
 *   date for what has ended, and "now" on what is under way.
 * - The close ring, a click in the dark around the frame, Escape and Back close it the quick
 *   way; a name on the drum goes to that track. Address: /about/?track=<key>.
 *
 * The page scrolls natively all the while (the lens is its own scroll container): nothing is
 * taken from the visitor, and nothing moves unless the scroll does.
 */
import { returnFocus, usingKeyboard } from './focus';
import { EASE_OUT, SOFT_SPRING, reducedMotion } from './motion';
import { setPathState } from './path';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
/** A turn of the drum: slow to start, quick through the middle, settling at the end. */
const turnEase = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Layout {
  vh: number;
  view: number;
  hold: number;
  journey: number;
  out: number;
  starts: number[];
  reads: number[];
  ends: number[];
  total: number;
}

interface Reading {
  /** The page being read (or leaving). */
  k: number;
  /** How far through the journey to the next page (0 when reading). */
  t: number;
  /** How far down the page the reading has come, in pixels. */
  offset: number;
  /** How far the lens has let go, past the last page (0 to 1). */
  out: number;
}

export function initLens() {
  const lens = document.querySelector<HTMLElement>('[data-chrono-lens]');
  const page = document.querySelector<HTMLElement>('[data-about]');
  if (!lens || !page) return;
  const track = lens.querySelector<HTMLElement>('[data-lens-track]')!;
  const frame = lens.querySelector<HTMLElement>('[data-lens-frame]')!;
  const view = lens.querySelector<HTMLElement>('[data-lens-view]')!;
  const scrim = lens.querySelector<HTMLElement>('[data-lens-scrim]')!;
  const drum = lens.querySelector<HTMLElement>('[data-drum]')!;
  const bracket = lens.querySelector<HTMLElement>('[data-ruler-bracket]');
  const mark = lens.querySelector<HTMLElement>('[data-ruler-mark]');
  const next = lens.querySelector<HTMLElement>('[data-lens-next]');
  const nextName = lens.querySelector<HTMLElement>('[data-lens-next-name]');
  const corners = [...lens.querySelectorAll<HTMLElement>('[data-corner]')];
  const slots = new Map([...lens.querySelectorAll<HTMLElement>('[data-drum-slot]')].map((s) => [s.dataset.drumSlot!, s]));
  const pages = new Map([...lens.querySelectorAll<HTMLElement>('[data-lens-page]')].map((p) => [p.dataset.lensPage!, p]));
  const keys = [...pages.keys()];
  const labelOf = (key: string) => slots.get(key)?.querySelector('.drum-item')?.textContent?.trim() ?? key;
  const openers = [...document.querySelectorAll<HTMLButtonElement>('[data-open-track]')];
  const root = document.documentElement;
  const first = Number(lens.dataset.start);
  const last = Number(lens.dataset.end);
  const yearAt = (y: number) => clamp((y - first) / Math.max(1, last - first), 0, 1);

  // "now" and each bar's progress from the visitor's clock, not the build's.
  const today = new Date();
  const now = today.getFullYear() + today.getMonth() / 12;
  for (const beat of lens.querySelectorAll<HTMLElement>('[data-beat]')) {
    const from = Number(beat.dataset.from);
    const to = Number(beat.dataset.to);
    if (!beat.dataset.to) continue;
    const fill = to > from ? clamp((now - from) / (to - from), 0, 1) : 1;
    beat.style.setProperty('--fill', `${(fill * 100).toFixed(2)}%`);
    beat.toggleAttribute('data-ended', now >= to);
  }
  /** The years a track covers, for the ruler's bracket. */
  const spanOf = new Map(
    keys.map((key) => {
      const beats = [...pages.get(key)!.querySelectorAll<HTMLElement>('[data-beat]')];
      const from = Math.min(...beats.map((b) => Number(b.dataset.from)));
      const to = Math.max(...beats.map((b) => (b.dataset.to ? Number(b.dataset.to) : now)));
      return [key, [yearAt(from), yearAt(to)] as const];
    }),
  );

  let seq: string[] = [];
  let isOpen = false;
  let viaKeys = false;
  let pushed = false;
  let layout: Layout | null = null;
  let raf = 0;
  let settledOn = '';
  let flying: Animation[] = [];
  let drawing = 0;
  let generation = 0;
  const stopFlying = () => {
    for (const a of flying) a.cancel();
    flying = [];
    cancelAnimationFrame(drawing);
    drawing = 0;
  };

  /* ── Layout: the scroll laid out as pages and the journeys between them ── */
  const measure = (): Layout => {
    const vh = lens.clientHeight || innerHeight;
    const viewH = view.clientHeight || vh * 0.6;
    const hold = Math.round(vh * 0.16);
    const journey = Math.round(vh * 0.8);
    const out = Math.round(vh * 0.9);
    const starts: number[] = [];
    const reads: number[] = [];
    const ends: number[] = [];
    let y = 0;
    seq.forEach((key, k) => {
      const height = pages.get(key)!.offsetHeight;
      starts.push(y);
      const read = Math.max(0, height - viewH);
      reads.push(read);
      y += hold + read + hold;
      ends.push(y);
      if (k < seq.length - 1) y += journey;
    });
    const total = y + out;
    track.style.height = `${total + vh}px`;
    return { vh, view: viewH, hold, journey, out, starts, reads, ends, total };
  };

  const read = (s: number): Reading => {
    const L = layout!;
    for (let k = 0; k < seq.length; k++) {
      if (s <= L.ends[k]!) return { k, t: 0, offset: clamp(s - L.starts[k]! - L.hold, 0, L.reads[k]!), out: 0 };
      if (k < seq.length - 1 && s < L.starts[k + 1]!) return { k, t: (s - L.ends[k]!) / L.journey, offset: L.reads[k]!, out: 0 };
    }
    const k = seq.length - 1;
    return { k, t: 0, offset: L.reads[k]!, out: clamp((s - L.ends[k]!) / L.out, 0, 1) };
  };

  /* ── Drawing the lens at a reading ── */
  const STEP = 36; // degrees between names on the drum
  const turn = (pos: number) => {
    const size = parseFloat(getComputedStyle(drum).fontSize) || 40;
    const radius = size * 2.1;
    [...seq, 'about'].forEach((key, i) => {
      const slot = slots.get(key)!;
      const a = (i - pos) * STEP;
      const rad = (a * Math.PI) / 180;
      // A notch and a half away, a name has turned out of sight (and out of reach).
      const o = Math.pow(Math.max(0, Math.cos(rad)), 3) * clamp((STEP * 1.5 - Math.abs(a)) / (STEP * 0.5), 0, 1);
      slot.style.transform = `translate3d(0, ${(radius * Math.sin(rad)).toFixed(2)}px, ${(radius * (Math.cos(rad) - 1)).toFixed(2)}px) rotateX(${(-a).toFixed(2)}deg)`;
      slot.style.setProperty('--o', o.toFixed(3));
      slot.style.filter = Math.abs(a) > 1 ? `blur(${Math.min(4, (Math.abs(a) / STEP) * 1.3).toFixed(2)}px)` : '';
      slot.style.visibility = o < 0.01 ? 'hidden' : '';
      slot.toggleAttribute('data-front', Math.abs(a) < STEP / 2);
    });
  };

  const beatsOf = (p: HTMLElement) => [...p.querySelectorAll<HTMLElement>('[data-beat]')];
  /** A page's thread drawn as far as d (0 to 1): the line, then each entry as the line reaches
      it, its bar filling as it develops. */
  const draw = (p: HTMLElement, d: number) => {
    const key = d.toFixed(3);
    if (p.dataset.drawn === key) return;
    p.dataset.drawn = key;
    p.style.setProperty('--draw', d.toFixed(4));
    const height = Math.max(1, p.offsetHeight);
    for (const beat of beatsOf(p)) {
      const at = beat.offsetTop / height;
      beat.style.setProperty('--b', smooth(part(d, at * 0.85, at * 0.85 + 0.3)).toFixed(4));
    }
  };

  /** Where the reading is in time, for the mark on the ruler. */
  const timeAt = (p: HTMLElement, offset: number) => {
    const y = offset + (layout?.view ?? 400) * 0.3;
    const beats = beatsOf(p);
    for (const beat of beats) {
      const top = beat.offsetTop;
      const bottom = top + beat.offsetHeight;
      if (y < bottom || beat === beats.at(-1)) {
        const from = Number(beat.dataset.from);
        const to = beat.dataset.to ? Math.min(Number(beat.dataset.to), Math.max(now, from)) : now;
        return yearAt(from + (to - from) * clamp((y - top) / Math.max(1, bottom - top), 0, 1));
      }
    }
    return spanOf.get(p.dataset.lensPage!)?.[0] ?? 0;
  };

  const render = () => {
    raf = 0;
    if (!isOpen || !layout) return;
    const { k, t, offset, out } = read(lens.scrollTop);
    const still = reducedMotion();
    const vh = layout.vh;
    const active = t > 0.5 ? k + 1 : k;
    seq.forEach((key, i) => {
      const p = pages.get(key)!;
      let o = 0;
      let y = 0;
      let blur = 0;
      let scale = 1;
      let d = 1;
      if (i === k) {
        // The page being read, leaving for the next (t), or letting go at the end (out).
        const gone = Math.max(smooth(part(t, 0, 0.62)), smooth(part(out, 0, 0.75)));
        o = 1 - gone;
        y = -offset - gone * vh * 0.1;
        blur = gone * 10;
        scale = 1 - gone * 0.045;
      } else if (i === k + 1 && t > 0) {
        // The next page coming into focus from just below, its thread drawing itself.
        const come = smooth(part(t, 0.36, 1));
        o = come;
        y = (1 - come) * vh * 0.12;
        blur = (1 - come) * 10;
        scale = 1 + (1 - come) * 0.03;
        d = part(t, 0.42, 1);
      }
      if (still) {
        y = i === k ? -offset : 0;
        blur = 0;
        scale = 1;
        o = o > 0.5 ? 1 : 0;
        d = 1;
      }
      p.style.visibility = o > 0.002 ? '' : 'hidden';
      p.style.opacity = o.toFixed(3);
      p.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      p.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : '';
      p.inert = i !== active || out > 0.5;
      // The first page draws itself on opening (below); after that the scroll draws each page.
      if (o > 0.002 && !(i === 0 && drawing)) draw(p, d);
    });

    // The drum turns a notch on each journey, and to "About" as the lens lets go.
    const pos = k + (t > 0 ? turnEase(t) : 0) + (out > 0 ? turnEase(part(out, 0, 0.8)) : 0);
    turn(still ? Math.round(pos) : pos);

    // The ruler's bracket glides from one track's years to the next; the mark is the reading.
    const here = spanOf.get(seq[k]!)!;
    const there = spanOf.get(seq[k + 1] ?? seq[k]!)!;
    const g = t > 0 ? turnEase(t) : 0;
    const top = here[0] + (there[0] - here[0]) * g;
    const bottom = here[1] + (there[1] - here[1]) * g;
    bracket?.style.setProperty('--b0', `${(top * 100).toFixed(3)}%`);
    bracket?.style.setProperty('--b1', `${(bottom * 100).toFixed(3)}%`);
    const m0 = timeAt(pages.get(seq[k]!)!, offset);
    const m = t > 0 ? m0 + ((there[0] ?? m0) - m0) * g : m0;
    mark?.style.setProperty('--m', `${(m * 100).toFixed(3)}%`);

    // The corners breathe in as the lens refocuses between pages, and open out as it lets go.
    frame.style.setProperty('--breathe', (still ? 0 : Math.sin(Math.PI * clamp(t, 0, 1))).toFixed(4));
    frame.style.setProperty('--release', smooth(out).toFixed(4));
    frame.style.setProperty('--fade', smooth(part(out, 0, 0.6)).toFixed(4));

    // The way on: the next track's name, or About.
    const ahead = t > 0.5 ? k + 1 : k;
    if (nextName) nextName.textContent = seq[ahead + 1] ? labelOf(seq[ahead + 1]!) : 'About';
    next?.style.setProperty('--away', Math.max(Math.sin(Math.PI * clamp(t, 0, 1)), smooth(part(out, 0, 0.4))).toFixed(3));

    // Letting go: the scrim lifts and the page behind comes back into focus, with the scroll.
    lens.style.setProperty('--scrim', (1 - smooth(part(out, 0.1, 1))).toFixed(4));
    root.style.setProperty('--recede', (1 - smooth(part(out, 0.15, 1))).toFixed(4));
    root.classList.toggle('lens-scrub', out > 0);

    // The corner path names the track in view.
    const inView = seq[t > 0.5 ? k + 1 : k]!;
    setPathState(out > 0.5 ? null : [inView]);
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(render);
  };

  /* ── Coming to rest: on a track, never halfway through a turn ──
     Like turning a page: once the scroll has gone a little way into the turn it carries on the
     way it was going, and only a nudge comes back. And one gesture turns one page at most: a
     flick from a track stops at the top of the next one (or the end of the one before), so no
     track is skipped and the lens is never flung shut. */
  let resting = true;
  let floor = 0;
  let ceiling = Number.POSITIVE_INFINITY;
  let lastTop = 0;
  let heading = 1;
  const NUDGE = 0.12;
  const free = () => {
    resting = false;
    floor = 0;
    ceiling = Number.POSITIVE_INFINITY;
  };
  const glide = (top: number) => {
    free();
    lens.scrollTo({ top, behavior: reducedMotion() ? 'instant' : 'smooth' });
  };
  const bound = () => {
    if (!layout) return;
    const { k, t, out } = read(lens.scrollTop);
    if (t > 0 || out > 0) return free();
    floor = k > 0 ? layout.ends[k - 1]! - layout.hold : 0;
    ceiling = k < seq.length - 1 ? layout.starts[k + 1]! : layout.total;
  };
  const settle = () => {
    if (!isOpen || !layout) return;
    resting = true;
    const { k, t, out } = read(lens.scrollTop);
    if (out > 0) {
      if (out > 0.97) void close({ quiet: true });
      else if (heading > 0 ? out > NUDGE : out > 1 - NUDGE) glide(layout.total);
      else glide(layout.ends[k]!);
      return;
    }
    if (t > 0) {
      const onward = heading > 0 ? t > NUDGE : t > 1 - NUDGE;
      glide(onward ? layout.starts[k + 1]! : layout.ends[k]!);
      return;
    }
    // Resting on a page: the address follows it.
    if (seq[k] !== settledOn) {
      settledOn = seq[k]!;
      history.replaceState({ ...history.state, track: settledOn }, '', address(settledOn));
    }
  };
  // A pause in the scroll settles it too: where scrollend is not supported, and as a safety net
  // where it is (a turn must never be left hanging halfway).
  let idle: ReturnType<typeof setTimeout> | undefined;
  lens.addEventListener(
    'scroll',
    () => {
      if (resting) {
        // A new gesture: it may turn one page at most.
        resting = false;
        bound();
      }
      const top = lens.scrollTop;
      if (top > ceiling + 1) lens.scrollTop = ceiling;
      else if (top < floor - 1) lens.scrollTop = floor;
      if (lens.scrollTop !== lastTop) heading = lens.scrollTop > lastTop ? 1 : -1;
      lastTop = lens.scrollTop;
      schedule();
      clearTimeout(idle);
      idle = setTimeout(settle, 240);
    },
    { passive: true },
  );
  lens.addEventListener('scrollend', settle);

  /** Go to a track (from its name on the drum), or back out to About. */
  const goTo = (key: string) => {
    if (!layout) return;
    if (key === 'about') {
      if (reducedMotion()) void close();
      else glide(layout.total);
      return;
    }
    const k = seq.indexOf(key);
    if (k >= 0) glide(layout.starts[k]!);
  };

  /* ── Opening ── */
  const address = (key: string | null) => `${location.pathname}${key ? `?track=${key}` : ''}${location.hash}`;
  let opener: string | null = null;
  const openerOf = (key: string) => openers.find((b) => b.dataset.openTrack === key && b.getClientRects().length > 0);

  const open = (key: string, { animate = true, push = true } = {}) => {
    if (!pages.has(key)) return;
    const turnNow = ++generation;
    stopFlying();
    const start = keys.indexOf(key);
    seq = [...keys.slice(start), ...keys.slice(0, start)];
    // The drum's names, and the way through them with Tab, in the order of this visit.
    for (const k of [...seq, 'about']) drum.append(slots.get(k)!);
    const pressed = openerOf(key);
    const from = pressed?.getBoundingClientRect();
    const fromName = (pressed?.querySelector<HTMLElement>('[data-track-name]') ?? pressed)?.getBoundingClientRect();
    opener = key;
    viaKeys = usingKeyboard();
    for (const b of openers) b.setAttribute('aria-expanded', String(b.dataset.openTrack === key));

    isOpen = true;
    lens.hidden = false;
    for (const p of pages.values()) {
      p.hidden = false;
      delete p.dataset.drawn;
    }
    root.classList.add('lens-open');
    root.classList.remove('lens-scrub');
    root.style.setProperty('--recede', '1');
    page.inert = true;
    layout = measure();
    lens.scrollTop = 0;
    lastTop = 0;
    heading = 1;
    resting = true;
    settledOn = key;
    if (push) {
      history.pushState({ ...history.state, track: key }, '', address(key));
      pushed = true;
    } else history.replaceState({ ...history.state, track: key }, '', address(key));
    render();
    lens.focus({ preventScroll: true });

    if (!animate || reducedMotion()) return;
    // The scrim darkens; the corners open out from the row that was pressed.
    flying.push(scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: EASE_OUT }));
    if (from && from.width > 0) {
      for (const c of corners) {
        const r = c.getBoundingClientRect();
        const atLeft = c.classList.contains('lc-tl') || c.classList.contains('lc-bl');
        const atTop = c.classList.contains('lc-tl') || c.classList.contains('lc-tr');
        const x = (atLeft ? from.left : from.right - r.width) - r.left;
        const y = (atTop ? from.top : from.bottom - r.height) - r.top;
        flying.push(c.animate([{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 820, easing: SOFT_SPRING }));
      }
    } else {
      for (const c of corners) flying.push(c.animate([{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE_OUT }));
    }
    // The name flies from its row into the front of the drum; the rest of the drum develops.
    const front = slots.get(key)!.querySelector<HTMLElement>('.drum-item')!;
    const to = front.getBoundingClientRect();
    if (fromName && fromName.height > 0 && to.height > 0) {
      const scale = fromName.height / to.height;
      flying.push(
        front.animate(
          [
            { transform: `translate(${(fromName.left - to.left).toFixed(1)}px, ${(fromName.top - to.top).toFixed(1)}px) scale(${scale.toFixed(3)})`, transformOrigin: '0 0', opacity: 0.4 },
            { transform: 'none', transformOrigin: '0 0', opacity: 1 },
          ],
          { duration: 760, easing: SOFT_SPRING },
        ),
      );
    }
    const develop: Keyframe[] = [
      { opacity: 0, filter: 'blur(8px)', transform: 'translateY(8px)' },
      { opacity: 1, filter: 'blur(0px)', transform: 'none' },
    ];
    // The names behind it come into focus (their dimming is the drum's own, so only the blur moves).
    const others = [...seq.slice(1), 'about'].map((k) => slots.get(k)!.querySelector<HTMLElement>('.drum-item')!);
    others.forEach((el, i) =>
      flying.push(
        el.animate([{ filter: 'blur(8px)', transform: 'translateY(8px)' }, { filter: 'blur(0px)', transform: 'none' }], {
          duration: 620,
          delay: 260 + i * 90,
          easing: EASE_OUT,
          fill: 'backwards',
        }),
      ),
    );
    for (const el of lens.querySelectorAll<HTMLElement>('.lens-close, .ruler, .page-years, .lens-next')) {
      flying.push(el.animate(develop, { duration: 620, delay: 240, easing: EASE_OUT, fill: 'backwards' }));
    }
    // The first page's thread draws itself down through time.
    const p = pages.get(key)!;
    const began = performance.now() + 300;
    const DRAW = 1300;
    const step = (time: number) => {
      if (turnNow !== generation || !isOpen) return;
      const d = clamp((time - began) / DRAW, 0, 1);
      // Only while the first page is still the one in view, at its top.
      if (lens.scrollTop < (layout?.hold ?? 0) + 4) draw(p, 1 - Math.pow(1 - d, 3));
      else draw(p, 1);
      drawing = d < 1 ? requestAnimationFrame(step) : 0;
    };
    draw(p, 0);
    drawing = requestAnimationFrame(step);
  };

  /* ── Closing ── */
  const close = async ({ quiet = false, fromHistory = false } = {}) => {
    if (!isOpen) return;
    const turnNow = ++generation;
    stopFlying();
    const key = opener;
    if (!quiet && !reducedMotion()) {
      // The quick way out: the lens racks out of focus, its corners close back onto the row it
      // came from, the scrim lifts and the page comes back into focus.
      root.classList.remove('lens-scrub');
      root.style.setProperty('--recede', '0');
      const to = key ? openerOf(key)?.getBoundingClientRect() : undefined;
      const parts = [...lens.querySelectorAll<HTMLElement>('.lens-head, .lens-body, .lens-next')];
      const outs = parts.map((el) =>
        el.animate(
          [
            { opacity: 1, filter: 'blur(0px)', transform: 'none' },
            { opacity: 0, filter: 'blur(6px)', transform: 'scale(0.985)' },
          ],
          { duration: 300, easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' },
        ),
      );
      const fade = scrim.animate([{ opacity: getComputedStyle(scrim).opacity }, { opacity: 0 }], { duration: 460, easing: EASE_OUT, fill: 'forwards' });
      const shut = corners.map((c) => {
        const r = c.getBoundingClientRect();
        if (!to || to.width === 0) return c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
        const atLeft = c.classList.contains('lc-tl') || c.classList.contains('lc-bl');
        const atTop = c.classList.contains('lc-tl') || c.classList.contains('lc-tr');
        const x = (atLeft ? to.left : to.right - r.width) - r.left;
        const y = (atTop ? to.top : to.bottom - r.height) - r.top;
        return c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, opacity: 0 }], {
          duration: 520,
          easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
          fill: 'forwards',
        });
      });
      flying.push(...outs, fade, ...shut);
      await Promise.all([fade, ...shut].map((a) => a.finished.catch(() => {})));
      if (turnNow !== generation) return;
    }
    stopFlying();
    isOpen = false;
    lens.hidden = true;
    root.classList.remove('lens-open', 'lens-scrub');
    root.style.removeProperty('--recede');
    page.inert = false;
    for (const b of openers) b.setAttribute('aria-expanded', 'false');
    setPathState(null);
    for (const p of pages.values()) for (const a of p.getAnimations()) a.cancel();
    if (!fromHistory) {
      if (pushed && history.state?.track) history.back();
      else history.replaceState({ ...history.state, track: null }, '', address(null));
    }
    pushed = false;
    const back = key ? openerOf(key) : undefined;
    returnFocus(back, viaKeys && !quiet);
  };

  /* ── Input ── */
  for (const b of openers) b.addEventListener('click', () => open(b.dataset.openTrack!));
  lens.addEventListener('click', (event) => {
    const el = event.target as Element;
    if (el.closest('[data-lens-close]') || el === scrim) {
      void close();
      return;
    }
    const go = el.closest<HTMLElement>('[data-lens-go]');
    if (go) {
      goTo(go.dataset.lensGo!);
      return;
    }
    if (el.closest('[data-lens-next]') && layout) {
      const { k, t } = read(lens.scrollTop);
      const ahead = t > 0.5 ? k + 1 : k;
      goTo(seq[ahead + 1] ?? 'about');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen || event.defaultPrevented) return;
    if (root.classList.contains('sheet-open')) return; // a coursework sheet closes first
    event.preventDefault();
    void close();
  });
  addEventListener('popstate', (event) => {
    const want = (event.state as { track?: string | null } | null)?.track ?? null;
    if (want && pages.has(want)) {
      if (!isOpen) open(want, { push: false });
      else if (seq.includes(want) && seq[read(lens.scrollTop).k] !== want) goTo(want);
    } else if (isOpen) {
      pushed = false;
      void close({ fromHistory: true });
    }
  });
  addEventListener('resize', () => {
    if (!isOpen || !layout) return;
    const { k, offset } = read(lens.scrollTop);
    layout = measure();
    lens.scrollTop = layout.starts[k]! + layout.hold + Math.min(offset, layout.reads[k]!);
    schedule();
  });

  // A coursework sheet opened from a track sits over the lens: the lens waits behind it, out of
  // reach, and the page under both stays out of reach when the sheet closes.
  new MutationObserver(() => {
    const sheet = root.classList.contains('sheet-open');
    lens.inert = sheet;
    if (!sheet && isOpen) page.inert = true;
  }).observe(root, { attributes: true, attributeFilter: ['class'] });

  // Arriving at a track's address: the lens is open on it.
  const initial = new URL(location.href).searchParams.get('track');
  if (initial && pages.has(initial)) open(initial, { animate: false, push: false });
}
