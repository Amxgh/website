/**
 * Text reveal for elements marked [data-decode].
 *
 * The inline script in Base.astro decides before first paint whether the reveal plays
 * (first visit to the page this session, a normal navigation, motion allowed) and, if so,
 * sets `decode-pending` on <html>, which hides marked text until this module takes over.
 *
 * The real text never leaves the DOM: it is made transparent (still selectable, still read
 * by assistive technology) while an aria-hidden overlay resolves left to right. Only
 * elements in the first viewport take part; everything else appears immediately.
 */

const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789./_-+*<>#%';
const WINDOW = 8; // scrambled characters ahead of the cursor
const MAX_DURATION = 1180; // ms for the longest line to resolve
const STAGGER = 85; // ms between lines
const GLYPH_INTERVAL = 62; // ms between glyph changes
const MAX_TARGETS = 16;

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const randomGlyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0] ?? '·';

interface Run {
  el: HTMLElement;
  fx: HTMLElement;
  chars: string[];
  delay: number;
  step: number;
  shown: number;
  done: boolean;
}

export function decode() {
  const root = document.documentElement;
  if (!root.classList.contains('decode-pending')) return;

  const height = window.innerHeight;
  const targets = [...document.querySelectorAll<HTMLElement>('[data-decode]')]
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < height && r.width > 0;
    })
    .slice(0, MAX_TARGETS);

  const runs: Run[] = targets.map((el, i) => {
    const chars = [...(el.textContent ?? '').trim()];
    const fx = document.createElement('span');
    fx.className = 'decode-fx';
    fx.setAttribute('aria-hidden', 'true');
    el.append(fx);
    el.classList.add('decoding');
    return {
      el,
      fx,
      chars,
      delay: i * STAGGER,
      step: Math.min(52, MAX_DURATION / Math.max(chars.length, 1)),
      shown: -1,
      done: false,
    };
  });

  // Hand over from the page-wide pending state to per-element state in the same frame.
  root.classList.remove('decode-pending');
  if (runs.length === 0) return;

  const start = performance.now();
  let lastGlyphs = 0;

  const frame = (now: number) => {
    const elapsed = now - start;
    const refreshGlyphs = now - lastGlyphs >= GLYPH_INTERVAL;
    if (refreshGlyphs) lastGlyphs = now;
    let active = false;

    for (const run of runs) {
      if (run.done) continue;
      const local = elapsed - run.delay;
      const resolved = local < 0 ? 0 : Math.floor(local / run.step);
      if (resolved >= run.chars.length) {
        run.fx.remove();
        run.el.classList.remove('decoding');
        run.done = true;
        continue;
      }
      active = true;
      if (resolved === run.shown && !refreshGlyphs) continue;
      run.shown = resolved;
      const head = run.chars.slice(0, resolved).join('');
      const scrambling = local < 0 ? [] : run.chars.slice(resolved, resolved + WINDOW);
      const scrambled = scrambling.map((c) => (c.trim() ? randomGlyph() : c)).join('');
      const tail = run.chars.slice(resolved + scrambling.length).join('');
      run.fx.innerHTML = `${escapeHtml(head)}<span class="s">${escapeHtml(scrambled)}</span><span class="p">${escapeHtml(tail)}</span>`;
    }

    if (active) requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}
