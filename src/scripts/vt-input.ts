/**
 * Input is never lost to an animation.
 *
 * While a same-document view transition runs, the browser hit-tests its overlay rather than
 * the page, so a click lands on <html> and would otherwise do nothing (CSS cannot change this).
 * This finishes the running transition at once and hands the click to whatever is really under
 * the pointer: a click on the scrim mid-opening still closes, a frame clicked mid-layout-change
 * still opens.
 */
export function deliverClicksDuring(running: () => ViewTransition | null) {
  document.addEventListener(
    'click',
    (event) => {
      const transition = running();
      if (!transition || !event.isTrusted || event.target !== document.documentElement) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const { clientX: x, clientY: y } = event;
      transition.skipTransition();
      transition.finished
        .catch(() => {})
        .finally(() => (document.elementFromPoint(x, y) as HTMLElement | null)?.click());
    },
    true,
  );
}
