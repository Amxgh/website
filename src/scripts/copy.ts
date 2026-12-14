/**
 * Clipboard controls ([data-copy], [data-copy-fragment]). One delegated listener serves every button on the page.
 *
 * - The confirmation appears only after the write resolves; a failed write shows a failure.
 * - Repeated clicks restart the timer; a slower, older write can never overwrite the
 *   state of a newer one.
 * - Results are announced through a single polite live region.
 */

type CopyState = 'idle' | 'copied' | 'failed';

const RESET_AFTER: Record<Exclude<CopyState, 'idle'>, number> = { copied: 1600, failed: 2600 };
const timers = new WeakMap<HTMLElement, number>();
let sequence = 0;
let region: HTMLElement | null = null;

async function writeText(text: string, origin: HTMLElement): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or not a secure context: try the legacy path below.
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.setAttribute('aria-hidden', 'true');
  Object.assign(field.style, { position: 'fixed', top: '0', left: '0', opacity: '0', pointerEvents: 'none' });
  document.body.append(field);
  try {
    field.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    origin.focus({ preventScroll: true });
  }
}

function announce(message: string) {
  if (!region) {
    region = document.createElement('div');
    region.className = 'sr-only';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.append(region);
  }
  // Clear first so repeating the same message is announced again.
  region.textContent = '';
  const live = region;
  requestAnimationFrame(() => (live.textContent = message));
}

function setState(button: HTMLElement, state: CopyState) {
  // Copying again while "Copied" is showing plays the confirmation again.
  if (state !== 'idle' && button.dataset.state === state) {
    button.dataset.state = 'idle';
    void button.offsetWidth;
  }
  button.dataset.state = state;
  window.clearTimeout(timers.get(button));
  if (state !== 'idle') {
    timers.set(
      button,
      window.setTimeout(() => (button.dataset.state = 'idle'), RESET_AFTER[state]),
    );
  }
}

async function onClick(event: MouseEvent) {
  const button = (event.target as Element | null)?.closest<HTMLElement>('[data-copy], [data-copy-fragment]');
  if (!button) return;
  // data-copy-fragment copies a link to a section of the current page.
  const fragment = button.dataset.copyFragment;
  const value = fragment ? `${location.origin}${location.pathname}#${fragment}` : (button.dataset.copy ?? '');
  const id = String(++sequence);
  button.dataset.copySeq = id;
  const ok = value.length > 0 && (await writeText(value, button));
  if (button.dataset.copySeq !== id) return; // superseded by a newer click
  setState(button, ok ? 'copied' : 'failed');
  announce(ok ? 'Copied to clipboard' : 'Could not copy. Select the text and copy it manually.');
}

let ready = false;
export function initCopy() {
  if (ready) return;
  ready = true;
  document.addEventListener('click', onClick);
}
