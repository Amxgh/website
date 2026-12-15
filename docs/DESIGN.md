# Design

> **Visual restraint, experiential richness.** Little is visible at any moment; what is
> visible behaves.

This document records how the site looks and moves, and why. Read it before changing
anything visual or interactive. Its job is to keep the site from drifting, one
reasonable-looking change at a time, into a generic portfolio or back into a plain text page.

The direction is called **Darkroom**. It was chosen from three prototypes (§12), and it
replaced a first version that worked but had no character: the "notebook rail" (dates in a
margin, text beside them, the same centred column on every page).

---

## 1. What the site is (and is not)

A personal place on the web for a computer scientist with a background in physics. It has
five rooms: **Home, Projects, Research, Photos, About**. Each room has its own composition,
and they all share one language.

It is **not**:

- a landing page: no hero slogan, no call to action;
- a résumé: no skill bars, logo walls or keyword clouds, and no reverse-chronological bullet
  lists;
- a template: no cards with an image, technology pills and two buttons, and no bento grid;
- a Markdown document on black: if a room could be rendered by a static-site theme without
  losing anything, it is not finished;
- a demo reel: no animated background, cursor followers, particles or idle motion.

## 2. The signature language

These ideas carry through every room. Together they are what makes the site recognisable,
so keep them.

| Idea | What you see | Where it lives |
| --- | --- | --- |
| **Develop** | Things come into focus like a print in the tray: out of a soft, over-exposed blur, through a brief brightness, to sharp. On the home page the name develops in reading order: the first name letter by letter, then "Modgekar", then "Desai". Photographs develop when they decode. | `.develop`, `.rise` and `@keyframes develop` in `styles/global.css`; `reveal-letter` in `pages/index.astro` |
| **The island** | A navigation capsule of liquid glass, after Apple's, floating at the bottom of every page. It reads like a path: `./Amogh  /Projects  /Research  /Photos  /About`, with the slash shown only on the room you are in. The bar has **no border or rim**: in Chromium its edge bends the page behind it, with a faint split of colour, and elsewhere it is frosted glass. A **drop** of clearer glass sits on the current room. Pressed, it lifts and swells and magnifies what is under it; it travels slowly, like a liquid, its leading edge first, stretching and thinning on the way and drawing together as it arrives, and it carries on across the page change; dragged, it follows the finger. A **glint** on its rim faces the pointer. Hovering the island makes it slightly larger and easier to hit. | `components/Island.astro`, `scripts/island.ts`, `scripts/glass.ts` (adapted from open-source recreations; see §12) |
| **Rack focus** | Moving between rooms is a camera pulling focus. The page you leave defocuses and slides away in the direction of travel, the island holds still, and the new room arrives from the other side while its titles develop. | `@view-transition` and `::view-transition-*` in `styles/global.css` |
| **The accent** | One violet (`#8369ff`), used only for state: "Copied", the research stage being read, "now" on the chronology, unresolved glyphs while a title decodes, and fixture warnings. It is never used for decoration or large areas. The island has a glow, not an accent. | `--accent` in `styles/tokens.css` |
| **Viewfinder** | Mono readouts in the top corners, like a camera's viewfinder. Top left is a **path** to where you are: `~` (a link home), then the room, then what is open in it (`~/projects/unix-shell`, `~/research/uta-waam/retrieve`). Top right is the room's own readout: the time in Boston, "15 projects · 4 areas", "59 photographs". Previews and open photographs are framed by **crop marks** rather than drawn as cards. | `components/Corners.astro`, `scripts/path.ts`; `.loupe` in `pages/projects/index.astro`; `.marks` in `components/photos/Viewer.astro` |

The test: if the site could be recoloured and filled with someone else's content without
losing anything recognisable, the language has been lost.

## 3. Colour

Defined in `src/styles/tokens.css`. The palette is warm neutrals on black, like paper in a
darkroom. Contrast ratios are against `#000` unless stated.

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--bg` | `#000000` | Page | n/a |
| `--surface-1` | `#0c0b0a` | Project sheet | n/a |
| `--surface-2` | `#151311` | Hover wash | n/a |
| `--surface-3` | `#1e1b18` | Pressed and selected states | n/a |
| `--line` / `--line-2` | `#1f1d1a` / `#2e2a26` | Hairlines / rules that must be seen | decorative |
| `--ink` | `#e6e0d6` | Display type only (always thin and large) | 16.0 : 1 |
| `--fg-1` | `#d2ccc2` | Headings, emphasised text, current state | 13.2 : 1 |
| `--fg-2` | `#a9a49b` | Body text | 8.5 : 1 |
| `--fg-3` | `#858078` | Metadata and labels (never on `--surface-3`, where it would fall to 4.4 : 1) | 5.4 : 1 (5.0 on surface-1, 4.7 on surface-2) |
| `--fg-4` | `#4a4642` | Decoration only (crop marks, inactive markers), never essential text | n/a |
| `--accent` | `#8369ff` | State only (see §2) | 5.4 : 1 (5.1 on surface-1, 4.8 on surface-2) |
| selection | `#2c2566` / `#f1eeff` | Text selection: a deep violet, not browser blue | 11.8 : 1 |

