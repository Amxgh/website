/**
 * The lens: About's chronology, one track at a time, laid over the page like a viewfinder.
 *
 * - A track's name (beside its row on the axis, or its row on a phone), or the chronology's own
 *   heading, opens the lens. The page recedes behind a scrim, four corner marks open out from
 *   what was pressed, and a track's name flies into a drum of names that turns like a focus
 *   ring: the track being read in front, the next ones turned away below it, and last of all the
 *   way back, "About".
 * - The scroll reads through the tracks: the one opened first, then the others. Each is its own
 *   page, read in three movements:
 *   1. Reading. The page scrolls under the frame as far as it is long, and the dot on the ruler
 *      of years runs the length of the track's bracket, from its first year to its last. Even a
 *      short track takes a little scrolling to read: that is its give.
 *   2. Docked. The dot reaches the end of the bracket and settles there with a pulse, and the
 *      ring around the way on has filled. Scrolling on leans into the turn: the page lifts a
 *      little, the corners draw in, and the next name on the drum leans toward the front.
 *   3. The turn. The drum turns a notch, the page racks out of focus as the next one focuses in,
 *      its thread drawing itself and each entry developing as the line reaches it, and the
 *      bracket glides to the next track's years.
 *   Every one of these follows the scroll, both ways. Past the last track the lens lets go:
 *   everything dissolves and the page comes back into focus, and when the scroll has come to the
 *   end the lens closes. Coming to rest halfway through a turn, it carries on the way it was
 *   going; backing out of a lean, it settles back onto the dot.
 * - Each entry is its story beside its particulars (figures, notes, links, coursework). While the
 *   particulars run on (a list of courses laid out), the story stays in view beside them.
 * - Each entry's bar is its progress: filled for what has happened, with an end mark and the end
 *   date for what has ended, and "now" on what is under way.
 * - The close ring, a click in the dark around the frame, Escape and Back close it the quick
 *   way; a name on the drum goes to that track. Address: /about/?track=<key>, with
 *   #<entry>-<qualification> while a list of courses is laid out (scripts/coursework.ts).
 *
 * The page scrolls natively all the while (the lens is its own scroll container): nothing is
 * taken from the visitor, and nothing moves unless the scroll does.
 */
import { openIn } from './coursework';
import { returnFocus, usingKeyboard } from './focus';
import { EASE_OUT, SOFT_SPRING, reducedMotion } from './motion';
import { setPathState } from './path';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
/** A turn of the drum: slow to start, quick through the middle, settling at the end. */
const turnEase = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** How far the drum turns while the reading leans into a turn, in notches. */
const LEAN = 0.14;

/** A story kept in view beside its particulars: where it sits in its page, and how far it can travel. */
interface Pin {
  el: HTMLElement;
  top: number;
  room: number;
}

interface Layout {
  vh: number;
  view: number;
  lead: number;
  tail: number;
  journey: number;
  out: number;
  starts: number[];
  reads: number[];
  docks: number[];
  ends: number[];
  pins: Pin[][];
  total: number;
}

