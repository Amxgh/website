# Notes for AI coding agents

This is a personal website with a deliberate, *expressive* design, called **Darkroom**. Five
rooms share one language: develop reveals, the floating island of liquid glass (labelled like a
path), rack-focus transitions, one violet accent for state, and viewfinder corners with crop
marks. Before changing anything visual or
interactive, read `docs/DESIGN.md`, especially §2 "The signature language" and §13 "Things
not to add".

The two failure modes to avoid:

- **The generic portfolio:** cards, pills, skill lists, a hero.
- **The plain text page:** a centred column of Markdown on black, which is where the first
  version ended up.

Minimal presentation is intended; minimal craftsmanship is not.

## Rules

- **Every room keeps its centrepiece**, one deliberately over-engineered thing (Home: the island
  on a minimal page; Projects: the sheets and their drawings; Research: the scroll story;
  Photos: the camera; About: the chronology's lens). Never simplify one away. See
  `docs/DESIGN.md` §5.
- **Exactly five rooms**: `/`, `/projects/`, `/research/`, `/photos/`, `/about/` (plus the 404
  page). New content becomes a section or a state of a room (a fragment address such as
  `/projects/#id`), never a new page.
- **Cues, not instructions.** Never add text telling visitors how to use something ("Esc or
  click outside", "Scroll to…", "Select a … to open it"). Cue actions visually: the pointer, an
  arrow or chevron, a hover response, a close button, a drawn mark. See `docs/DESIGN.md` §13.
- **No focus rings, and one cue at a time.** Focus is shown by each element's own designed cue,
  usually its hover cue, never an outline; `tests/a11y.spec.ts` checks every room. Only the hand
  used last shows its cues: write hover cues as `:hover:where(:not([data-keys] *))` and focus
  cues as `:focus-visible:where(:not([data-pointer] *))` (`scripts/focus.ts` sets the
  attributes). Hand focus back after a close with `returnFocus()`.
- **Never invent content.** No biographical details, employers, degrees, dates, results,
  metrics, publications, photographs or links that the owner has not provided or that cannot be
  verified from a public source they control. Leave optional fields out instead.
- **Private source material never enters this repository.** The owner's details file lives
  outside it. Never copy it in, quote it, or publish the phone number, certificate links or
  internal research detail. See `docs/CONTENT.md` → "Private source material".
- **Keep the design system closed.** Use the tokens in `src/styles/tokens.css`; do not add
  one-off colours, sizes, shadows, gradients or radii. The accent is for state only.
- **Motion:**
  - It explains a change the user caused, or a room arriving.
  - Arrivals play once per visit, and when a room is shown: rooms may be prerendered out of
    sight, so CSS arrivals are held by `html.prerendering` and a script-driven arrival waits for
    `prerenderingchange` (see `docs/DESIGN.md` §10).
  - Input is never blocked or lost (`scripts/vt-input.ts`).
  - It respects `prefers-reduced-motion` (multiply distances by `var(--motion)`).
  - Nothing animates while idle; a test checks this.
- **Preserve normal web behaviour**: real URLs, Back and Forward, modified clicks, links to
  other sites opening in a new tab (rooms stay in the tab), no scroll-jacking, and every room
  usable without JavaScript.
- **Links keep their address quiet under the mouse** (`scripts/quiet-links.ts`), so the browser
  shows no address bubble. Read a link's address with `hrefOf()`, never `link.href`, and never
  select or style links by `[href]` for hover states.
- **Research is confidential beyond a high-level overview.** Never add model names, methods,
  datasets or results to the research story.
- **Credits stay in the code and docs, never on the site's pages.** Keep the MIT notices in
  `src/scripts/glass.ts` and `public/third-party-notices.txt` (the island's glass is adapted
  from liquid-glass and liquid-glass-react).
- **Photographs**: add them only through `npm run photos` (it strips GPS and other metadata).
  Never place photographs in `public/`. Development fixtures (`fixtures/`, `SITE_FIXTURES=1`)
  must never reach `dist/`.

## Before finishing a change

```powershell
npm run check
```

```powershell
npm run build
```

```powershell
npm test
```

A passing suite does not mean a visual change is right. Render it and look, on desktop and a
phone, and compare it with the captures in `design-review/final/` (local only, git-ignored).

The content guide is `docs/CONTENT.md`; the verification results are in `docs/VERIFICATION.md`.