Rules:

- **No pure white.** The brightest colour is `--ink`, and it is used only for large, thin
  display type.
- **Hierarchy runs through size and family as well as colour.** Display headings use the
  serif and outrank everything beneath them. Mono labels are metadata, not headings. Project
  area headings are serif italic for this reason.
- **Comfortable, not dim.** Body text stays at `--fg-2`, at 8.5 : 1.
- **Photographs are never recoloured.** Around the arrival close-up the rest of the wall is
  dimmed by opacity, and it comes back to full strength when the camera pulls back. Nothing
  else on the wall ever dims: the photograph you point at comes forward on its own, and the
  rest stay exactly as they are, so a pointer sweeping across the wall changes nothing but
  what it touches.
- **Dark by design, and it says so.** `<meta name="color-scheme" content="dark">`, and
  `<meta name="darkreader-lock">` (Dark Reader's documented opt-out), so extensions that darken
  pages leave this one as designed.
- **The island has no border.** Its edge comes from the glass bending what is behind it, a faint
  lift of light in its fill, and a soft shadow; the only light on a rim is the drop's glint.

## 4. Typography

| Face | Role | Why |
| --- | --- | --- |
| **Newsreader** (Production Type, OFL), pinned at its 72 pt optical size, weights 200–500 | Display: the name, room titles, statements, numbers in figures, the italic second line of the name | A light, high-contrast serif with real character at large sizes. It gives the site its voice without decoration. Pinning the optical size keeps it crisp and halves the file. |
| **Hanken Grotesk** (variable) | Text and interface | A quiet grotesque that stays out of the serif's way and reads well at 15 to 19 px. |
| **IBM Plex Mono** 400 | Labels, dates, counts, readouts | Anything measured or indexed. Uppercase with tracking at 11.5 px; the corner readouts are 13 px (`--text-readout`). |

The sizes are tokens: `--display-xl` (the name), `--display-l` (room titles), `--display-m`
(statements, focused titles), `--display-s` (secondary display, area headings),
`--text-lg`/`--text-base`/`--text-sm`, `--text-mono` and `--text-readout`. Phones (up to
40 rem) have a scale of their own in `tokens.css` rather than the desktop's minimums: body 15 px,
lead text 16 px, room titles 38 px, statements 24 px, labels and readouts 11 px, and less air
between sections. Display type is set
light (300) with negative tracking. Italic marks a second voice: the surname, the organisation under a role ("flydubai"), the
interests.

All three faces are self-hosted through Astro's Fonts API, with metric-matched fallbacks,
and the two used above the fold are preloaded. There are no requests to third-party font
services.

## 5. The five rooms

Each room is composed for its purpose. They should feel like different rooms in one house,
not one template with different text.

**Every room has a centrepiece: one thing deliberately over-engineered** (the owner's
principle; it is the design philosophy, so never simplify one away):

- **Home:** the minimal page itself, which introduces the island.
- **Projects:** the sheets, and the drawings in their "Look closer" sections.
- **Research:** the scroll story of the WAAM thread.
- **Photos:** the camera: the arrival close-up and its pull-back, the drifting wall, and a
  photograph pushing the wall away as it opens.
- **About:** the **lens** over the chronology.

| Room | Composition | Its own interaction |
| --- | --- | --- |
| **Home** | A title card. The name is set very large and low on the page (the surname in italic, offset); one line beneath it; profiles at the bottom right; nothing else. | The name develops in reading order on arrival. Pointing at or focusing a room in the island rewrites the line to say what that room holds. With a mouse, a **focus pull** keeps letters near the pointer sharp while the rest soften slightly. |
| **Projects** | A two-column index. On the left, projects grouped by area (serif italic headings with mono counts) and numbered 01–15; each row shows an arrow when pointed at. On the right, a sticky **loupe** framed by crop marks that previews the project under the pointer or focus, with an arrow in a ring as its way in. | On arrival, the titles **decode**: mono glyphs in the accent resolve into the real type. Opening a project (a row, a tile or the loupe) grows a wide **sheet** out of where you clicked while its title flies into the heading and the rest of the sheet rises in behind it; the index defocuses and recedes. The sheet tells the story at one level; **Look closer** holds more for those who ask, mostly as **drawings** rather than paragraphs (see "Drawings" below), and the data model as tables whose keys open on a further click. Nothing on the sheet says how to close it: the close button, and the pointer turning to a zoom-out over the dark around it (where the sheet shrinks a touch in anticipation), are the cues. An **area heading** (pointed at or focused, its name steps forward, a small grid is drawn beside it, the shape its rows will take, and the numbers of its rows light one after another, down the list) focuses that area: its rows travel into a grid of tiles while the others step aside. Addresses: `/projects/#id`, `/projects/?area=key`. |
| **Research** | An index of **threads** (one today; each future thread is added and composed by hand), then one chapter per thread. | The WAAM thread is a **scroll story**: the frame stays put while the scroll tells it. First the problem and the field, then the pipeline's five stages, then a closing page that says the implementation is confidential and points to a related project. The scroll is laid out as **stops and journeys**: at each page's stop everything holds, fully shown, with the bar on the page's dot, for a few turns of the wheel. On a journey the bar, the drawing and the words move with the scroll, together: the page just read lifts away, the next page's drawing draws itself as far as you have scrolled, its words develop, and the bar travels on; all three arrive at once, so the words are fully legible exactly when the bar reaches the dot. A journey leaves quickly and arrives quickly, and a spring follows the scroll, so the bar snaps off one dot and onto the next; the dots change only on arrival, and reaching one is marked by a ring closing on it, like a focus point locking on. At a stop the **viewfinder locks onto the page**: corner marks close in around its words and drawing, lit in the accent for a moment, and stay while you are held there; they let go as soon as the story moves on. The bar starts low on the first page and is docked at the top for the stages; it never travels up through the page that is arriving: it fades where it waits and reappears docked. Its stages are buttons that scroll to their stop. The corner path follows the page being read. Without JavaScript the pages are simply listed. |
| **Photos** | The immersive room: a **wall** of photographs in columns of different widths that wrap around the title. The order is shuffled on every visit. | Arrival: the **camera is in close** on one photograph near the middle, large beside the title, with its neighbours pushed out and dimmed at the edges. The first scroll, swipe or key **pulls the camera back** and the wall slides in around it; so do Escape and a click beside the photograph (a click on it opens it). Pointed at, or reached with the keyboard, a photograph comes forward **whole**, springing as it grows across its own gutter (the same distance whatever its size, a little more than the gap, so it clearly rises above its neighbours; nothing is cropped); the rest of the wall stays as it is, and in the close-up pointing changes nothing. On phones the wall is a contact sheet instead (see "Narrow screens"). Each column **drifts on its own**: the page scrolls natively, and each column travels its whole length over the same distance, so longer columns move faster; each eases after the scroll with its own lag. The title stays **behind the wall**, drifting up more slowly, so the photographs scroll over it. They start at staggered heights and land level at the bottom. Opening a photograph **pushes the wall away** as it grows to fill the screen (uncropped), then crop marks settle on it; scrolling, dragging it away, Escape or a click in the dark put it back, and the wall gathers around it. Arrows and sideways swipes step. Address: `/photos/#id`. |
| **About** | A statement in display type, then two columns: the narrative on the left; contact and "Drawn to" on the right. Then a **chronology**: study, research and work as spans on one axis, with "now" in the accent. It stays professional and educational (no community or hobby tracks: the guild bot lives in Projects); honours such as the Dean's List and Tau Beta Pi sit in their degree's details. | The email address is the label itself: pointed at, a small copy mark appears beside it; clicked, its letters tip away and "Copied" bounces in with a small burst, then the address rolls back. The colophon says the site is the owner's idea and design, built by directing Claude Code with some prompts drafted in ChatGPT. Under the pointer (or the keys) a **row opens like a drawer**: it grows downwards, beneath each span its role develops in italic, and the row's name shows an arrow, because the name opens the track in the **lens** (below). Spans show a pointer. The chronology's **heading** is the word "Chronology" in the drum's italic, with its years beside it; pointed at, it steps forward and an arrow slides in, because it opens the lens at its first track (without JavaScript it is only a heading). Selecting a span develops its entry below, its **story** (what, where, when, in a sentence) on the left and its **particulars** (figures, notes, links, coursework) on the right, using the width the axis spans; while a long list of courses runs on beside it, the story stays in view. Planned time (a degree ending in 2028) is drawn fainter than time that has happened. Without JavaScript the chronology is a list of expandable entries; on phones it is three track rows (see "Narrow screens"). An entry with **coursework** (UT Arlington, Northeastern) lists its qualifications as rows: a mono kind above the name, a count and a chevron. Choosing a row **lays its courses out beneath the rows**, in place, never in a pop-out: the space opens to fit, the qualification's name flies from its row into the list's caption, the groups develop in from the top, and the row is lit (a line in the accent at its edge, its chevron turned) while the others step back. The rows never move, so another qualification is one choice away and swaps the list; the open row puts it away. Inside, three levels, each reached by choice: the courses, in the catalog's groups; a course opens to its description from the university catalog, developing like a print, with its point lit in the accent while it is read; and **Grade** develops the grade, with its term. A course counted by two qualifications is simply listed in both. The **university core** is not worth a visitor's time, so it waits in a closed fold at the end of the list, and the counts leave it out. A transferred course shows "Transfer credit" and its term. One course is open at a time; a list put away opens fresh next time, and whatever opens low down is brought into view once it has grown. The corner path follows (`~/about/uta/computer-science/operating-systems`). Address: `/about/#uta-computer-science`. Course codes never appear. |

**The 404 page** says "Not found" in display type, shows the address and suggests the nearest
room. The island is there, as everywhere.

### Drawings (Projects, "Look closer")

**Draw only what has a shape words cannot give.** A complicated flow of execution (threads
running at once, a signal arriving from outside), a layout in memory, a search tree, operations
on an image. A simple sequence or a list stays as a few words: a flowchart of a straight line is
decoration. Today: the checkpoint (its life, and its file), the shell (fork and exec), Collatz
(its stack frames), Red-Blue Nim (its search tree) and the image transformations (pictograms).
Four kinds, in `src/components/projects/diagrams/`, all built from the project's content file:

- **Flow:** threads of execution side by side, time going down: a signal or a fork crosses from
  one lane to the next (the checkpoint's `kill`, the shell's `fork`), lanes meet at a step that
  spans them (or something handed over, such as a file), and a dashed rule marks a pause in time.
- **Stack:** memory or a file, block by block in the order it grows or is written; slots in mono;
  a repeated block as a faint dashed copy; what is left out struck through beside it.
- **Minimax:** a game tree with its levels named, a branch cut off, the chosen line in the accent.
- **Pictograms:** a row of small line drawings with a few words each (image operations).

Rules: hairline boxes in `--line-2`, connectors in `--fg-4`, labels in mono, words in boxes kept
to a line or two; **at most one accent per drawing**, on the moment that matters (the signal, the
check that keeps the output honest, the move chosen); pictograms emphasise in ink, not the
accent. Each drawing stays behind its closed section, and draws itself in when opened: steps
develop row by row, lines reach out to them, arrowheads land last; on reopening it draws again,
and once drawn nothing moves. With reduced motion it is simply there. The caption stands beside
the drawing where there is room, like a label on a wall, and below it on phones, where groups of
three or more steps become a framed grid of two.

**What something is built with** is not drawn either: it is set as a framed sheet (the tools
field, `src/components/projects/Tools.astro`): each tool's name in the display face over what it
does in a mono label, two columns of hairline rows, crop marks at the corners like the site's
viewfinders. On opening, the corners close in and the rows develop.

### The lens (About's centrepiece)

A track's name (or its row on a phone), or the chronology's heading, opens the chronology's
**lens**: a viewfinder laid over the page rather than a sheet like Projects'. The page recedes
behind a scrim; the frame is only four corner marks, which open out from what was pressed, and
it takes nearly the whole screen, down to the island. Inside:

- **A drum of names** at the top left, like a focus ring. The track being read is in front, the
  next ones are turned away below it, and last of all comes the way back, "← About". The track
  pressed first comes first, then the others in order (pressing Research reads Research, then
  Study, then Work). Each name on the drum is a way to that track.
- **A ruler of the years** down the left (2022 to 2029). The track in view is **bracketed** on
  it, with a cap at the bracket's end, and a violet **dot** runs the bracket's whole length as
  the track is read, from its first year to its last.
- **The track** down its thread: each entry beside its own stretch of the line, a **progress
  bar**. It starts at a node with the start date, fills for what has happened, and ends in an
  **end mark** with the end date beside it. An entry under way fills to a violet "now", runs
  dashed beyond it, and ends in an open ring with its expected end, faint. Each entry is its
  **story** (where, the role in display type, the organisation in italic, a sentence) beside
  its **particulars** (figures, notes, links, and its coursework rows, whose lists lay out in
  place here too). While the particulars run on beside it, the story is kept in view; on a
  phone they stack, and the story scrolls on.
- **The way on** at the foot of the frame: the next track's name (or "About") beside a ring
  with a chevron. The ring **fills** as the track is read and is lit in the accent once the dot
  has docked.
- The close ring at the top right; the dark around the frame (zoom-out pointer); Escape; Back.

The scroll moves through it all (the lens is its own scroll container, so the scroll is never
taken over):

- **Reading:** each track is its own page. Scrolling reads down it as far as it is long, and the
  dot runs down the bracket with it. Every track takes at least a little scrolling to read
  (about half a screen), even one with a single short entry: that is its **give**, and the dot
  and the filling ring are what show it moving.
- **Docked:** when the dot reaches the end of its bracket it settles onto the cap with a small
  pulse, its halo widens, and the ring of the way on is complete and lit. This is the cue that a
  turn is next. Scrolling on **leans** into it: the page lifts a little, the corner marks draw
  in, the name of the way on brightens and its chevron sinks, and the next name on the drum
  leans a little toward the front.
- **Turning:** further scroll turns to the next track. The drum turns the rest of the notch, the page racks
  out of focus as the next focuses in from just below, its thread drawing itself with each entry
  developing (and its bar filling) as the line reaches it, the ruler's bracket glides to the new
  years, and the corner marks breathe in. All of it follows the scroll, both ways.
- **Letting go:** past the last track the lens lets go. Everything dissolves, the corners open
  outward and fade, the scrim lifts, the drum turns to "About" and the page comes back into
  focus, still with the scroll. When the scroll reaches the end, the lens closes.
- **Settling:** the scroll never rests between two tracks. Once it has gone a little way into a
  turn it carries on the way it was going, and a nudge comes back (to the lean, so the turn is
  still one scroll away). Backing out of a lean settles back onto the dot; a pause while leaning
  on stays where it is, so slow scrolling is never trapped. A glide's own movement never counts
  as the visitor's direction. One gesture turns one page at most, so a flick never skips a track
  or flings the lens shut (`scripts/lens.ts`). Native scroll snapping does not fit here: a wheel
  snaps only to the nearest resting place, and the next track is a whole turn away.
- **Growing pages:** a list of courses laid out in the lens makes its page longer. The lens
  measures again and keeps the reading where it was, on the same line while the page grows
  below it, on the dot if it shrinks past it; what opened is then brought into view.

The address follows the track in view (`/about/?track=work`), with the list of courses laid out
in it (`/about/?track=study#uta-computer-science`), and the corner path does too
(`~/about/study/computer-science`). With reduced motion the tracks change without movement, the
dot still runs its bracket (it is position, not motion), and the lens opens and closes at
once.

### Narrow screens

The language survives on phones; it is composed for the phone, not shrunk from the desktop.

- Text has its own scale (§4).
- The island tightens to fit and keeps every room.
- **Projects:** a row is its number, its title on one line where it can, the years beneath it in
  small type, and its arrow. Projects open as full sheets.
- **Research:** the story puts each page's drawing above its words. The stage bar is centred:
  each stage sits in the middle of its fifth of the screen, with the line from the first to
  the last. The threads index keeps to the status and the years; the chapter names the
  university.
- **Photos:** the wall becomes a **contact sheet**, three frames to a row, each the shape of a
  phone photograph (9:16), with every sixth frame twice the size, alternately left and right,
  like the selects marked on a sheet. Every photograph is whole in its frame; one shorter than
  its frame sits at the top of it, so each row's top edge stays straight. The page scrolls by
  itself and nothing moves on its own. The arrival close-up is the same as on wider screens,
  below the title, and pulling back lands the photograph in its frame on the sheet. Until then
  the sheet is one screen tall, so only what can be seen is fetched while the close-up loads. The viewer
  puts the caption under the photograph.
- **About:** only the statement and the ways in are shown. The background and "Drawn to" are
  folded rows that open smoothly when asked; the contact rows stay; the chronology is three
  rows (Study, Work, Research: the name in italic, its years, its count, an arrow), each
  opening the lens on that track. Without JavaScript, phones get every entry listed.
- Research's related project follows the story as its own card rather than squeezing into the
  story's last page: the story holds its last page a little longer while the card rises into
  the empty foot of the frame, comes to rest just under the words, and then both scroll on.

## 6. Navigation

- **Every room is labelled and always visible** in the island. Nothing is hidden behind a
  menu or an icon.
- **Home is always one step away**: the island's first item (`./Amogh`) and `~` in the
  top-left corner.
- **The current room** carries `aria-current="page"`, shows its slash, and sits under the lens.
- **Swipe between rooms.** A firm sideways swipe moves to the next or previous room in the
  island's order: two fingers on a touchpad, a finger on a touch screen, or a quick
  click-and-drag with a mouse. "Firm" means fast and decidedly horizontal, so scrolling,
  selecting and tapping never trigger it. At either end the island nudges instead. It stands
  down while something is open on top of the page, inside anything that scrolls sideways,
  and near a phone's screen edges. It is an extra, never the only way: the island is always
  there.
- **Real URLs and real history.** Rooms are ordinary pages. Project sheets, areas,
  photographs and the chronology's tracks use addresses (`/projects/#id`, `/projects/?area=key`,
  `/photos/#id`, `/about/?track=key`), so Back closes them and links to them can be shared. A
  list of courses laid out in place names itself in the address (`/about/#uta-physics`) without
  adding to history, as a disclosure should. Modified clicks (open in a new tab) are never
  intercepted.