interface Reading {
  /** The page being read (or leaving). */
  k: number;
  /** How far through the journey to the next page (0 when reading). */
  t: number;
  /** How far down the page the reading has come, in pixels. */
  offset: number;
  /** How far the dot has run along the track's bracket (0 to 1). */
  u: number;
  /** How far the reading leans into the turn, past the dot's dock (0 to 1). */
  lean: number;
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
  const ruler = lens.querySelector<HTMLElement>('[data-ruler]');
  const bracket = lens.querySelector<HTMLElement>('[data-ruler-bracket]');
  const mark = lens.querySelector<HTMLElement>('[data-ruler-mark]');
  const next = lens.querySelector<HTMLElement>('[data-lens-next]');
  const nextName = lens.querySelector<HTMLElement>('[data-lens-next-name]');
  const corners = [...lens.querySelectorAll<HTMLElement>('[data-corner]')];
  const slots = new Map([...lens.querySelectorAll<HTMLElement>('[data-drum-slot]')].map((s) => [s.dataset.drumSlot!, s]));
  const pages = new Map([...lens.querySelectorAll<HTMLElement>('[data-lens-page]')].map((p) => [p.dataset.lensPage!, p]));
  const keys = [...pages.keys()];
  const labelOf = (key: string) => slots.get(key)?.querySelector('.drum-item')?.textContent?.trim() ?? key;
  const openers = [...document.querySelectorAll<HTMLButtonElement>('[data-open-track], [data-open-lens]')];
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
  const beatsOf = (p: HTMLElement) => [...p.querySelectorAll<HTMLElement>('[data-beat]')];
  /** The years a track covers, for the ruler's bracket. */
  const spanOf = new Map(
    keys.map((key) => {
      const beats = beatsOf(pages.get(key)!);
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
  let docked = false;
  let flying: Animation[] = [];
  let drawing = 0;
  let generation = 0;
  const stopFlying = () => {
    for (const a of flying) a.cancel();
    flying = [];
    cancelAnimationFrame(drawing);
    drawing = 0;
  };

  /* ── Layout: the scroll laid out as pages, their docks, and the journeys between them ── */
  /** The stories in a page that can stay in view beside longer particulars (wide screens only). */
  const pinsOf = (p: HTMLElement): Pin[] => {
    const thread = p.querySelector<HTMLElement>('.thread');
    if (!thread) return [];
    return beatsOf(p).flatMap((beat) => {
      const story = beat.querySelector<HTMLElement>('[data-beat-story]');
      const side = beat.querySelector<HTMLElement>('.beat-side');
      const body = beat.querySelector<HTMLElement>('.beat-body');
      if (!story || !side || !body) return [];
      // Only beside its particulars: where they stack below it (a phone), the story scrolls on.
      const beside = Math.abs(side.offsetTop - story.offsetTop) < 4;
      const room = beside ? body.offsetTop + body.offsetHeight - (story.offsetTop + story.offsetHeight) : 0;
      if (room < 24) {
        story.style.translate = '';
        return [];
      }
      return [{ el: story, top: thread.offsetTop + beat.offsetTop + story.offsetTop, room }];
    });
  };

  const measure = (): Layout => {
    const vh = lens.clientHeight || innerHeight;
    const viewH = view.clientHeight || vh * 0.6;
    // A breath at the top of a page; the least scrolling any page takes to read (its give); the
    // lean past the dock before a turn; the turn itself; and the letting go at the end.
    const lead = Math.round(vh * 0.08);
    const least = Math.round(vh * 0.55);
    const tail = Math.round(vh * 0.22);
    const journey = Math.round(vh * 0.8);
    const out = Math.round(vh * 0.9);
    const starts: number[] = [];
    const reads: number[] = [];
    const docks: number[] = [];
    const ends: number[] = [];
    const pins: Pin[][] = [];
    let y = 0;
    seq.forEach((key, k) => {
      const p = pages.get(key)!;
      starts.push(y);
      const read = Math.max(0, p.offsetHeight - viewH);
      reads.push(read);
      y += lead + Math.max(read, least);
      docks.push(y);
      y += tail;
      ends.push(y);
      if (k < seq.length - 1) y += journey;
      pins.push(pinsOf(p));
    });
    const total = y + out;
    track.style.height = `${total + vh}px`;
    return { vh, view: viewH, lead, tail, journey, out, starts, reads, docks, ends, pins, total };
  };

  const read = (s: number): Reading => {
    const L = layout!;
    for (let k = 0; k < seq.length; k++) {
      if (s <= L.ends[k]!) {
        const local = s - L.starts[k]!;
        return {
          k,
          t: 0,
          offset: clamp(local - L.lead, 0, L.reads[k]!),
          u: clamp(local / (L.docks[k]! - L.starts[k]!), 0, 1),
          lean: clamp((s - L.docks[k]!) / L.tail, 0, 1),
          out: 0,
        };
      }
      if (k < seq.length - 1 && s < L.starts[k + 1]!) return { k, t: (s - L.ends[k]!) / L.journey, offset: L.reads[k]!, u: 1, lean: 1, out: 0 };
    }
    const k = seq.length - 1;
    return { k, t: 0, offset: L.reads[k]!, u: 1, lean: 1, out: clamp((s - L.ends[k]!) / L.out, 0, 1) };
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

  /** Keep each story of page i in view while its particulars run on beside it. */
  const pin = (i: number, offset: number) => {
    for (const p of layout?.pins[i] ?? []) {
      const shift = clamp(offset + 20 - p.top, 0, p.room);
      const value = shift > 0.5 ? `0 ${shift.toFixed(1)}px` : '';
      if (p.el.style.translate !== value) p.el.style.translate = value;
    }
  };

  const render = () => {
    raf = 0;
    if (!isOpen || !layout) return;
    const { k, t, offset, u, lean, out } = read(lens.scrollTop);
    const still = reducedMotion();
    const vh = layout.vh;
    const active = t > 0.5 ? k + 1 : k;
    // Leaning into the turn, the page lifts a little, as if about to leave.
    const lift = still ? 0 : lean * 12;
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
        y = -offset - lift - gone * vh * 0.1;
        blur = gone * 10;
        scale = 1 - gone * 0.045;
        pin(i, offset);
      } else if (i === k + 1 && t > 0) {
        // The next page coming into focus from just below, its thread drawing itself.
        const come = smooth(part(t, 0.36, 1));
        o = come;
        y = (1 - come) * vh * 0.12;
        blur = (1 - come) * 10;
        scale = 1 + (1 - come) * 0.03;
        d = part(t, 0.42, 1);
        pin(i, 0);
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

    // The drum leans a little toward the next name, then turns the rest of the notch (and to
    // "About" as the lens lets go).
    const onward = t > 0 ? turnEase(t) : out > 0 ? turnEase(part(out, 0, 0.8)) : 0;
    const pos = k + LEAN * lean + (1 - LEAN) * onward;
    turn(still ? Math.round(pos) : pos);

    // The ruler: the bracket on the track's years, and the dot running its length as the track
    // is read; through a turn both glide on to the next track's years.
    const here = spanOf.get(seq[k]!)!;
    const there = spanOf.get(seq[k + 1] ?? seq[k]!)!;
    const g = t > 0 ? turnEase(t) : 0;
    bracket?.style.setProperty('--b0', `${((here[0] + (there[0] - here[0]) * g) * 100).toFixed(3)}%`);
    bracket?.style.setProperty('--b1', `${((here[1] + (there[1] - here[1]) * g) * 100).toFixed(3)}%`);
    const m = t > 0 ? here[1] + (there[0] - here[1]) * g : here[0] + (here[1] - here[0]) * u;
    mark?.style.setProperty('--m', `${(m * 100).toFixed(3)}%`);
    // Docked: the dot has come to the end of its bracket; it settles there with a pulse.
    const isDocked = t === 0 && u > 0.999;
    if (isDocked !== docked) {
      docked = isDocked;
      ruler?.toggleAttribute('data-docked', docked);
      next?.toggleAttribute('data-docked', docked);
      if (docked && mark && !still) {
        mark.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 520, easing: EASE_OUT });
        mark.animate([{ opacity: 0.95, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(3.2)' }], { duration: 720, easing: EASE_OUT, pseudoElement: '::after' });
      }
    }

    // The corners draw in as the reading leans toward a turn and breathe through it, and open
    // out as the lens lets go.
    const through = clamp(t, 0, 1);
    frame.style.setProperty('--breathe', (still ? 0 : Math.max(0.4 * lean * (1 - through), Math.sin(Math.PI * through))).toFixed(4));
    frame.style.setProperty('--release', smooth(out).toFixed(4));
    frame.style.setProperty('--fade', smooth(part(out, 0, 0.6)).toFixed(4));

    // The way on: the next track's name (or About) beside a ring that fills as the track is read
    // and stands ready once the dot has docked. Through a turn it fades out and back for the next.
    const ahead = t > 0.5 ? k + 1 : k;
    if (nextName) nextName.textContent = seq[ahead + 1] ? labelOf(seq[ahead + 1]!) : 'About';
    if (next) {
      next.style.setProperty('--away', Math.max(Math.sin(Math.PI * through), smooth(part(out, 0, 0.4))).toFixed(3));
      next.style.setProperty('--u', (t > 0.5 ? 0 : u).toFixed(4));
      next.style.setProperty('--ready', (t > 0.5 ? 0 : t > 0 ? 1 : lean).toFixed(4));
    }

    // Letting go: the scrim lifts and the page behind comes back into focus, with the scroll.
    lens.style.setProperty('--scrim', (1 - smooth(part(out, 0.1, 1))).toFixed(4));
    root.style.setProperty('--recede', (1 - smooth(part(out, 0.15, 1))).toFixed(4));
    root.classList.toggle('lens-scrub', out > 0);

    // The corner path names the track in view, and any list of courses laid out in it.
    const inView = seq[active]!;
    const open = openIn(pages.get(inView));
    setPathState(out > 0.5 ? null : [inView, ...(open ? [open.q, ...(open.course ? [open.course] : [])] : [])]);
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(render);
  };

  /* ── Coming to rest: on a track, never halfway through a turn ──
     Like turning a page: once the scroll has gone a little way into the turn it carries on the
     way it was going, and only a nudge comes back. Backing out of a lean, it settles back onto
     the dot. And one gesture turns one page at most: a flick from a track stops at the top of
     the next one (or on the dot of the one before), so no track is skipped and the lens is
     never flung shut. */
  let resting = true;
  let floor = 0;
  let ceiling = Number.POSITIVE_INFINITY;
  let lastTop = 0;
  let heading = 1;
  // A glide's own movement is not the visitor's: it neither sets the heading nor is settled
  // again, until the visitor takes the scroll back.
  let gliding = false;
  const NUDGE = 0.12;
  const free = () => {
    resting = false;
    floor = 0;
    ceiling = Number.POSITIVE_INFINITY;
  };
  const glide = (top: number) => {
    free();
    gliding = true;
    lens.scrollTo({ top, behavior: reducedMotion() ? 'instant' : 'smooth' });
  };
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) lens.addEventListener(type, () => (gliding = false), { passive: true });
  const bound = () => {
    if (!layout) return;
    const { k, t, out } = read(lens.scrollTop);
    if (t > 0 || out > 0) return free();
    floor = k > 0 ? layout.docks[k - 1]! : 0;
    ceiling = k < seq.length - 1 ? layout.starts[k + 1]! : layout.total;
  };
  const rest = (k: number) => {
    // Resting on a page: the address follows it.
    if (seq[k] === settledOn) return;
    settledOn = seq[k]!;
    history.replaceState({ ...history.state, track: settledOn }, '', address(settledOn));
  };
  const settle = () => {
    if (!isOpen || !layout) return;
    resting = true;
    const { k, t, lean, out } = read(lens.scrollTop);
    if (gliding) {
      // A glide has come to rest where it was sent.
      gliding = false;
      if (out > 0.97) void close({ quiet: true });
      else if (t === 0 && out === 0) rest(k);
      if (t === 0 && (out === 0 || out > 0.97)) return;
    }
    if (out > 0) {
      if (out > 0.97) void close({ quiet: true });
      else if (heading > 0 ? out > NUDGE : out > 1 - NUDGE) glide(layout.total);
      else glide(heading > 0 ? layout.ends[k]! : layout.docks[k]!);
      return;
    }
    if (t > 0) {
      if (heading > 0) glide(t > NUDGE ? layout.starts[k + 1]! : layout.ends[k]!);
      else glide(t > 1 - NUDGE ? layout.starts[k + 1]! : layout.docks[k]!);
      return;
    }
    if (lean > 0 && heading < 0) {
      glide(layout.docks[k]!);
      return;
    }
    rest(k);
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
      if (!gliding && lens.scrollTop !== lastTop) heading = lens.scrollTop > lastTop ? 1 : -1;
      lastTop = lens.scrollTop;
      schedule();
      clearTimeout(idle);
      idle = setTimeout(settle, 240);
    },
    { passive: true },
  );
  lens.addEventListener('scrollend', settle);

  /* ── A page that changes height (a list of courses laid out or put away) ──
     The layout is measured again, and the reading stays where it was on its page: on the same
     line while the page grows below it, and on the dot if the page has shrunk past it. */
  const remeasure = () => {
    if (!isOpen || !layout) return;
    const s = lens.scrollTop;
    const { k, t, out } = read(s);
    const old = layout;
    layout = measure();
    let to = s;
    if (t === 0 && out === 0) {
      const local = s - old.starts[k]!;
      const dockOld = old.docks[k]! - old.starts[k]!;
      const dockNew = layout.docks[k]! - layout.starts[k]!;
      to = layout.starts[k]! + (local <= dockOld ? Math.min(local, dockNew) : dockNew + (local - dockOld));
    } else {
      to = layout.ends[k]! + (s - old.ends[k]!);
    }
    if (Math.abs(to - s) > 0.5) lens.scrollTop = to;
    lastTop = lens.scrollTop;
    if (!resting) bound();
    schedule();
  };
  const resized = new ResizeObserver(() => remeasure());
  for (const p of pages.values()) resized.observe(p);

  /** The top of `el` within page p (its own layout, untouched by the lens's transforms). */
  const topIn = (el: HTMLElement, p: HTMLElement) => {
    let y = 0;
    for (let n: HTMLElement | null = el; n && n !== p; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    return y;
  };

  // What has just been laid out or opened comes into view: a list's row up near the top, a
  // course (or its grade) whole, its head kept in view.
  lens.addEventListener('coursework:change', schedule);
  lens.addEventListener('coursework:reveal', (event) => {
    const { el, instant } = (event as CustomEvent<{ el: HTMLElement; instant?: boolean }>).detail;
    if (!isOpen || !el) return;
    remeasure();
    const L = layout!;
    const { k, t, out, offset } = read(lens.scrollTop);
    const p = pages.get(seq[k]!)!;
    if (t > 0 || out > 0 || !p.contains(el)) return;
    const top = topIn(el, p);
    let want = offset;
    if (el.matches('[data-coursework]')) {
      if (top - offset > L.view * 0.5 || top < offset) want = top - L.view * 0.08;
    } else {
      const over = top + el.offsetHeight - (offset + L.view - 32);
      if (over > 0) want = offset + Math.min(over, top - offset - 24);
    }
    want = clamp(want, 0, L.reads[k]!);
    if (Math.abs(want - offset) <= 2) return;
    if (instant) {
      lens.scrollTop = L.starts[k]! + L.lead + want;
      lastTop = lens.scrollTop;
    } else glide(L.starts[k]! + L.lead + want);
  });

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
  /** The lens's address: its track, and a list of courses laid out in it (it goes with the lens). */
  const address = (key: string | null) => {
    const hash = location.hash.slice(1);
    const keep = key && hash && [...(pages.get(key)?.querySelectorAll<HTMLElement>('.q-panel[data-open]') ?? [])].some((el) => el.dataset.qPanel === hash);
    return `${location.pathname}${key ? `?track=${key}` : ''}${keep ? `#${hash}` : ''}`;
  };
  let opener: HTMLElement | null = null;
  const openerOf = (key: string) => openers.find((b) => b.dataset.openTrack === key && b.getClientRects().length > 0);

  const open = (key: string, { animate = true, push = true, from: origin }: { animate?: boolean; push?: boolean; from?: HTMLElement } = {}) => {
    if (!pages.has(key)) return;
    const turnNow = ++generation;
    stopFlying();
    const start = keys.indexOf(key);
    seq = [...keys.slice(start), ...keys.slice(0, start)];
    // The drum's names, and the way through them with Tab, in the order of this visit.
    for (const k of [...seq, 'about']) drum.append(slots.get(k)!);
    const pressed = origin ?? openerOf(key) ?? null;
    const from = pressed?.getBoundingClientRect();
    // A track's name flies into the drum; the chronology's heading opens the frame around itself.
    const fromName = pressed?.dataset.openTrack ? (pressed.querySelector<HTMLElement>('[data-track-name]') ?? pressed).getBoundingClientRect() : undefined;
    opener = pressed;
    viaKeys = usingKeyboard();
    for (const b of openers) b.setAttribute('aria-expanded', String(b === pressed));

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
    docked = false;
    ruler?.removeAttribute('data-docked');
    next?.removeAttribute('data-docked');
    if (push) {
      history.pushState({ ...history.state, track: key }, '', address(key));
      pushed = true;
    } else history.replaceState({ ...history.state, track: key }, '', address(key));
    render();
    lens.focus({ preventScroll: true });

    if (!animate || reducedMotion()) return;
    // The scrim darkens; the corners open out from what was pressed.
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
    const flies = !!(fromName && fromName.height > 0 && to.height > 0);
    if (flies) {
      const scale = fromName!.height / to.height;
      flying.push(
        front.animate(
          [
            { transform: `translate(${(fromName!.left - to.left).toFixed(1)}px, ${(fromName!.top - to.top).toFixed(1)}px) scale(${scale.toFixed(3)})`, transformOrigin: '0 0', opacity: 0.4 },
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
    const others = [...(flies ? seq.slice(1) : seq), 'about'].map((k) => slots.get(k)!.querySelector<HTMLElement>('.drum-item')!);
    others.forEach((el, i) =>
      flying.push(
        el.animate([{ filter: 'blur(8px)', transform: 'translateY(8px)' }, { filter: 'blur(0px)', transform: 'none' }], {
          duration: 620,
          delay: (flies ? 260 : 120) + i * 90,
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
      if (lens.scrollTop < (layout?.lead ?? 0) + 4) draw(p, 1 - Math.pow(1 - d, 3));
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
    const back = opener && opener.getClientRects().length > 0 ? opener : null;
    if (!quiet && !reducedMotion()) {
      // The quick way out: the lens racks out of focus, its corners close back onto what opened
      // it, the scrim lifts and the page comes back into focus.
      root.classList.remove('lens-scrub');
      root.style.setProperty('--recede', '0');
      const to = back?.getBoundingClientRect();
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
    lens.dispatchEvent(new CustomEvent('lens:closed'));
    returnFocus(back ?? (seq[0] ? openerOf(seq[0]) : null), viaKeys && !quiet);
  };

  /* ── Input ── */
  for (const b of openers) b.addEventListener('click', () => open(b.dataset.openTrack ?? keys[0]!, { from: b }));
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
    lens.scrollTop = layout.starts[k]! + layout.lead + Math.min(offset, layout.reads[k]!);
    lastTop = lens.scrollTop;
    schedule();
  });

  // Arriving at a track's address: the lens is open on it.
  const initial = new URL(location.href).searchParams.get('track');
  if (initial && pages.has(initial)) open(initial, { animate: false, push: false });
}
