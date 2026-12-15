/**
 * Scroll stories on the Research page ([data-story]). A story is a tall section whose frame
 * stays put while you scroll through it, and the scroll tells the story.
 *
 * The scroll is laid out as stops and journeys (the story's --dwell and --travel):
 * - Every page has a stop. There everything holds, fully shown: the words sharp, the drawing
 *   complete and the bar on the page's dot, for a few turns of the wheel.
 * - Between two stops, a journey moves the bar, the drawing and the words with the scroll, all
 *   together. The page just read lifts away; the next page's drawing draws itself as far as you
 *   have scrolled while its words develop; the bar travels to the next dot. They arrive
 *   together: the words are fully legible exactly when the bar reaches the dot.
 * - A journey leaves quickly, slows in the middle and arrives quickly, and a spring follows the
 *   scroll, so the bar snaps off one dot and onto the next. Reaching a dot is marked once: a ring
 *   closes on it, like a focus point locking on.
 * - The stages on the bar are buttons that scroll to their stop; focus moving into a page
 *   (keyboard) scrolls to its stop; the path in the corner follows: ~/research/<thread>/<page>.
 * - Reduced motion: no spring, no lift or blur, the drawings shown whole, no ring.
 *
 * The scroll itself is never moved, except by those buttons. Nothing runs while the page is
 * still: scrolling starts a frame loop that stops as soon as the spring has settled.
 */
import { Spring } from './glass';
import { SPRING } from './motion';
import { setPathState } from './path';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** How far through a journey the story is, for how far through it the scroll is: quick off
    the dot, unhurried in the middle, quick onto the next. */
const PULL = 0.3;
const journey = (t: number) => t + (PULL / (2 * Math.PI)) * Math.sin(2 * Math.PI * t);

/** The words lift away by this much as they leave and rise by it as they come (px), blurring. */
const LIFT = 40;
const BLUR = 8;

export function initStories() {
  for (const story of document.querySelectorAll<HTMLElement>('[data-story]')) initStory(story);
}

