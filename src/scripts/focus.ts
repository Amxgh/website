/**
 * Focus that comes back to where the visitor was (a photograph closed, a sheet closed) returns
 * quietly to someone using a pointer: the keyboard's ring is for those finding their way with the
 * keyboard, and on a mouse it reads as a stray border. Whether a thing was opened with the
 * keyboard is decided when it opens; the ring returns as soon as the visitor presses a key.
 */

let keyboard = false;
let watching = false;

/** Whether the visitor's last act was on the keyboard (rather than a mouse, finger or pen). */
export function usingKeyboard() {
  if (!watching) {
    watching = true;
    addEventListener(
      'keydown',
      (event) => {
        if (!event.metaKey && !event.ctrlKey && !event.altKey) keyboard = true;
      },
      true,
    );
    addEventListener('pointerdown', () => (keyboard = false), true);
  }
  return keyboard;
}

/** Give focus back to `el`; without its ring unless what closed was opened with the keyboard. */
export function returnFocus(el: HTMLElement | null | undefined, openedWithKeyboard: boolean) {
  if (!el) return;
  if (!openedWithKeyboard) {
    el.setAttribute('data-quiet-focus', '');
    const speak = () => el.removeAttribute('data-quiet-focus');
    el.addEventListener('blur', speak, { once: true });
    el.addEventListener('keydown', speak, { once: true });
  }
  el.focus({ preventScroll: true });
}
