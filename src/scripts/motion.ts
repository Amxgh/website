/**
 * Shared motion values for scripted animations (WAAPI). The CSS equivalents live in
 * src/styles/tokens.css (--ease-*); keep the two in step.
 */

/** A quick spring with a small overshoot: things that snap into place. */
export const SPRING =
  'linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.4%, 1.051 22%, 1.06 24.5%, 1.056 27%, 1.017 34.4%, 1.001 40.4%, 0.996 48%, 1)';

/** A softer, longer spring: larger things travelling a long way and settling. */
export const SOFT_SPRING =
  'linear(0, 0.006, 0.025 1.6%, 0.2 6.4%, 0.56 13.6%, 0.8 19.4%, 0.93 25%, 1.004 31%, 1.026 37%, 1.022 44%, 1.007 55%, 0.999 70%, 1)';

export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The transform that draws an element laid out at `to` over the rectangle `from` (origin 0 0). */
export function flip(from: DOMRectReadOnly, to: DOMRectReadOnly) {
  const sx = from.width / Math.max(1, to.width);
  const sy = from.height / Math.max(1, to.height);
  return `translate(${(from.left - to.left).toFixed(2)}px, ${(from.top - to.top).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
}

/** Finish animations (jump to their end state) so a new action starts from a settled scene. */
export function finishAll(animations: Animation[]) {
  for (const a of animations) {
    try {
      a.finish();
    } catch {
      /* an animation with an infinite or unresolved timeline cannot finish; cancel it */
      a.cancel();
    }
  }
  animations.length = 0;
}
