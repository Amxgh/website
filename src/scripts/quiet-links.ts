/**
 * Hovering a link makes the browser show its address in a bubble at the bottom of the window.
 * On this site that bubble breaks into the composition, so while a mouse rests on a link the
 * link keeps its address to itself, without being any less of a link:
 *
 * - When a mouse or pen comes over a link its href is set aside (data-quiet-href). The link
 *   keeps its role, its place in the tab order and its pointer. The browser decides whether to
 *   show the bubble after the pointer events have run, so it finds no address and shows none.
 * - A plain click gives the address back as the click begins (the capture phase, before any
 *   other handler sees it), so handlers and the browser's own navigation get an ordinary link.
 *   It is set aside again straight after.
 * - Anything else that needs the real link gets it back on the press: the middle button (a new
 *   tab), the right button (the link's menu) and modified clicks (Ctrl, ⌘, Shift, Alt).
 * - The keyboard, touch and the pointer leaving always find ordinary links. Without JavaScript
 *   nothing changes at all.
 * - Hovering a link to another page of the site still starts fetching it, as before.
 *
 * Scripts that go to a link's address read it with hrefOf(), which knows where it is.
 */
import { prefetch } from 'astro:prefetch';

const ASIDE = 'data-quiet-href';

let quiet: HTMLAnchorElement | null = null;
let addedRole = false;
let addedTabIndex = false;
let early = 0;

/** A link's address, absolute, whether or not it is set aside right now. */
export function hrefOf(link: HTMLAnchorElement): string {
  return new URL(link.getAttribute('href') ?? link.getAttribute(ASIDE) ?? '', location.href).href;
}

/** Give the quiet link its address back. */
const speak = () => {
  clearTimeout(early);
  const link = quiet;
  if (!link) return;
  quiet = null;
  const href = link.getAttribute(ASIDE);
  if (href !== null) link.setAttribute('href', href);
  link.removeAttribute(ASIDE);
  if (addedRole) link.removeAttribute('role');
  if (addedTabIndex) link.removeAttribute('tabindex');
};

const hush = (link: HTMLAnchorElement) => {
  speak();
  const href = link.getAttribute('href');
  if (href === null) return;
  addedRole = !link.hasAttribute('role');
  addedTabIndex = !link.hasAttribute('tabindex');
  link.setAttribute(ASIDE, href);
  if (addedRole) link.setAttribute('role', 'link');
  if (addedTabIndex) link.setAttribute('tabindex', '0');
  link.removeAttribute('href');
  quiet = link;
  // Another page of the site: start fetching it if the pointer stays (Astro's hover prefetch
  // reads the address after this has set it aside, so it is asked here instead).
  const url = new URL(href, location.href);
  if (url.origin === location.origin && url.pathname !== location.pathname) {
    early = window.setTimeout(() => prefetch(url.href), 80);
  }
};

const mouseLike = (event: PointerEvent) => event.pointerType === 'mouse' || event.pointerType === 'pen';
const inQuiet = (node: EventTarget | null) => !!quiet && node instanceof Node && quiet.contains(node);

/** The link under a mouse, if it has an address to keep quiet. */
const linkFor = (event: PointerEvent) => {
  if (!event.isTrusted || !mouseLike(event) || event.buttons !== 0) return null;
  const link = (event.target as Element | null)?.closest?.('a');
  if (!(link instanceof HTMLAnchorElement) || link === quiet) return null;
  return link.hasAttribute('href') && !link.hasAttribute('download') ? link : null;
};

export function initQuietLinks() {
  // Coming over a link, or moving on one that the keyboard gave its address back.
  for (const type of ['pointerover', 'pointermove'] as const) {
    document.addEventListener(
      type,
      (event) => {
        const link = linkFor(event);
        if (link) hush(link);
      },
      { capture: true, passive: true },
    );
  }
  document.addEventListener(
    'pointerout',
    (event) => {
      if (quiet && !inQuiet(event.relatedTarget)) speak();
    },
    { capture: true, passive: true },
  );
  // A press that needs the real link: another button, a modifier, a touch, or a press elsewhere.
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!quiet) return;
      const plain = event.button === 0 && mouseLike(event) && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
      if (!plain || !inQuiet(event.target)) speak();
    },
    { capture: true, passive: true },
  );
  // A plain click: an ordinary link for as long as the click takes.
  window.addEventListener(
    'click',
    (event) => {
      const link = quiet;
      if (!link || !inQuiet(event.target)) return;
      speak();
      setTimeout(() => {
        if (!quiet && link.isConnected && link.hasAttribute('href') && link.matches(':hover')) hush(link);
      });
    },
    true,
  );
  // The keyboard always finds ordinary links.
  document.addEventListener('keydown', speak, true);
  document.addEventListener(
    'focusin',
    (event) => {
      if (quiet && event.target === quiet && quiet.matches(':focus-visible')) speak();
    },
    true,
  );
  // Leaving the page (perhaps into the back/forward cache): every link whole again.
  addEventListener('pagehide', speak);
}