- **Links to other sites open in a new tab** (`target="_blank"`, `rel="noopener"`, and a
  hidden "(opens in a new tab)" for screen readers). Moving between rooms stays in the tab, so
  history and the room transitions keep working.
- **No scroll-jacking.** The page always scrolls natively. On Photos the columns follow the
  scroll at their own pace; the one scroll that is taken is the first, which steps back from
  the close-up instead of scrolling. The research story's stops hold what is drawn, never the
  scroll itself.
- **No address bubble.** Browsers show a link's address at the bottom of the window while the
  mouse is over it. Here a link sets its address aside while a mouse rests on it
  (`scripts/quiet-links.ts`), and gives it back the moment anything could need it: as a plain
  click begins (so navigation and handlers see an ordinary link), on a middle or right press or
  a modified click (new tab, the link's menu), for the keyboard and touch, and when the pointer
  leaves. It stays a link to assistive technology throughout, keeps its pointer, and hovering
  another room still prefetches it. Scripts read a link's address with `hrefOf()`.

## 7. Motion

Motion explains a change the user caused, or the arrival of a room. Nothing moves while the
page is idle (this is tested).

| Token | Value | For |
| --- | --- | --- |
| `--dur-1` | 140 ms | Feedback: colour and hover |
| `--dur-2` | 240 ms | State: pressed, copied, selected |
| `--dur-3` | 420 ms | Spatial: panels, markers |
| `--dur-4` | 640 ms | Perspective changes |
| `--dur-develop` | 1100 ms | A title coming into focus on a first visit (620 ms on later pages) |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Most things |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Things that travel (camera, layout) |
| `--ease-spring` | a `linear()` spring with about 6 % overshoot | Things that arrive (markers, "Copied") |
| `--ease-glide` | a soft `linear()` spring, about 1 % overshoot | The island's drop gliding between rooms |

Scripted motion uses the same curves from `scripts/motion.ts` (plus a softer, longer spring
for large things that travel far, such as a sheet or a photograph opening). The island's drop
is simulated rather than eased: real springs (`Spring` in `scripts/glass.ts`) for each of its
edges and for its lift, slow and well damped, running only while it moves.

Principles:

- **Arrivals play once.** Later pages of a visit get shorter versions (`html.returning`). The
  decode plays once per page per visit, and never on Back or Forward.
- **Spatial continuity.** Opening something grows it out of where you clicked and returns it
  there: row or loupe → sheet, title → heading, rows → area tiles, close-up → its place on the
  wall, tile → full-screen photograph. The lens flows between rooms; the room you leave and the
  one you arrive at slide in the direction of travel.
- **The drop is carried between rooms by the browser.** On a room change the old page says where
  its drop was on screen and leaves it as plain glass; the new page puts its drop where it belongs
  and the view transition glides it there from the old spot (`--ease-glide`), by transform and
  scale alone, so the compositor runs it and nothing the arriving room does while it starts can
  hold it up. The labels stay whole under it until it lands; then it shows them through itself
  again. The island's script runs before every room's own. (The one pause left is the browser's:
  between the old page's last frame and the new page's first, nothing can move.)
- **Input is never lost or delayed.** A new action finishes whatever animation is still
  running and starts at once. While a same-document view transition animates, the browser
  hit-tests its overlay rather than the page; `scripts/vt-input.ts` finishes the animation and
  delivers the click to what is really under the pointer. While a photograph flies home, the
  viewer is inert, so clicks reach the wall.
- **Scroll stories move with the scroll.** The research story's bar, drawings and words are
  positions of the scroll, smoothed by a spring, so they can never fall out of step with it or
  with each other; only a change of state (a dot reached) plays as an animation.
- **Cheap to render.** Motion uses transform, opacity and short-lived filter. Each photo
  column is one composited layer moved by one transform; the drift loop runs only while a
  column is still catching up.
- **Reduced motion** (`prefers-reduced-motion`): no develop or decode, no rack focus, no
  close-up and no drift (the wall scrolls with the page), and instant opening and closing.
  `--motion: 0` zeroes every distance. Everything remains reachable.

## 8. Microinteractions

- **Email → Copied** (About). The address itself is the control. Its letters tip away one after
  another and "Copied" springs in, letter by letter, with a small burst of the accent; then the
  address rolls back.
  - Success shows only after the clipboard write succeeds. A failure says "Couldn't copy".
  - The result is announced politely.
  - Repeated clicks keep one timer, and copying again replays the confirmation.
  - Profiles always open the profile (in a new tab); they are never silently copy-only.
- **Viewer "Copy link"** copies `/photos/#id`.
- **A stage reached** (Research). A ring closes on the stage's dot as the dot lights, like a
  focus point locking on: once per arrival, not while the bar races past, and not with reduced
  motion.
- **Rows** shift 4 px, their number turns to the accent and an arrow appears, on hover or focus.
- **Area headings** (Projects) step forward and draw their grid, and the numbers of their rows
  light one after another: the shape and the members of what will open.
- **The island** grows slightly under the pointer; its drop lifts and swells while pressed
  (with a small jelly overshoot), can be dragged along the island to choose a room, and keeps
  a glint on its rim turned towards the pointer.
- **Focus** is never a ring. Everything that takes focus shows it with its own designed cue,
  usually the one it shows under the pointer: rows shift and light, the island grows and its
  drop swells, a photograph lifts, links brighten over an accent underline, a chronology span's
  bar thickens and its row opens.
- **One cue at a time.** The page remembers whether the visitor last used the keys or a pointer
  (`data-keys` or `data-pointer` on `<html>`, set by `scripts/focus.ts`), and only that hand's
  cues show: in CSS, hover cues are written `:hover:where(:not([data-keys] *))` and focus cues
  `:focus-visible:where(:not([data-pointer] *))` (the `:where()` keeps every rule's
  specificity). Moving the mouse quiets the focus cue (focus stays where it was, for the next
  Tab); a key quiets the hover cue. Without JavaScript neither is set and both show. Escape does
  not count as a change of hands, so something opened with a click and closed with Escape comes
  back quietly (`returnFocus()`).
- **Selection** uses the deep violet.

## 9. Accessibility

- Landmarks: the corners are the page `header`, then `main`, and the island is `nav "Main"`.
  A skip link goes to `main`.
- Interactive widgets use native elements:
  - the research story's stages are buttons; each page is an `article` with its own heading;
  - the chronology spans are toggle buttons (`aria-pressed`);
  - the project sheet is a `dialog` role with its title as its name, and returns focus to its
    row;
  - the photograph viewer is a modal `dialog` named by the photograph's description, and
    returns focus to the photograph's place on the wall, which is brought into view.
- Keyboard: Tab follows each photo column top to bottom and arrow keys move across the wall;
  the focused photograph is always scrolled into view.
- Focus is shown by designed cues, never an outline (§8). `a11y.spec.ts` tabs through every
  room and an open sheet and checks that each stop changes visibly, with no outline.
- **Without JavaScript nothing pretends to work.** Project sheets open through `:target`,
  Research lists every page of its story, About uses its list mode, and Photos is a plain
  masonry of every photograph. Controls that need a script (copy buttons) are not shown;
  About shows the address as text instead.
- Contrast: every text token passes WCAG AA on every surface it sits on (§3).
- Verified with axe on all rooms and their main states, on desktop and phone (see
  `docs/VERIFICATION.md`).

## 10. Performance

The site is static HTML with small, page-scoped scripts and no third-party requests.
Photographs are resized at build time into WebP at eight widths, and each tile asks for the
width its column is drawn at.

- **Lighthouse (lab)** and **frame pacing** are recorded in `docs/VERIFICATION.md`.

**Rooms are prepared before they are entered.** The pause between rooms was the browser loading
and drawing the next page while it held the old one on screen. Now, where the browser can
(Chromium's speculation rules, through `astro:prefetch` with `experimental.clientPrerender`),
the next room is prerendered out of sight: loaded, laid out and drawn. Moving to it then skips
its whole load, and only the page transition is left (about 40–70 ms, the browser photographing
the old page, against 55–140 ms before on a local server, plus the network round trip on the
real one). What is prepared:

- the rooms a swipe away, once the current room has loaded and the browser is idle
  (`scripts/swipe.ts`);
- any room a link points to, the moment it is pointed at, focused or pressed
  (`scripts/quiet-links.ts`, which already asked for a prefetch there);
- nothing on a slow or data-saving connection. Elsewhere (Safari, Firefox) the next room's HTML
  is fetched instead.

The island's glass maps (glass.ts) are drawn once in a visit, when the first room is idle, and
remembered for the tab: every later room applies them at once instead of drawing them while it
arrives.

A prepared room must not arrive while nobody is looking. While `document.prerendering` is set,
`html.prerendering` holds every CSS animation on its first frame, and the arrival decisions
(first visit or returning, whether titles decode) wait in `Base.astro` until the room is shown;
the title decode waits too (`Decode.astro`). An arrival driven by a script must start on
`prerenderingchange` when the page is prerendering. Chrome turns prerendering off while DevTools
is attached, so measure it in a browser without DevTools (see `docs/VERIFICATION.md`).

New effects must hold those numbers. Measure before and after (`npm run perf`).

## 11. Content principles

- Nothing is invented. Every fact comes from the owner's private notes (kept outside this
  repository) or from a public source the owner controls. Conflicts are recorded in
  `docs/VERIFICATION.md`.
- The site says less than the source material on purpose. The home page greets; the detail
  lives in the rooms.
- Private material never enters the repository: no phone number, private links, certificates,
  or internal research detail. The research story is a high-level overview only. See
  `docs/CONTENT.md` → "Private source material".

## 12. How this direction was chosen

Three structurally different prototypes were built and rendered in a browser. They are
git-ignored and live in `design-review/concepts/`.

| Concept | Idea | Verdict |
| --- | --- | --- |
| **A · Darkroom** | Cinematic minimalism: a title-card home, develop reveals, a floating labelled island, rack-focus transitions | **Chosen.** It had the most character, was the most comfortable on black, the simplest home page, obvious navigation, and transferred to all five rooms and to phones. |
| B · Index | The navigation *is* the home page: giant room names that rewrite the context | Strong, but the giant-navigation pattern is a known trope, its bright masses of type were uncomfortable, and counts collided on phones. Its idea survives as the island's room hints on Home. |
| C · Plates | Rauno-like zoomable canvas of plates | The most like the reference, which made it derivative; it broke on phones. Its camera survives in the Photos room. |

The Photos wall takes its gestures from camillemormal.com, which the owner named as the
reference for photo organisation and motion: one photograph opening pushes the others away,
and a scroll puts it back.

The island's glass follows Apple's Liquid Glass, as the owner asked, by adapting two
open-source web recreations, both MIT-licensed: **liquid-glass** by Shu Ding (the displacement
map drawn from a signed distance field) and **liquid-glass-react** by Max Rovensky (the colour
split as three displacement passes, refraction through backdrop filters, a pointer-led rim
highlight). Their copyright and licence notices are kept in `src/scripts/glass.ts` and ship
as `public/third-party-notices.txt`. Credits live in the code and these docs, not on the site's
pages.

The prototypes, rendered captures, the critique and every round of renders are in
`design-review/`: `concepts/`, `references/`, `iterations/v1/` to `v3/`, `final/` and
`critique.md`.

## 13. Things not to add

Each of these has been considered and rejected. If you want one, first explain in this file
why the reason no longer holds.

- **Focus rings** or outlines, on anything. Focus is shown with the element's own cue (§8).
- **Two cues at once.** A focused thing and a pointed-at thing are never lit together (§8).
- **A panel for the lens.** About's lens is a viewfinder (corner marks over a scrim), never a
  sheet like Projects'; the rooms' centrepieces stay distinct.
- **A pop-out for coursework.** Courses are laid out in place beneath their qualification's
  row, beside the entry's story, on the page and in the lens. A sheet over the page left the
  page's right half empty and hid the story it belongs to.
- **A turn with no warning.** Every track in the lens takes some scrolling to read, and the dot
  docking at the end of its bracket says a turn is next; a short track must never turn on the
  first notch.
- **Scroll-driven springs and lifts on phones.** A "loupe" that lifted the photograph passing
  the middle of the screen read as a bug and was removed; a phone's wall stays still under the
  finger.
- **Instructions.** No text that tells a visitor what to do: "Esc or click outside", "Scroll
  or Esc to step back", "Select a project to open it", "Open project", "Focus", the word "copy"
  beside the email, notes such as "Also counts toward…", or sentences explaining how a sheet
  works. Every action is cued visually: the pointer (zoom-in on what opens larger, zoom-out on
  the dark that closes, grab where something drags), an arrow or chevron where something opens,
  a hover response, a close button, a mark drawn rather than written (the grid beside an area,
  the copy mark beside the email, the chevron at the foot of the research story). If something
  is ambiguous, add a visual cue, never words. Labels that name a thing or a destination
  ("Grade", "All areas", "Close", a section's title) are not instructions. `site.spec.ts`
  checks every room and open state for instruction phrases.

- **More pages.** There are exactly five rooms. Writing, Uses, Now, Craft, Contact,
  Experience, Skills, Publications or a separate CV page do not get their own pages; their
  content belongs in the five rooms as states or sections.
- **Résumé sections on Home.** No selected projects, experience, skills, email or photo
  previews on the home page.
- **Project cards** with images, technology pills and buttons. Lists of technology logos.
  Skill or progress bars.
- **A pager inside a project sheet.** A sheet is one project; you close it to choose another.
- **Numbers on photographs.** Photographs carry no numbering or counters.
- **Decorative motion.** No animated or gradient backgrounds, particles, abstract shapes,
  cursor followers, custom cursors, marquees, or anything that moves while idle.
- **Gradient text, heavy shadows**, or a second accent colour. The accent is for state only.
  The island's glass is the one glass surface, and it exists because it is the navigation.
- **A border or rim on the island**, inset light rings, or a dark ring around it. A static
  highlight on the drop: its glint follows the pointer.
- **Credits on the site's pages.** Third-party code is credited in the code and the docs.
- **Pure white text**, or dimming body text below `--fg-2` to "look minimal".
- **Hiding navigation** behind a menu button, an icon-only dock, or a gesture. Swiping between
  rooms is an addition to the island, not a replacement.
- **Hijacking scroll**, or blocking input for an animation.
- **Darkening or filtering photographs** to match the theme, cropping them in the viewer,
  stock photos, or generated images presented as photographs.
- **Analytics, trackers, cookie banners, comment widgets, contact forms** or third-party
  embeds.
- **Fabricated or inflated content**: no unverifiable metrics, invented roles or dates, or a
  "publications" list for unpublished work.
- **Implementation detail of confidential research.** The research story stays at the level of
  the problem, the stages and what each is for.

## 14. Deviations from the brief

| Brief | Decision | Reason |
| --- | --- | --- |
| Suggested foreground greys (`#C4C4C4`/`#A1A1A1`/`#787878`) | Warm greys `#d2ccc2`/`#a9a49b`/`#858078`, with `#e6e0d6` for display type | Neutral greys on pure black read cold and flat; the warm cast belongs to the darkroom idea and stays comfortable. `--fg-3` was raised to `#858078` so metadata passes AA on the sheet's surface (`#7d7870` measured 4.49 : 1 there). |
| Muted blue accent `#91A4C2` | Violet `#8369ff` | Chosen by the owner (it replaced a darkroom red). It is used only for state, so the site stays monochrome in practice. |
| "Any link opens in a new tab" | Links to other sites open in a new tab; the rooms stay in the tab | Opening every room in a new tab would break Back, history, swiping between rooms and the room transitions. |
| A masonry wall "scaled" as needed | Every photograph keeps its proportions; columns have different widths instead | The photographs are all tall phone portraits, so equal columns would be a uniform grid. Varying the column widths gives the masonry its rhythm without cropping anyone's composition. |
