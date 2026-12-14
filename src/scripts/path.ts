/**
 * The path readout in the top-left corner: "~/projects", then whatever is open in the room
 * ("/unix-shell", "/systems", "/charles-river-dusk"). Pages call setPathState() when their
 * state changes; the new tail develops in (out of a short blur), and clearing it fades it.
 */

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let el: HTMLElement | null = null;

export function initPath() {
  el = document.querySelector<HTMLElement>('[data-path-state]');
}

/** Show `parts` after the room in the path (each becomes "/part"), or clear it with null. */
export function setPathState(parts: string[] | null) {
  el ??= document.querySelector<HTMLElement>('[data-path-state]');
  if (!el) return;
  const text = parts?.length ? parts.map((p) => `/${p}`).join('') : '';
  if (el.textContent === text) return;
  el.textContent = text;
  if (text && !reduced()) {
    el.animate(
      [
        { opacity: 0, filter: 'blur(4px)', transform: 'translateX(-4px)' },
        { opacity: 1, filter: 'none', transform: 'none' },
      ],
      { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }
}
