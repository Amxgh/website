/**
 * Scroll stories on the Research page ([data-story]). A story is a tall section whose frame
 * stays put while you scroll through it; the scroll position chooses the page shown.
 * - Pages turn at the halfway point between them, with a direction: read pages lift away,
 *   the next rises in.
 * - The pipeline bar fills continuously with the scroll and lights each stage as it is passed;
 *   its stages are buttons that scroll to their page.
 * - Focus moving into a page (keyboard) scrolls to that page.
 * - The path in the corner follows: ~/research/<thread>/<page>.
 * Nothing runs while the page is still; scroll events are coalesced to one update per frame.
 */
import { setPathState } from './path';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function initStories() {
  for (const story of document.querySelectorAll<HTMLElement>('[data-story]')) initStory(story);
}

function initStory(story: HTMLElement) {
  const panes = [...story.querySelectorAll<HTMLElement>('[data-step]')];
  const nodes = [...story.querySelectorAll<HTMLButtonElement>('[data-goto]')];
  const fill = story.querySelector<HTMLElement>('[data-rail-fill]');
  const steps = panes.length;
  const stages = nodes.length;
  if (steps === 0) return;
  let current = -1;
  let inView = false;
  let ticking = false;

  const metrics = () => {
    const top = story.getBoundingClientRect().top + scrollY;
    return { top, span: Math.max(1, story.offsetHeight - innerHeight) };
  };

  const activate = (step: number) => {
    current = step;
    story.dataset.step = String(step);
    panes.forEach((pane, i) => {
      pane.toggleAttribute('data-active', i === step);
      pane.toggleAttribute('data-before', i < step);
    });
    nodes.forEach((n, i) => n.toggleAttribute('data-current', i + 1 === step));
  };

  const update = () => {
    ticking = false;
    const { top, span } = metrics();
    const raw = (scrollY - top) / span;
    const p = clamp(raw, 0, 1) * (steps - 1);
    const step = clamp(Math.round(p), 0, steps - 1);
    fill?.style.setProperty('--fill', String(clamp((p - 1) / Math.max(1, stages - 1), 0, 1)));
    nodes.forEach((n, i) => n.toggleAttribute('data-lit', p >= i + 0.5));
    if (step !== current) activate(step);
    // The corner path names the page only while the story holds the screen.
    const nowInView = raw > -0.02 && raw < 1.02;
    if (nowInView || inView !== nowInView) setPathState(nowInView ? [story.dataset.story!, panes[step]?.dataset.slug ?? ''] : null);
    inView = nowInView;
  };
  const queue = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  update();

  const goTo = (step: number) => {
    const { top, span } = metrics();
    scrollTo({ top: top + (step / Math.max(1, steps - 1)) * span, behavior: reduced() ? 'instant' : 'smooth' });
  };
  for (const node of nodes) node.addEventListener('click', () => goTo(Number(node.dataset.goto)));
  story.addEventListener('focusin', (event) => {
    const pane = (event.target as Element).closest<HTMLElement>('[data-step]');
    if (pane && Number(pane.dataset.step) !== current) goTo(Number(pane.dataset.step));
  });
}