function initStory(story: HTMLElement) {
  const panes = [...story.querySelectorAll<HTMLElement>('[data-step]')];
  const nodes = [...story.querySelectorAll<HTMLButtonElement>('[data-goto]')];
  const fill = story.querySelector<HTMLElement>('[data-rail-fill]');
  const pages = panes.length;
  if (pages === 0) return;
  const pageOf = (node: HTMLElement) => Number(node.dataset.goto);
  const first = nodes.length ? pageOf(nodes[0]!) : 0;
  const last = nodes.length ? pageOf(nodes.at(-1)!) : 0;

  // Each drawing finishes as its page arrives, however many beats (--k) its strokes have.
  for (const pane of panes) {
    let beats = 0;
    for (const el of pane.querySelectorAll<SVGElement>('.art [style*="--k"]')) {
      beats = Math.max(beats, parseFloat(el.style.getPropertyValue('--k')) || 0);
    }
    pane.style.setProperty('--kmax', String(beats));
  }

  /* On phones the related projects follow the story (Related.astro). The last page's words end
     well above the foot of the frame, so the story holds its last page a little longer (--coda)
     while the card rises into that empty foot, coming to rest just under the words; then both
     scroll on together. The page is no longer: the card is pulled up by the same distance. */
  const after = story.nextElementSibling instanceof HTMLElement && story.nextElementSibling.classList.contains('after-story') ? story.nextElementSibling : null;
  const lastWords = panes.at(-1)?.querySelector<HTMLElement>('.words') ?? null;
  let coda = 0;
  const fitCoda = () => {
    let x = 0;
    const frame = story.querySelector<HTMLElement>('.frame');
    if (after && lastWords && frame && getComputedStyle(after).display !== 'none') {
      let bottom = lastWords.offsetHeight; // where the words end in the frame (transforms aside)
      let el: HTMLElement | null = lastWords;
      while (el && el !== frame) {
        bottom += el.offsetTop;
        el = el.offsetParent as HTMLElement | null;
      }
      const gap = parseFloat(getComputedStyle(after).paddingTop) || 16;
      if (el === frame) x = Math.max(0, Math.round(frame.clientHeight - bottom - gap));
    }
    if (x === coda) return;
    coda = x;
    story.style.setProperty('--coda', `${x}px`);
    if (after) after.style.marginTop = x ? `${-x}px` : '';
  };

  let half = 0.18; // half a stop, as a share of the distance from one stop to the next
  let span = 1;
  const measure = () => {
    fitCoda();
    const css = getComputedStyle(story);
    const travel = parseFloat(css.getPropertyValue('--travel')) || 62;
    const dwell = parseFloat(css.getPropertyValue('--dwell')) || 34;
    half = dwell / (travel + dwell) / 2;
    span = Math.max(1, story.offsetHeight - innerHeight - coda);
  };

  /** Where the scroll has reached, in pages (whole numbers are stops), and how far through the
      story it is (0 to 1, beyond while the story is off screen). */
  const reading = () => {
    const raw = -story.getBoundingClientRect().top / span;
    if (pages === 1) return { goal: 0, raw };
    const x = clamp(raw, 0, 1) * (pages - 1);
    const k = Math.min(Math.floor(x), pages - 2);
    const f = x - k;
    const goal = f <= half ? k : f >= 1 - half ? k + 1 : k + journey((f - half) / (1 - 2 * half));
    return { goal, raw };
  };

  /* ── Drawing the story at a position u (pages) ──
     Arriving, a page's drawing appears at once and draws itself in step with the scroll, while
     its words develop (rise, sharpen) to be fully legible on arrival. Leaving, both go quickly. */
  const parts = panes.map((pane) => ({
    pane,
    words: pane.querySelector<HTMLElement>('.words'),
    art: pane.querySelector<HTMLElement>('.art'),
  }));
  const written: string[] = [];
  let current = -1;
  /* The dots change only on arrival: those up to the stop last reached are lit, and that one is
     current. The line between them follows the scroll. */
  let reached = Number.NaN;
  const reach = (k: number) => {
    reached = k;
    for (const node of nodes) {
      node.toggleAttribute('data-lit', pageOf(node) <= k);
      node.toggleAttribute('data-current', pageOf(node) === k);
    }
  };
  const render = (u: number) => {
    const still = reduced();
    parts.forEach(({ pane, words, art }, j) => {
      const s = u - j; // below zero: still to come; above: already read
      let shown = 0; // the words
      let lift = s > 0 ? -1 : 1;
      let seen = 0; // the drawing
      let drawn = s > 0 ? 1 : 0;
      if (s > -1 && s <= 0) {
        const e = 1 + s; // how far the journey here has come
        shown = smooth(0.3, 1, e);
        lift = 1 - shown;
        seen = smooth(0.12, 0.24, e);
        drawn = clamp((e - 0.12) / 0.88, 0, 1);
      } else if (s > 0 && s < 1) {
        shown = 1 - smooth(0, 0.35, s);
        lift = shown - 1;
        seen = 1 - smooth(0, 0.18, s);
        drawn = 1;
      }
      if (still) {
        lift = 0;
        drawn = seen > 0 ? 1 : 0;
      }
      const key = `${shown.toFixed(4)} ${lift.toFixed(4)} ${seen.toFixed(4)} ${drawn.toFixed(4)}`;
      if (written[j] === key) return;
      written[j] = key;
      const blur = still ? 0 : (1 - shown) * BLUR;
      if (words) {
        words.style.opacity = shown.toFixed(4);
        words.style.transform = lift ? `translateY(${(lift * LIFT).toFixed(2)}px)` : '';
        words.style.filter = blur > 0.02 && shown > 0 ? `blur(${blur.toFixed(2)}px)` : '';
      }
      if (art) art.style.opacity = seen.toFixed(4);
      pane.style.setProperty('--drawn', drawn.toFixed(4));
    });
    const dock = clamp(u - (first - 1), 0, 1);
    story.style.setProperty('--dock', dock.toFixed(4));
    story.toggleAttribute('data-docked', dock > 0.02);
    // The bar fades where it waits under the first page and reappears docked at the top, so it
    // never travels up through the page arriving between the two.
    const low = dock < 0.4;
    story.style.setProperty('--rail-y', low ? '1' : '0');
    story.style.setProperty('--rail-o', (low ? 1 - smooth(0, 0.35, dock) : smooth(0.45, 0.85, dock)).toFixed(4));
    fill?.style.setProperty('--fill', clamp((u - first) / Math.max(1, last - first), 0, 1).toFixed(4));
    const near = Math.round(u);
    if (near !== reached && Math.abs(u - near) < 0.004) reach(near);
    const step = clamp(near, 0, pages - 1);
    if (step !== current) {
      current = step;
      story.dataset.step = String(step);
      panes.forEach((pane, i) => pane.toggleAttribute('data-active', i === step));
    }
  };

  /* ── Reaching a stop: the viewfinder locks onto the page ── */
  const lock = story.querySelector<HTMLElement>('[data-lock]');
  const frameEl = story.querySelector<HTMLElement>('.frame');
  const aim = (k: number) => {
    const part = parts[k];
    if (!lock || !frameEl || !part) return;
    const boxes = [part.words, part.art].filter((el): el is HTMLElement => !!el).map((el) => el.getBoundingClientRect());
    if (!boxes.length) return;
    const f = frameEl.getBoundingClientRect();
    const pad = 18;
    const left = Math.min(...boxes.map((b) => b.left)) - f.left - pad;
    const top = Math.min(...boxes.map((b) => b.top)) - f.top - pad;
    const right = Math.max(...boxes.map((b) => b.right)) - f.left + pad;
    const bottom = Math.max(...boxes.map((b) => b.bottom)) - f.top + pad;
    lock.style.setProperty('--lx', `${left.toFixed(1)}px`);
    lock.style.setProperty('--ly', `${top.toFixed(1)}px`);
    lock.style.setProperty('--lw', `${(right - left).toFixed(1)}px`);
    lock.style.setProperty('--lh', `${(bottom - top).toFixed(1)}px`);
  };
  let held = Number.NaN; // the stop the viewfinder is locked on
  const hold = (k: number, pulse: boolean) => {
    held = k;
    aim(k);
    story.setAttribute('data-held', '');
    if (!pulse || reduced() || !lock) return;
    // The corners come in from outside, lit, and settle: the stop is felt as much as seen.
    const accent = getComputedStyle(story).getPropertyValue('--accent').trim() || '#8369ff';
    const settled = getComputedStyle(story).getPropertyValue('--fg-2').trim();
    [...lock.children].forEach((corner, i) => {
      const dx = i % 2 ? 10 : -10;
      const dy = i < 2 ? -10 : 10;
      (corner as HTMLElement).animate(
        [
          { translate: `${dx}px ${dy}px`, borderColor: accent, opacity: 0 },
          { translate: '0 0', borderColor: accent, opacity: 1, offset: 0.45 },
          { translate: '0 0', borderColor: settled, opacity: 1 },
        ],
        { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    });
  };
  const release = () => {
    held = Number.NaN;
    story.removeAttribute('data-held');
  };

  let marked = Number.NaN; // the stop last marked; marked again only after leaving it
  const mark = (k: number) => {
    marked = k;
    hold(k, true);
    const node = nodes.find((n) => pageOf(n) === k);
    if (!node || reduced()) return;
    node.querySelector('.ring')?.animate(
      [
        { opacity: 0, transform: 'scale(3)' },
        { opacity: 1, transform: 'scale(1)', offset: 0.45 },
        { opacity: 0, transform: 'scale(1.08)' },
      ],
      { duration: 820, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    node.querySelector('.marker')?.animate(
      [
        { scale: '1', easing: 'cubic-bezier(0.2, 0, 0, 1)' },
        { scale: '1.4', offset: 0.3, easing: SPRING },
        { scale: '1' },
      ],
      { duration: 620 },
    );
  };

  /* ── The corner path follows the page being read ── */
  let inView = false;
  const follow = (raw: number) => {
    const nowInView = raw > -0.02 && raw < 1.02 + coda / span; // the coda is still the last page
    if (nowInView || inView !== nowInView) setPathState(nowInView ? [story.dataset.story!, panes[current]?.dataset.slug ?? ''] : null);
    inView = nowInView;
  };

  /* ── The loop: runs while the spring is catching up with the scroll ── */
  const spring = new Spring(0, 260, 27);
  let loop = 0;
  let then = 0;
  const frame = (now: number) => {
    const dt = then ? Math.min(0.05, (now - then) / 1000) : 1 / 60;
    then = now;
    const { goal, raw } = reading();
    spring.target = goal;
    if (reduced()) spring.snap(goal);
    else spring.step(dt);
    const done = Math.abs(spring.value - goal) < 5e-4 && Math.abs(spring.velocity) < 5e-3;
    if (done) spring.snap(goal);
    render(spring.value);
    // A stop is marked when the bar gets there, not while it races past on a long scroll; the
    // viewfinder lets go as soon as the story moves off it.
    if (Number.isInteger(goal)) {
      if (goal !== marked && Math.abs(spring.value - goal) < 0.015) mark(goal);
    } else if (Math.abs(goal - marked) > 0.25) {
      marked = Number.NaN;
    }
    if (!Number.isNaN(held) && Math.abs(spring.value - held) > 0.02) release();
    follow(raw);
    if (done) {
      loop = 0;
      then = 0;
    } else loop = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (!loop) loop = requestAnimationFrame(frame);
  };
  addEventListener('scroll', wake, { passive: true });
  addEventListener(
    'resize',
    () => {
      measure();
      if (!Number.isNaN(held)) aim(held);
      wake();
    },
    { passive: true },
  );

  // Arriving (or coming back) mid-story: drawn where the scroll is, with nothing to catch up.
  measure();
  const start = reading();
  spring.snap(start.goal);
  reach(Math.floor(start.goal));
  render(start.goal);
  if (Number.isInteger(start.goal)) {
    marked = start.goal;
    hold(start.goal, false);
  }
  follow(start.raw);

  /* ── Going to a page: its stop ── */
  const goTo = (page: number) => {
    const top = story.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (page / Math.max(1, pages - 1)) * span, behavior: reduced() ? 'instant' : 'smooth' });
  };
  for (const node of nodes) node.addEventListener('click', () => goTo(pageOf(node)));
  story.addEventListener('focusin', (event) => {
    const pane = (event.target as Element).closest<HTMLElement>('[data-step]');
    if (pane && Number(pane.dataset.step) !== current) goTo(Number(pane.dataset.step));
  });
}
