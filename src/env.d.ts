/**
 * Browser features newer than TypeScript's DOM types.
 *
 * Prerendering (Chromium's speculation rules, used through astro:prefetch): a room prepared
 * out of sight has `document.prerendering` set until it is shown, when `prerenderingchange`
 * fires. Elsewhere the property is undefined.
 */
interface Document {
  readonly prerendering?: boolean;
}

interface DocumentEventMap {
  prerenderingchange: Event;
}
