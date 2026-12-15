/**
 * One cue at a time. Everything that takes focus shows it with its own designed cue, usually the
 * one it gives the pointer, so a visitor using both the keys and a pointer could see two things
 * lit at once: the one focused and the one pointed at. The page remembers which was used last
 * (`data-keys` or `data-pointer` on <html>) and only that one's cues show: in CSS, hover cues are
 * written `:hover:where(:not([data-keys] *))` and focus cues
 * `:focus-visible:where(:not([data-pointer] *))`. Moving the pointer quiets the focus cue (focus
 * stays where it was, for the next Tab); a key quiets the hover cue. Without JavaScript neither
 * is set, and both show. Escape is not taken as a change of hands, so a photograph or sheet
 * opened with a click and closed with Escape comes back quietly.
 */

type Input = '' | 'keys' | 'pointer';
let input: Input = '';
let started = false;

const set = (next: Input) => {
  if (next === input) return;
  input = next;
  const root = document.documentElement;
  root.toggleAttribute('data-keys', next === 'keys');
  root.toggleAttribute('data-pointer', next === 'pointer');
};

const quietKeys = new Set(['Escape', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);

export function initInput() {
  if (started) return;
  started = true;
  addEventListener(
    'keydown',
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || quietKeys.has(event.key)) return;
      set('keys');
    },
    true,
  );
  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') set('pointer');
    },
    { capture: true, passive: true },
  );
  addEventListener('pointerdown', () => set('pointer'), { capture: true, passive: true });
}

/** Whether the visitor's last move was with the keys (rather than a mouse, finger or pen). */
export function usingKeyboard() {
  initInput();
  return input === 'keys';
}

/** Give focus back to `el`, quietly unless what closed was opened with the keys. */
export function returnFocus(el: HTMLElement | null | undefined, openedWithKeyboard: boolean) {
  if (!el) return;
  if (!openedWithKeyboard) set('pointer');
  el.focus({ preventScroll: true });
}
