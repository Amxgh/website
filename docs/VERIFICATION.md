# Verification

The results of verifying the site after its third, fourth and fifth rounds of changes, 14 December
2026 (the fourth: the island rebuilt as liquid glass after Apple's, the Photos title behind the wall,
the new colophon; the fifth: the research story tied to the scroll with stops, ways out of the Photos
close-up, a veil for the wall's hover, no address bubble on links, and the Dark Reader opt-out; the
sixth: drawings instead of paragraphs in every project's "Look closer"; the seventh: the island's drop
carried between rooms by the browser, a steadier photo wall, drawings only where a flow is
complicated, a sheet of tools for this site, and the research story's bar and viewfinder lock; the
eighth, 15 December: coursework on About, for each UT Arlington qualification; the ninth: visual
cues instead of instructions, a professional chronology with its honours, Northeastern's
coursework, the paper's venue, a photo that lifts into its gutter, and rooms prepared before
they are entered; the tenth: focus shown by designed cues instead of rings, a photo wall that
never dims and lifts further, a loupe and uneven columns on phones, the research story's related
project on phones, and the site and the résumé engine credited to the owner's direction of
Claude Code and ChatGPT; the eleventh: a type scale for phones, a contact sheet of photographs
on phones, an About page that tells only what is asked for on phones, a centred stage bar, one
cue at a time, and the chronology's rows that open like drawers and tracks that open on their
own; the twelfth: one row lit at a time on Projects, and About's centrepiece, the chronology's
lens; the thirteenth: a wider lens with each entry's story beside its particulars, a
"Chronology" heading that opens it, courses laid out in place instead of a pop-out, and a dot
that runs each track's bracket and docks before a turn).
Everything here was measured on this machine; nothing is estimated unless it says so.

- **Machine:** Windows 11, Google Chrome 158 (headless, driven by Playwright), Node 24.13.
- **Site and tools:** Astro 7.5.1, Playwright 1.66, Lighthouse 13.8, axe-core 4.14.

## 1. Build and code

| Check | Command | Result |
| --- | --- | --- |
| Types and content schemas | `npm run check` | 0 errors, 0 warnings (67 files) |
| Production build | `npm run build` | The five rooms, plus `404.html`, `robots.txt` and the sitemap. The 59 photographs become 384 WebP files (eight widths each, up to the original's size). The first build with new photographs takes about 50 s; later builds about 4 s. |
| End-to-end tests | `npm test` | **170 passed** on the final code of the thirteenth round |

## 2. Automated tests

The tests run against a production build. `tests/` has 170: 154 on a 1440 × 900 desktop and 16
on Chrome's Pixel 7 emulation.

| Spec | Tests | What it proves |
| --- | --- | --- |
| `site.spec.ts` | 35 | **Cues, not instructions.** No room or open state (a project, an area, a photograph, a list of courses laid out, the lens, the 404 page) contains an instruction phrase ("click", "Esc", "scroll to", "open project"…); the research story points onward with a drawn chevron.<br>**Rooms prepared before they are entered.** Once a room is quiet, the rooms a swipe away are asked for as prerenders, and a room pointed at in the island at once; a simulated prerender holds every arrival animation paused and the titles undecoded until the room is shown, then plays them. The island's glass maps are drawn once in a visit and applied in the next room at once.<br>**The drop between rooms.** On a room change the new page's drop already rests at its room (while the old page's is carried as plain glass), and its glide is a transform-only animation, which the compositor can run alone; once it lands it shows the labels again.<br>**Links under the mouse.** Hovering a link sets its address aside (no `href`, `data-quiet-href` holds it) while it stays a link with a pointer, and leaving gives it back; a plain click still navigates; a Ctrl-click opens a new tab with the real address; a key press gives the address back. Every room carries `<meta name="darkreader-lock">`.<br>**The island.** It has no border, inset ring or outer ring; the glint on its drop turns to the pointer (left of the drop: left rim; right: right rim); pressed, the drop lifts above 1.12 × and settles back to 1 when let go, without changing page.<br>**Architecture.** <ul><li>The island lists exactly the five rooms, marks the current one with the lens, and holds no email.</li><li>Home is one step away (`./Amogh`, and `~` in the corner); the corner is a path to the room and never repeats the name.</li><li>Every room loads directly and survives a refresh; removed routes return 404; the sitemap lists exactly the five rooms.</li><li>Back and Forward work; a mistyped address gets a suggestion; the skip link works.</li><li>External links go only to verified hosts (GitHub, LinkedIn, and the UTA and Northeastern catalogs) **and open in a new tab** with `noopener`.</li><li>A firm sideways touchpad swipe moves to the next room (and Back returns); at the last room it goes nowhere; gentle or diagonal scrolling never changes room; on a phone a finger swipe moves between rooms.</li></ul>**Layout.** No horizontal overflow at 320, 375, 390, 768, 1024, 1440 or 1920 px, on the five rooms plus an open project, an area in focus and an open photograph. Headings outrank entries. The custom selection colour applies.<br>**Motion.** Nothing runs once arrivals finish. Reduced motion: no reveals, no close-up and no drift. |
| `home.spec.ts` | 6 | <ul><li>Home is a greeting: fewer than 45 visible words and no section headings.</li><li>Pointing at or focusing an island room rewrites the line.</li><li>The Boston clock.</li><li>The name arrives in order: every letter of "Amogh" before "Modgekar", every letter of "Modgekar" before "Desai".</li><li>No email on Home or in the island.</li></ul> |
| `projects.spec.ts` | 25 | <ul><li>A project pointed at goes quiet when the pointer moves on to an area heading: no row keeps a wash, though the loupe still shows the project.</li><li>**One cue at a time.** With the keys on one area heading, the mouse on another lights only that one (focus stays where it was); a Tab with the mouse still resting lights only where focus goes.</li><li>Drawings only where the shape matters: the checkpoint, the shell, Collatz (its stack frames), Nim and the image transformations; this site's tools are a framed sheet, with a name over each role and crop marks; everything sits inside a section closed until opened.</li><li>The life of a checkpoint is two lanes ("The program", "Another shell"), and the `kill` signal's arrow reaches the step it interrupts on the same row, in the accent.</li><li>A drawing draws itself in when its section opens and again when reopened, then nothing runs.</li><li>On a phone, every kind of drawing fits inside its sheet.</li><li>Areas and numbering; the decode plays once per visit while the real text stays in the DOM.</li><li>The loupe previews, and clicking it opens that project.</li><li>Rows show an arrow and a pointer; the preview's way in is an arrow in a ring and an area shows a small grid, drawn, not written.</li><li>A project opens in place at `#id` and closes with Escape, Back, the scrim or the close button, returning focus; Forward reopens it; deep links work.</li><li>The sheet has no pager and no instructions: the close button and a zoom-out pointer over the dark are the cues.</li><li>An area heading opens the area as tiles at `?area=key`; a project opens from it and closes back into it; Escape leaves; the address opens it directly.</li><li>"Look closer" takes two clicks to reach a data model's keys.</li><li>Modified clicks open a new tab; rapid use stays consistent; without JavaScript `:target` sheets work; on phones, projects open as full sheets.</li></ul> |
| `research.spec.ts` | 15 | <ul><li>On a phone the docked stage bar is centred: its stages evenly spaced, as far from each edge, the line running from the first to the last.</li><li>The threads index links to each chapter.</li><li>The bar is either low or docked, never on the way between, and is out of sight while it changes place.</li><li>At a stop the viewfinder locks onto the page (around its words) and lets go as the story moves on.</li><li>The story turns its pages with the scroll; the stage bar marks the current stage and lights those passed; the corner path names the page.</li><li>At a stop the words are fully opaque and unblurred, every stroke of the drawing is drawn, and the bar sits exactly on the dot; scrolling a little either way changes nothing.</li><li>Between stops the bar, the drawing and the words all advance with the scroll and none is complete; the next dot is not current until arrival, when all three complete together.</li><li>Reaching a stop plays the ring once; holding there does not replay it; leaving and coming back does.</li><li>A stage on the bar scrolls to its page.</li><li>The last page links to the related project in Projects.</li><li>The story never mentions model names, methods or tooling (YOLO, RAG, LLM, GPT, Llama, embeddings, fine-tuning, vector stores).</li><li>Without JavaScript every page is listed; with reduced motion the pages still turn, without lift, and the drawings are whole; on a phone the story reads page by page.</li><li>On a phone the related project follows the story as its own card (the last page no longer carries it): where the story lets go, the card has risen to rest just under the last page's words (between 8 and 72 px below them); it comes fully into view above the island at the end, and opens the project.</li></ul> |
| `photos.spec.ts` | 23 | <ul><li>Pointed at, a photograph grows whole across its own gutter (between 0.9 and 1.4 of the gap on each side), overlapping a neighbour by less than half a gap, and the image itself is not zoomed.</li><li>Pointing at a photograph darkens nothing: every other photograph keeps full opacity, no filter and no veil.</li><li>Focus on the wall is the lift, never a ring: a photograph closed after a click is focused again without an outline or a lift, and one reached with the keyboard lifts.</li><li>A click beside the arrival close-up steps back to the wall and opens nothing (no viewer, no address); so does Escape.</li><li>The title stays behind the wall as it scrolls (not faded: covered), drifting up more slowly.</li><li>The arrival close-up is more than 1.4 × its photograph's place on the wall, and the first wheel steps back without scrolling the page.</li><li>The order differs on every visit.</li><li>No numbers on the wall or in the viewer.</li><li>Columns come to rest at different offsets, and at the bottom every column's last photograph lands level, above the island.</li><li>Opening: the address follows (`#id`), the rest of the wall animates away, the photograph fills the screen's height uncropped, its description is its alt text; Escape returns focus to its place on the wall.</li><li>Back closes and Forward reopens; arrows step without stacking history; a scroll or a click in the dark closes; a shared address opens the photograph.</li><li>Rapid open and close stays consistent; modified clicks open a new tab.</li><li>Keyboard: arrows move across the wall and the focused photograph stays in view.</li><li>Without JavaScript the photographs are a plain masonry, every one with real alt text.</li><li>On a phone: a swipe steps back, two columns, a tap opens a photograph across the screen with its caption below it, and dragging it down puts it back.</li><li>On a phone the wall is a contact sheet: three equal frames to a row, every sixth frame more than twice as wide and on alternate sides, each photograph whole inside its frame in its own proportions; the sheet is never moved by a script, nothing keeps running after a scroll, and nothing overflows sideways.</li></ul> |
| `about.spec.ts` | 30 | <ul><li>**Rows and the lens.** Pointed at, a row grows and shows each span's role beneath its bar and an arrow by its name. A track's name opens the lens at `?track=research`: the drum runs Research, Study, Work, About with Research in front, the page behind is inert, the corner path reads `/research` and the way on names Study. The chronology's heading opens it at Study, and closing hands focus back to the heading. Scrolling with the wheel passes through `?track=study`, `?track=work` and `?track=research` and then lets go: the lens closes, the address is `/about/` and the page is no longer inert. The close ring, a click in the dark at the edge, Escape and Back each close it, focus returning to the name. A name on the drum goes to its track, and "About" closes the lens.</li><li>**The dot and the give.** On Research (one short entry) the dot starts at the top of the bracket and only moves on down, notch by notch, while Research stays in front; it takes at least four notches to dock at the bracket's end, where the ruler and the way on are marked docked and the ring has filled; only scrolling on turns to Study. A pause while leaning on stays leaning; backing out of it settles onto the dot.</li><li>Each entry's bar: UT Arlington ended (Aug 2022 at the top, May 2026 level with its end mark, the bar filled); Northeastern under way ("now" on its bar, May 2028 as its expected end).</li><li>**On a phone** the background and "Drawn to" are folded rows (the prose shows once asked), and the chronology is three rows (Study, Work, Research). A row opens the lens, and swipes read on through `?track=work`, `?track=research` and `?track=study` until it lets go back to the rows. In the lens a list of courses lays out beneath its rows, fits the screen, its courses open, and the story is not held over it.</li><li>The chronology shows one entry at a time, with ←/→; "now" sits at today's date. List mode without JavaScript.</li><li>The colophon credits the owner's idea and design, Claude Code and ChatGPT, and links the source in a new tab; no cookies line, and no font, framework or third-party credits on the page.</li><li>**Coursework.** The UTA entry lists its four qualifications beside its story (31, 12, 6, 4 courses), and each list holds exactly that many outside the fold. A row lays its list out beneath the rows (`#uta-computer-science`, the path follows), the rows stay where they are within the entry, another row swaps the list and the open one puts it away (the address and path clear); the page is never made inert. A course opens to its catalog description (the path names it) and then to its grade with its term; one course is open at a time; a list put away opens fresh. Courses counted twice are listed in both, with no note: a row is its point, its name and its chevron. The university core waits in a closed fold at the end, outside the counts, and a course opened at the bottom (with its grade) comes fully into view. Transferred courses say "Transfer credit" with their term; Artificial Intelligence notes Honors credit. Northeastern's courses show their state, never a grade. Arriving at a list's address selects its entry and lays the list out in view. The page never mentions Latin honours, honors research or a GPA, and its HTML contains no course code. Without JavaScript a list shows by its address and its courses and grades still open.</li><li>**Coursework in the lens.** A list laid out in the lens names itself in the address (`?track=study#uta-computer-science`) and the path (`/study/computer-science`, then the course), grows the lens's scroll by more than 400 px and leaves the page's own copy closed; put away, the address and the scroll return. Arriving at `?track=study#uta-mathematics` opens the lens with that list laid out and in view; Escape closes it to `/about/`.</li></ul> |
| `copy.spec.ts` | 5 | <ul><li>About shows `website@amxgh.com` itself; pointed at, it shows a copy mark, never the word; a click copies exactly that, "Copied" springs in without moving anything, it is announced, then resets.</li><li>Repeated clicks keep a single timer.</li><li>A failed copy never claims success.</li><li>The viewer copies `/photos/#id`.</li><li>Profile links are links that open in a new tab, never copy-only.</li></ul> |
| `a11y.spec.ts` | 31 | axe (WCAG 2.0/2.1/2.2 A and AA plus best practice) finds no violations on any of the following.<ul><li>The five rooms and the 404 page.</li><li>States: a project open, an area in focus, the research story half-way, the photo wall, the photograph viewer.</li><li>Each kind of drawing open: lanes and a memory layout (the checkpoint), a search tree (Nim), pictograms (image operations), stack frames (Collatz), and this site's sheet of tools.</li><li>The chronology's lens open (on a desktop and on a phone).</li><li>Phone: Research, About, Photos.</li><li>A list of courses laid out on the page, with a course and its grade showing; and a list laid out in the lens.</li></ul>**Focus without rings.** On each room, an open project, a list of courses laid out and the lens, every tab stop has no outline and visibly changes (its colour, transform, underline, size or the island's lens), compared with the same element unfocused. |

### Problems found in this round, now fixed

| Problem | Cause | Fix |
| --- | --- | --- |
| At some window sizes the Photos "pull back" zoomed in | The photographs are all tall portraits, so three wide columns made each tile taller than the close-up | Column count follows the photographs' shape (about two per column on screen); the close-up takes the full height beside the title; it is chosen from the narrower columns |
| On phones the half-faded title was drawn over the photographs | The header sat above the wall | The header sits behind the wall (in front only during the close-up) and fades sooner |
| On phones the viewer's caption covered the bottom of the photograph | The photograph's size was measured before the dialog, and so its caption, was laid out | It is measured after the dialog opens, in the same frame |
| Arrow-key focus on the wall could leave the photograph off screen (one run in three) | After focus, the browser scrolls the element "into view" as if it moved with the page; and a column still easing was judged by where it was drawn, not where it would settle | Arrow keys focus without the browser's scroll; visibility and left/right neighbours use each column's settled position; the wall puts the page back before the next frame. The test then passed 10 times in a row. |
| axe: `aria-allowed-role` on the project sheet | `role="dialog"` is not allowed on `<article>` | The sheet is a `div` with the dialog role |
| axe: `target-size` on `~` in the corner (on Photos) | A one-character link, close to the wall's links | `~` has a 24 px target, drawn in the same place |
| The email button's name ended in "copy" | The hover cue is CSS generated content, which counts towards the name | `content: 'copy' / ''` (empty alternative text) |
| Photos on a phone: LCP up to 3.0 s | The close-up image could only start loading after the page's script had run | An inline script shuffles while the page is parsed and starts the close-up's smallest file at once; the sharp file follows once decoded, under the develop blur |
| "tracking ·source" in the colophon | Astro's whitespace compression dropped the space before the link | An explicit space |
| **Round 4:** the drop's colour split turned its label into coloured noise when lifted | A bend of up to 14 px at the rim of a 36 px drop pulls the label's own glyphs into the rim, three times over | A thin rim (8 px), a slight bend (2.5 px, 4 px lifted) and a smaller split |
| The drop's glint read as a white ring | The highlight covered most of the rim | A smaller highlight, so only the arc facing the pointer is lit (and a faint one opposite) |
| Coloured blotches on large text behind the bar (phones) | The bar's rim band was a third of its height, with a colour split | A narrower rim, one pass for the bar (no split), a little more blur |
| Home on mobile: blocking time up to 740–910 ms in some Lighthouse runs | The glass maps were computed on the main thread during start-up, and refraction re-rendered while the island rose into place | The maps are drawn from the capsule's geometry directly (no repeated distance-field calls), when the browser is idle and after the island has arrived; three runs then scored 99, 99, 99 (30–70 ms) |
| Lighthouse colour contrast 4.1 : 1 on Projects (desktop) | Decoding glyphs were the accent at 85 % opacity, caught mid-animation now that the decode is slower | Full-strength accent (5.4 : 1) |
| Flaky tests under full load (copy timer, touchpad and finger swipes, column landing, loupe) | Each depended on the test process's timing, or hovered a row hidden behind the island | Timing is measured inside the page, gestures are sent as single firm movements, the landing is awaited as a state, and the loupe test uses a row clear of the island |

## 3. Visual and interaction verification

Every room and state was rendered in Chrome and the captures were inspected: screenshots, and
screen recordings stored as contact sheets (`.jpg`) and animated images (`.webp`). All review
material is in the git-ignored `design-review/`:

| Folder | Contents |
| --- | --- |
| `baseline/`, `references/`, `concepts/`, `iterations/v1/`, `iterations/v2/`, `final/`, `critique.md` | The earlier rounds: the first version, the reference sites, the three prototypes, the critique and its renders |
| `references/camille/` | camillemormal.com recorded: arrival, the first wheel, a click on a project, Escape |
| `iterations/v3/` | This round, room by room: the liquid-glass island (`glass-*`), project sheets and areas (`projects-*`, `sheet-*`), the research story at every step (`research-*`), the photo wall in three passes (`photos/`, `photos-b/` desktop; `photos-m/`, `photos-m2/` phone) and the email (`about/`) |
| `final-v3/` | The final set: every room on desktop and phone, the wall after stepping back, the end of About, the home reveal and an island press, recorded |
| `iterations/v4/`, `final-v4/` | Round 4: the island's glass at rest with the pointer left, right and above; pressed; dragged across rooms; a click to another room recorded across the page change; over photographs; on a phone (press, drag, settle). The Photos wall scrolled, with its title gone behind it. |

**Motion checked from recordings this round:**

- the name developing word by word (first name, then each word of the surname);
- the island: hover growth, the lens flowing to a pressed room, dragging it, rack focus between
  rooms in the direction of travel;
- the projects decode (slower), a sheet growing out of its row or the loupe and closing back,
  an area's rows becoming tiles and back;
- the research story: the stage bar docking at the top, pages turning, drawings drawing in;
- the Photos close-up and pull-back, the columns drifting at different speeds and settling one
  after another, a photograph opening (the wall pushed away), stepping, and closing (the wall
  gathering back);
- the email's letters tipping away and "Copied" bouncing in, with the clipboard contents
  verified.

## 4. Performance (lab)

### Lighthouse

`npm run perf`: production build, Lighthouse 13.8 with its mobile (slow 4G, 4 × CPU) and desktop
presets, one run each.

| Form | Room | Perf | A11y | Best pr. | SEO | LCP | CLS | TBT | Weight |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mobile | Home | 98 | 100 | 100 | 100 | 2.0 s | 0.043 | 100 ms | 176 KB |
| mobile | Projects | 99 | 100 | 100 | 100 | 2.3 s | 0 | 60 ms | 196 KB |
| mobile | Research | 100 | 100 | 100 | 100 | 0.8 s | 0 | 60 ms | 124 KB |
| mobile | Photos | 99 | 100 | 100 | 100 | 2.1 s | 0 | 90 ms | 340 KB |
| mobile | About | 100 | 100 | 100 | 100 | 0.8 s | 0 | 70 ms | 180 KB |
| desktop | all five | 100 | 100¹ | 100 | 100 | 0.2–0.6 s | ≤ 0.007 | 0 ms | 124–681 KB |

¹ After the decode-contrast fix; desktop Projects was then measured three more times at 100.

- **Photos varies from visit to visit**, because the close-up is a different photograph each
  time: mobile runs have scored 96–99 with LCP 2.1–2.7 s. The target is 2.5 s.
- **Home's LCP (2.0 s) is the reveal itself:** the name develops word by word, and the largest
  text is complete only when "Desai" has arrived. Three further mobile runs of Home scored 99,
  99 and 99.
- Weight includes the photographs a room shows on arrival.
- **Fifth round** (the rooms it changed, mobile unless noted): Research 100 and 96 (TBT 50 and
  220 ms); a first run scored 68 because of a single 8.5 s main-thread task that Lighthouse could
  not attribute to any script, style or layout work, and it did not recur in two reruns. Photos
  95 and 95 (TBT 220–230 ms); the fourth round's code, rebuilt and measured alternately the same
  afternoon, scored 95 and 97 (TBT 160–210 ms), so the change is within this machine's noise.
  Desktop: both 100. The longest remaining task on a phone is the island preparing its glass
  (80–220 ms at 4 × CPU), as before.

### Frame pacing and interaction latency

Frame intervals, and Chrome Event Timing entries (the data INP is built from), with real
clicks, keys and wheel input on the production build. They are lab numbers from headless
Chrome, which renders in software; they are not field INP.

**At full speed** (1 × CPU) every motion holds 60 fps (median 16.7 ms, 95th percentile ≤ 16.9 ms,
no frame over 34 ms) and every interaction answers within 64 ms:

| Interaction | Slowest event (1 × CPU) |
| --- | --- |
| Photos: pull back, drift, step, close / open | < 16–40 ms |
| Projects: open or close a sheet, focus or leave an area | 24–64 ms |
| Research: scroll the story, a stage on the bar | < 16–40 ms |
| About: copy the email | 24 ms |
| Island: hover; press and drag the drop across three rooms and back | < 16 ms; 24–32 ms |

**At 4 × CPU slowdown** the figures vary widely from run to run on this machine (for example,
opening a project: 184 ms in round 3, then 568–928 ms in round 4's runs). The heaviest moments are
the large transitions (opening a photograph or a project, focusing an area) and the photo
wall's drift. To check whether the new glass caused the increase, the same build was measured
with Chromium's refraction on and with the frosted fallback, alternating, three times each: the
two were equal within the noise (opening a project: 400 ms with refraction, 744 ms without; the
email copy: 104 vs 72 ms; hovering the island: longest frame 100 vs 167 ms). So the glass is not
the cost; these are lab numbers in software rendering, not field INP.

**The research story, fifth round** (dev server, a steady trackpad-like scroll through three
stages, 60 small wheel steps): at 1 × CPU, median frame 17 ms, 95th percentile 17 ms, longest
33 ms; at 4 × CPU, median 17 ms, 95th percentile 33 ms, longest 50 ms; no long tasks in either.
A wheel turned onto a stop: the bar and the words advance together frame by frame and land
together (the words at 0.99 when the bar is 98 % of the way), with no frame gap over 24 ms.

**Idle.** Once each room has arrived, no room requests animation frames, runs timers or has
running animations. This was measured for all five rooms, for Photos both in its close-up and
on the wall after scrolling (the columns' catch-up loop stops when they settle), and it is
also a test.

## 5. Privacy

`privacy_scan` reads the private details file from outside the repository and searches every
file in `dist/` and every file that could be committed. It prints only verdicts, never the
values. It checked for:

- the phone number (all ten digits, in any formatting);
- the seven non-public links in the file (certificates on OneDrive and similar);
- raw field names (`resume_bullets`, `proof_links`, `job_experiences` and others);
- private-file markers;
- fixture markers;
- the file's email address.

| Scope | Result |
| --- | --- |
| `dist/` | **Clean.** No phone number, private links, raw fields, private email or fixtures. |
| Repository | **Clean** of the phone number, private links and raw data. The only matches are the expected words "development fixtures" and the file's name where the docs explain that it must stay out. `.gitignore` refuses `candidate_details*.json`. |

**Photographs.** All 59 source files in `src/content/photos/images/` carry no EXIF block (no GPS);
`npm run photos` stripped it and verified that none survived, and the build re-encodes every
size. No photograph is in `public/`. Locations are not filled in.

## 6. Data decisions

These are places where the private notes and public sources disagree, or where the owner's
review is needed.

| Item | Notes say | Public source says | Used |
| --- | --- | --- | --- |
| Miscellaneous Guild Bot start | 18 June 2020 | The repository, the author's GitHub account and the first commit are all from 18 June 2021 | 2021 |
| Neural networks from scratch | March–April 2026 | Repository created February 2025 | 2025 |
| Red-Blue Nim | October–November 2026 (after the repository's last push) | Repository created October 2025; last push April 2026 | 2025 |
| Thermal weld classification input size | 128 × 128 | README describes 200 × 201 | 128 × 128 (the notes are newer) |
| UTA research end | Ongoing | None | Ended May 2026, with a paper under review (the owner's correction, 14 Dec 2026). Shown as "Publication under review · Jan 2025 – May 2026". No publication entry is listed until its details are known. |
| Research role title | "Undergraduate Researcher, LLM Systems & NLP" | None | Shown on Research and About as written. The story itself stays at a high level. **Please confirm the title may be public.** |
| Contact email | None | Chosen by the owner | `website@amxgh.com`, on About only |
| Photo descriptions | None | None | The 59 alt texts were drafted from the photographs (landmarks named only where unmistakable or written in the picture). **Please review them** in `src/content/photos/photos.yaml`. |
| UTA degree | "Honors BS Computer Science · BA Physics" | The diploma: "Honors Bachelor of Science in Computer Science and Physics", 6 May 2026; the catalog lists physics as a second major within the BS | An Honors BS in computer science with a second major in physics (not a BA) and a minor in mathematics, and the undergraduate certificate in the fundamentals of artificial intelligence (awarded the same day). Only these are shown, at the owner's request: never a GPA. |
| The mathematics minor | None | The official transcript lists fewer mathematics courses than the minor requires; the unofficial one itemises the transferred courses | The owner's word: Calculus III (transferred in) and Linear Algebra for Computer Science and Engineering counted toward it. Differential Equations, also transferred in, is listed with them: it is the upper-level course the minor otherwise lacks. **Please confirm it counted.** |
| The final semester's grades | None | The transcript predates them | The owner's word: A in every course but Computer System Design Project II (B). Honors Independent Research, a zero-credit course, is left out at the owner's request. |
| Transferred courses | None | The unofficial transcript: Calculus III, United States history since 1865, and Differential Equations | Each is listed under what it counted toward, with "Transfer credit" and its term; the other school's grade is not shown. The university core keeps the history course, folded away with the rest of the core at the owner's request. |
| Courses that count toward no qualification | None | Two first-semester courses | Not listed. |
| Dean's List and Tau Beta Pi | None | None | The owner's word: on the Dean's List every semester from fall 2023 to spring 2026, and a member of Tau Beta Pi. |
| Northeastern coursework | None | Northeastern's catalog, 2026–2027 | The owner's word for the four courses, their terms and that none is graded yet; names, descriptions and groups from the catalog. The catalog calls the first "Programming Design Paradigm" (singular), and that is the name shown. |
| The research paper | "under review" | None | The owner's word: a brief paper submitted to ASME's Manufacturing Science and Engineering Conference (MSEC), under review. No publication entry until its details are known. |
| The chronology | Included a community track (the guild bot) | None | Study, research and work only, at the owner's request; the guild bot stays in Projects and in the About narrative. |

## 7. Requirements (the third round)

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Name appears first name, then each word of the surname | Word-by-word develop, letters staggered within each word | `home.spec.ts`; `final-v3/*-home-reveal` | Verified |
| Links open in a new tab | Every link to another site (`target="_blank"`, `noopener`); rooms stay in the tab | `site.spec.ts` | Verified (interpretation: rooms stay in-tab so Back, swiping and transitions keep working) |
| No Email in the island; email only on About | Removed from the island and Home | `site.spec.ts`, `home.spec.ts` | Verified |
| Accent `#8369ff`; glow, not accent, on the island | Token swapped; the island's dot removed, its glow kept | Screenshots | Implemented |
| Top-left: not the name | A live path: `~/projects/unix-shell` | `site.spec.ts`, `research.spec.ts` | Verified |
| Larger corner text | 13 px readouts (`--text-readout`) | Screenshots | Implemented |
| Island grows under the pointer | Spring scale on hover, press and drag | `iterations/v3/glass-hover.png` | Implemented |
| Swipe between rooms | Touchpad, touch and mouse drag (`scripts/swipe.ts`) | `site.spec.ts` (touchpad, phone touch) | Verified (mouse drag implemented, not automated) |
| Apple-like liquid glass | Refraction through SVG displacement maps; a lens that magnifies the room under it and flows between rooms | `iterations/v3/glass-*`, `final-v3/desktop-island-press` | Implemented in Chromium; other browsers get frosted glass without refraction |
| Island as a path, `/` before the current room | `./Amogh  /Projects …` | `final-v3/` | Implemented |
| Projects: slower decode | Longer stagger and resolve time | Recording | Implemented |
| Projects: richer previews and sheets; cues to click out | Longer summaries, problem, team, highlights, figures; a wider sheet; "Esc or click outside"; zoom-out cursor | `projects.spec.ts`, `iterations/v3/projects-*` | Verified |
| Projects: deeper detail several clicks in | "Look closer" sections; data models whose keys open one click further | `projects.spec.ts` | Verified |
| Projects: no pager | Removed | `projects.spec.ts` | Verified |
| Projects: clickable preview, a cue on rows | Loupe opens its project; rows show an arrow | `projects.spec.ts` | Verified |
| Projects: an area on its own, as a grid | Area view with tiles at `?area=key`, animated from the rows | `projects.spec.ts`, recordings | Verified |
| Projects: a more creative expand | The sheet grows out of where you clicked; the title flies into its heading; the rest rises in | `iterations/v3/sheet-open-*` | Implemented; quality is a judgement |
| Research: room for many threads | Threads index and one chapter per thread; stories composed per thread | `research.spec.ts` | Verified |
| Research: scroll instead of clicks, bar moves to the top | Sticky scroll story; the bar docks at the top and fills | `research.spec.ts`, recordings | Verified |
| Research: problem first, confidential ending with a related project | First and last pages | `research.spec.ts` | Verified |
| Research: no implementation detail | High-level text only | `research.spec.ts` term check | Verified for the story |
| Photos: keep the slide-in; no numbering; shuffled | Close-up and pull-back kept; numbers removed; shuffled per visit | `photos.spec.ts` | Verified |
| Photos: masonry with independently scrolling columns | Columns of different widths, each travelling at its own speed with its own lag | `photos.spec.ts`, recordings | Verified |
| Photos: open by pushing the others away, filling the screen | The wall is pushed outward into the dark as the photograph grows, uncropped | `photos.spec.ts`, `iterations/v3/photos-b/6-open` | Verified |
| About: the address itself, "Copied" on click, jollier | `website@amxgh.com`; letters roll, "Copied" springs in with a burst | `copy.spec.ts`, `iterations/v3/about/` | Verified |
| About: no font credits, no "built with Astro" | Colophon trimmed | `about.spec.ts` | Verified |

### The fourth round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Liquid glass "pretty much an exact copy of Apple", from an online clone, credited | Adapted from liquid-glass (Shu Ding) and liquid-glass-react (Max Rovensky), both MIT, notices kept in `src/scripts/glass.ts`: maps from a signed distance field, refraction through backdrop filters, a colour split on the drop, a pointer-led glint; the drop lifts and magnifies, stretches and thins as it travels, follows a drag | `iterations/v4/`, `final-v4/glass/`, `site.spec.ts` | Implemented in Chromium; frosted elsewhere. Closeness to Apple is a judgement |
| Slower motion | Springs: the leading edge and the trailing edge on separate, well-damped springs (about 0.9 s to cross three rooms), continuing across the page change | `final-v4/glass/8-click-about` | Implemented |
| The glint moves with the cursor | `--gx`/`--gy` set from the pointer's angle to the drop | `site.spec.ts` | Verified |
| No white border, no dark border | Both removed; the edge is the refraction, a faint fill and a soft shadow | `site.spec.ts`, captures | Verified |
| Photos: the images scroll over the text | The title sits behind the wall and drifts up more slowly; no fade | `photos.spec.ts`, `final-v4/photos/5-scrolled.png` | Verified |
| Colophon: my idea, Claude Code, prompts drafted by ChatGPT; concise | One sentence, plus "No cookies, no tracking · source" (the cookies line went in the tenth round) | `about.spec.ts` | Verified |
| No credits on About; credits only in the code | Removed from the page; kept in `glass.ts`, the repository's docs (README, DESIGN, CLAUDE), and `third-party-notices.txt`, which ships with the site (as MIT requires) but is linked from no page | `about.spec.ts`; `dist/third-party-notices.txt` | Verified |

### The fifth round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Research: the bar reaches the next stage as soon as the text is completely legible | Stops and journeys (`scripts/story.ts`): the bar, the drawing and the words are positions of the scroll, smoothed by one spring, so they arrive together; the dots change only on arrival | `research.spec.ts`; frame logs (§4); `final-v5/research-journey-2-to-3.png` | Verified |
| The drawing represents how far you have scrolled; only reaching a dot shows everything | Each drawing draws stroke by stroke with the scroll (`--drawn`, beats `--k`); highlights and labels come in the last stretch; complete only at the stop | `research.spec.ts`; `final-v5/research-journey-2-to-3.png` (x = 2.0–2.9) and `research-stop-3.png` | Verified |
| Reaching a dot shows an animation | A ring closes on the dot as it lights and the dot pops, like a focus point locking on; once per arrival | `research.spec.ts`; `final-v5/research-arrival-ring.png` (sampled at quarter speed) | Verified |
| "Stuck" on a dot for a couple of scrolls; snap on and off | Each stop holds for `--dwell` (34 % of the screen's height: about three wheel notches on a 900 px window); journeys leave and arrive quickly; the spring follows the scroll. The scroll itself is never moved | `research.spec.ts` (held either way at a stop) | Verified; the feel is a judgement |
| Phones | The first page gets the whole screen; the bar waits at the top, hidden, and fades in as the stages begin; the scroll hint is hidden | `final-v5/research-phone-start.png` | Verified by inspection |
| Photos: click out of the close-up, and Escape | A click beside the photograph steps back (on it, it opens); Escape steps back; the hint says "Scroll or Esc to step back". The viewer already closed on both | `photos.spec.ts` | Verified |
| Photos: hovering reveals the title through the dimmed photographs | The dimming is a black veil over each photograph instead of transparency | `photos.spec.ts`; `final-v5/photos-wall-hover.png` | Verified |
| No address shown in the browser's corner on hover, everywhere | `scripts/quiet-links.ts` sets a link's address aside while a mouse is over it, and gives it back for clicks, middle and right clicks, modifiers, the keyboard, touch and leaving | `site.spec.ts` (behaviour) | Mechanism verified; the bubble itself is browser UI that headless tests cannot see (see §8) |
| Dark Reader | `<meta name="darkreader-lock">` on every page, Dark Reader's documented opt-out (no need to ask its maintainers) | `site.spec.ts` | Tag verified; not tried with the extension itself |

### The sixth round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Too much text in the "Look closer" dropdowns; some things are better as flowcharts | Every project's sections are drawn instead of written where the thing has a shape: 15 drawings across 15 projects, step lists gone, rows kept only for reference (the shell's operators, the eight-puzzle's seven rules) and the bot's data model | `projects.spec.ts`; `final-v6/desktop/`, `final-v6/phone/` | Verified |
| The checkpoint's life as a flowchart, the kill signal from a parallel flow | Two lanes: the program, and another shell whose `kill -12 <PID>` crosses into the step it interrupts (the accent); the image as an artifact; "Later, in a new process" for the restarter | `projects.spec.ts`; `final-v6/desktop/linux-checkpoint-restart-0.png` | Verified |
| Each project slightly more visual; minimal; hidden behind dropdowns | One drawing per section, hairlines, a line or two of words per step, at most one accent; nothing added to the sheet itself; drawn in on opening, still afterwards | `projects.spec.ts`; `final-v6/checkpoint-draw-in.png` | Verified; how much is enough is a judgement |

Problems found on the way, now fixed: the flow's spacing variables were named like the island's
glint (`--gx`, `--gy`), which the island registers site-wide as percentages, so the gaps computed
to 50 % and 0 % (renamed); a group of outcomes sized to its content forced the drawing wider than a
phone (it now fits and, at three or more, becomes a framed grid of two); the horizontal flows' joining
bar inherited the arrowheads' rotation and showed as a diagonal; arrowheads in lanes appeared before
their lines (they now arrive last). A phone test of the photo wall tapped while the columns were
still easing after the pull-back and sometimes landed between two photographs (1 run in 6); it now
waits for the columns to rest, and passed 10 times in a row.

### The seventh round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| The island's drop freezes mid-way when changing rooms | Measured first: the drop paused 110–210 ms (0.6–1.3 s at 4 × CPU), mostly waiting for the island's script behind each room's own start. Now the browser carries it: the old page notes where it was and leaves it as plain glass; the new page rests it at its room, and the view transition glides it there by transform and scale alone (`--ease-glide`); the island's script runs first | `site.spec.ts`; Chrome's trace marks the glide as running on the compositor (no compositing failure; the corner path's default transition, by contrast, fails on `width`) | Verified in Chromium; the brief hold between the old page's last frame and the new page's first remains |
| Photos: fast pointer movement makes the screen flash | The dark goes down at once and comes up only after 450 ms, over 700 ms, so passing over gaps and empty space changes nothing | `photos.spec.ts`; a fast sweep held a far photograph at 0.28 throughout | Verified |
| Projects: too many flowcharts; only complicated flows | Drawings kept for the checkpoint (its life in two lanes, and its file), the shell (fork and exec), Collatz (stack frames), Nim (the tree) and the image transformations (pictograms). The rest are back to a few words, and two sections that only repeated the highlights are gone | `projects.spec.ts`; `final-v7/` | Verified; how much is right is a judgement |
| "How it is built" as a list of technologies, in the site's language | A framed sheet: each name in the display face over its role in mono, crop marks at the corners; the corners close in and the rows develop on opening | `projects.spec.ts`; `final-v7/tools-*.png` | Verified |
| Research: the bar moving up overlaps the camera drawing | The bar fades where it waits under the first page and reappears docked at the top | `research.spec.ts`; `final-v7/research-first-journey.png` | Verified |
| Research: a clearer cue on reaching a stop | The viewfinder locks onto the page: corners close in around it, lit in the accent, and stay while held; a bolder ring on the dot | `research.spec.ts`; `final-v7/research-lock.png` | Verified |
| Research, Recommend: [1] [2] [3] outside the box | Inside it now; the lines shortened to make room | `final-v7/research-recommend.png` | Verified |

Problems found on the way, now fixed: the browser's own glide for the drop also animated its width,
which cannot run off the main thread, so it stalled behind the arriving room (a transform-only glide
replaced it); the island's script, now first, cut the labels away under the drop's resting place
before the page's first-paint hook ran, so the destination's label vanished while the drop was carried
(the handoff now restores them); the drop's fade-in replayed on arrival; the tools sheet's `tl`
corner class collided with the corner path's. A wall test that swept the pointer depended on how fast
the test machine moved it, and failed under load; it now checks the same behaviour step by step.

### The eighth round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Coursework for each UTA qualification, segregated by qualification, with courses shared between them | `src/content/coursework/uta.yaml`: 53 courses, four qualifications (computer science 31, plus the university core's 10 folded away; physics 12; mathematics 6; the certificate 4), grouped as the catalog groups the requirements. A course counted twice is defined once, listed in each, and says "Also · …" | `about.spec.ts`; `design-review/final-v8/` | Verified |
| Follow-up: the summary trimmed, no honors research, no GPA; the transferred history course; the core hidden away | The summary names only the degree, majors, minor and certificate; Honors Independent Research is gone; the transferred courses come from the unofficial transcript; the university core is a closed fold at the end of its sheet, outside the counts | `about.spec.ts` (the fold, the transfer terms, and a scan of the page for honours, honors research and GPA) | Verified |
| Click a qualification to see the courses | Its row in the UTA entry opens a sheet, grown out of the row like a project's | `about.spec.ts`; `final-v8/open-*.png` | Verified |
| Then the course description, from the university's website | The catalog's own text (2026–2027). Every sentence of all 52 was checked against the downloaded catalog: only eligibility sentences are cut, codes inside the text became course names, and one typo was mended | A script compared each sentence with the catalog (0 mismatches); the build rejects course codes | Verified |
| A further interaction for the grade | **Grade** inside an opened course develops the grade and its term; a transferred course says "Transfer credit"; Honors credit is noted | `about.spec.ts`; `final-v8/grade-*.png` | Verified |
| No course codes; names written out in full | The schema rejects a code in any name or description; ids and addresses are names; a test scans the page's HTML | `about.spec.ts` | Verified |
| The certificate's requirements | The catalog's certificate is four courses, 12 hours: Artificial Intelligence, Fundamentals of Machine Learning, Fundamentals of Computer Vision, and Neural Networks and Deep Learning, all taken | The catalog page, linked from the sheet | Verified |
| The site's design language | The sheet is the Projects sheet's cousin (surface, scrim, "Esc or click outside", growth from the row, the name flying into the title); descriptions and grades develop like prints; the course being read is lit in the accent; the corner path follows | `final-v8/` | Implemented; approval is yours |

Problems found on the way, now fixed: the "Also" line beside long course names squeezed them onto
two lines (it now sits under the name); axe flagged the group counts, set in the decoration grey,
for contrast (they now use the label grey); on phones, where the entry's own heading gives way to
its summary line, a "Coursework" heading skipped a level (it is now a label naming its section);
short lists sat in one column beside empty space, under a doubled rule (they get a narrower sheet
and one rule); and the external-links test did not yet know the university's catalog.

Privacy: the transcript stays outside the repository, and `.gitignore` refuses `*transcript*.pdf`.
A scan read the transcript's student number, date of birth, Social Security number and university
email from the PDF in memory and searched every file that could be committed and every text file
in `dist/`. It printed only verdicts: clean.

### The ninth round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Visual cues, never instructional text | Gone: "Also · …" under shared courses; the coursework sheet's sentence; "Esc or click outside" on project and coursework sheets; "Scroll or Esc to step back" and "Select a photograph to open it" on Photos; "Scroll, drag or Esc to return" in the viewer; "Select a project to open it" on Projects and "Select a table to see what it keys on" in the guild bot; "Every room is in the island below" on the not-found page. Replaced where something needed a cue: the preview's "Open project →" is an arrow in a ring, "Focus →" beside an area is a small grid, the research story's "Scroll" is a chevron in a ring, its "Read →" is an arrow, and "copy" beside the email is a copy mark. The pointers (zoom-in, zoom-out, grab) were already there | `site.spec.ts` loads every room and open state and fails on an instruction phrase; `projects.spec.ts`, `copy.spec.ts`, `about.spec.ts`; `design-review/final-v9/` | Verified; whether each cue reads is a judgement |
| The chronology professional and educational | The community track is gone (the schema now allows study, research and work only); the guild bot stays in Projects | `about.spec.ts` | Verified |
| Dean's List and Tau Beta Pi | Two lines in the UTA entry's details: "On the Dean's List for six semesters in a row, from fall 2023 to spring 2026." and "A member of Tau Beta Pi, the engineering honor society." | `about.spec.ts`; `final-v9/about-uta-entry.png` | Verified |
| Northeastern coursework | Four courses from Northeastern's catalog (2026–2027), grouped as its requirements are: core (Programming Design Paradigm, Algorithms) and breadth (Computer Systems, Machine Learning). Every description sentence matched the catalog (one sentence on admission cut). None has a grade: a course under way has a half-drawn point and reads "In progress · Fall 2026"; one not begun has an empty ring and reads "Enrolled · Spring 2027" | `about.spec.ts`; `final-v9/northeastern-*.png` | Verified |
| The paper: a brief paper submitted to ASME MSEC | A `paper` field: the thread reads "Brief paper under review · ASME MSEC", its chapter names the conference in full, and the About entry says so | `research.spec.ts` | Verified |
| Photos: the hover zoom is too basic | The photograph no longer zooms inside its frame. The whole print grows into its own gutter: by four tenths of the gap on its longer side, measured per photograph, so it never reaches a neighbour, and only a transform changes (the drifting columns are not laid out again) | `photos.spec.ts` (growth between 0.3 and 0.5 of the gap, nothing touched, the image itself unscaled); `final-v9/photos-hover-lift.png` | Verified |
| Moving between rooms: a 0.1–0.2 s stop | Rooms are prerendered before they are entered (speculation rules through `astro:prefetch`): the rooms a swipe away once the page is quiet, any room pointed at, focused or pressed at once; arrivals are held until the room is shown | See "Moving between rooms" below; `site.spec.ts` (the requests, and a simulated prerender: arrivals paused, then playing, titles decoding) | Verified in Chromium; elsewhere the next room's HTML is fetched instead (not measured) |

**Lighthouse this round** (one cold and one warm run each, mobile preset): About 68 then 100,
Photos 92 then 99, Projects 96; desktop 100 for all three. The cold runs lose their points to one
long task: the island's glass maps, drawn once per visit, plus the page's first layout. The maps
now wait longer for an idle moment and are remembered for the tab (`glass.ts`), so every room
after the first applies them at once: a profile of About entered after Home shows none of that
work, and the island has its glass 21 ms after the room appears. A room prepared in the
background does all of it out of sight.

**Moving between rooms.** Chrome turns prerendering off while automation or DevTools is attached,
so this was measured with Chrome launched directly (headless, nothing attached) on a copy of the
build carrying timing probes; the probes recorded the click and the new room's first drawn
frame on one clock, and were read afterwards. Frozen time, local server, desktop speed:

| Room change | Before | Pointed at for 0.6 s, then clicked | A swipe to a neighbour, once prepared |
| --- | --- | --- | --- |
| About → Photos | 55, 66 ms | 64, 68 ms | 37, 42 ms |
| Home → Projects | 82, 138 ms | 71, 73 ms | 46, 60 ms |
| Projects → Research | 75, 82 ms | 56, 62 ms | 52, 72 ms |
| Research → Photos | 121, 128 ms | 47, 59 ms | 54, 61 ms |
| Photos → About | 119, 121 ms | 64, 72 ms | 54, 70 ms |

Every prepared switch was activated from its prerender and still ran its page transition, with
its arrival animations playing on the first frame shown (and, on Projects, the titles decoding).
On the real site the "before" column also waits for the network. Through Playwright (prerendering
off) the same changes took 210–350 ms with 60 ms of added network latency, and 0.6–3.6 s with the
processor slowed four times: that is the cost a prepared room no longer pays.

### The tenth round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Projects: say this site and the résumé engine were built with Claude and ChatGPT, under the owner's direction, from the owner's idea | Both sheets' role line: "My idea and my design, built by directing Claude Code, with some of the prompts drafted in ChatGPT." The résumé engine's team line is now "Individual project." | The built Projects page (both sheets) | Verified |
| Photos: no darkening in the arrival close-up; then no darkening at all, and a more apparent expansion | The veil and its timing are gone, so nothing on the wall dims under the pointer, in the close-up or on the wall (the close-up still dims the neighbours it pushes aside, as part of the arrival). The lift grows from 0.4 to 1.1 of the gap on each side, springing forward | `photos.spec.ts`; `final-v10/photos-hover-lift.png` | Verified |
| About: remove Northeastern's "First-semester systems work…" line | Removed; Northeastern now reads like UT Arlington: the degree, then its coursework | The built About page | Verified |
| Remove "No cookies, no tracking" | The colophon is the credit sentence and the source link | `about.spec.ts`; `final-v10/about-colophon.png` | Verified |
| Research on a phone: the related project half cut off and out of reach | On narrow screens the card leaves the story's last page and follows the story. The story holds its last page a little longer (by the empty space under its words, measured: 200 px on a Pixel 7, 19 px on a 658 px-tall phone) while the card rises into that space and comes to rest 31–32 px under the words; then both scroll on, and the card is reached in full above the island | `research.spec.ts` (phone); `final-v10/phone-research-coda-*.png` | Verified |
| Photos on a phone: no wow factor | Two columns of clearly different widths (1.3 : 0.8), the narrow one starting lower and travelling 0.73 of the scroll (was 0.82), so the parallax reads; and a **loupe**: the scroll stands in for the pointer, lifting the photograph passing the middle of the screen across its gutters and setting it down as it moves on, one to a column at a time. Transform only, computed only while the wall moves, off with reduced motion | `photos.spec.ts` (phone); `final-v10/phone-photos-*.png`, including a frame sequence through a scroll | Verified in Pixel 7 emulation; not on a physical phone |
| No ring on a photograph after closing it | Focus handed back after a close made with the pointer is marked quiet (`scripts/focus.ts`) and shows nothing until the keyboard is used; the same for project and coursework sheets | `photos.spec.ts` | Verified |
| No focus rings anywhere; cues in the design language | Outlines are gone site-wide. Each focusable thing shows focus with its own cue, mostly its hover cue: rows shift and light, a photograph lifts, the island grows (its lens swells on the current room), links brighten over an accent underline, a chronology span's bar thickens | `a11y.spec.ts` (every tab stop on every room and two open sheets); `final-v10/projects-row-focus.png`, `about-span-focus.png` | Verified |
| More cues where they were weak, such as the project areas | An area heading, pointed at or focused, steps forward, draws its grid, and lights its rows' numbers one after another, down the list | `final-v10/projects-area-hover.png` | Verified by inspection |

**Problems found in this round, now fixed.**

- The phone loupe left a trace of lift on photographs it had passed, because a value close to
  zero was below the change threshold and never cleared. Below the threshold it now clears.
- The wall's resize handler cleared the measured lifts right after measuring them, which would
  have switched the loupe off after the first resize. It now clears them first.
- The focus test found three stops without a visible change: About's selected chronology span,
  the island's current room and the photographs in the arrival close-up. Each now has a cue.
- The related project's list could not be built inside the story's front matter (a parse
  error), so it became its own component, `Related.astro`, used in both places.
- Moved after the story, the related card first sat below a band of empty frame about 290 px
  tall on a Pixel 7. The story now holds its last page while the card rises into that space.
- The dev server kept serving the old closing paragraph after the content changed; the build
  had the new text. Restarting the dev server fixed it (no code change).

**Test runs.** Two full runs of the suite on this round's code: the first passed 151 of 151; the
second (after the related card's rise) passed 150, with one failure in "arrows step through the
photographs": a click on a photograph did not open the viewer, with no page error in the trace.
It did not recur in 44 targeted repeats (12 alone, 32 under eight parallel workers) or in the
final full run, and nothing in this round touches that path, so it is recorded as an
unexplained, rare flake. It had not failed in the 24 earlier recorded runs.

### The eleventh round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Phone Photos: the springing lift "looks like a bug"; change the layout if needed, keep the random close-up | The loupe is gone. On phones the wall is a **contact sheet**: three 9:16 frames to a row, every sixth frame twice the size on alternate sides, each photograph whole in its frame (top-aligned when shorter), the page scrolling by itself with no script moving it. The arrival close-up is unchanged and pulling back lands the photograph in its frame. Wider screens keep the drifting columns | `photos.spec.ts` (phone); `final-v11/after/phone-photos-*.png`; `final-v11/before/` for the old wall | Verified in Pixel 7 emulation |
| Phone: the stage bar is not centred | Each stage fills its fifth of the bar and sits in the middle of it; the line runs first to last. Measured: stages at 57, 132, 206, 280, 355 px on a 412 px screen | `research.spec.ts` (phone); `final-v11/wip/phone-research-rail.png` | Verified |
| Phone About: cluttered; only tell what is asked for | The statement, then "Background" and "Drawn to" as folded rows that open smoothly, the contact rows, and the chronology as three rows (Study, Work, Research) that open their tracks. The page went from 7,093 px tall to 1,190 px | `about.spec.ts` (phone); `final-v11/after/phone-about*.png` | Verified |
| Phone: text too big; a phone design, not a shrunk desktop | A phone type scale in `tokens.css` (body 15 px, lead 16 px, titles 38 px, statements 24 px, labels and readouts 11 px, tighter section spacing); Projects rows put the years under the title; the research index keeps to status and years | `final-v11/before/` against `final-v11/after/` | Verified by inspection |
| Projects: the last hovered or keyboard-selected heading stays lit | **One cue at a time** (`scripts/focus.ts`): `data-keys` or `data-pointer` on `<html>` records the hand used last, and every hover cue and focus cue in the site's CSS is guarded by it (74 focus cues and 71 hover cues), with `:where()` so no rule's precedence changed. Reproduced before the fix (keys on one heading and the mouse on another lit both) | `projects.spec.ts` | Verified |
| About: the calendar has no cue that it can be clicked; rows that open like a dropdown with a summary of each span and a cue; STUDY, WORK and RESEARCH opening a page of their own, creative, smooth | Spans show a pointer. A row opens like a drawer under the pointer or the keys: it grows, each span's role develops beneath its bar in italic, and its name shows an arrow. The name opens the track's view in place, at `/about/?track=study`: the name flies into its title, the track's entries sit oldest first down a vertical thread (the spans turned upright, solid for what has happened, fainter for what is planned), and the line draws itself down through time with each entry developing as the line reaches it. The back control, Escape and Back close it; the chronology comes back into focus and focus returns to the name. On phones the three track rows open the same views | `about.spec.ts`; `final-v11/wip/about-track-*.png` (frames at 120, 420, 800 and 1,300 ms), `about-row-open.png`, `about-row-work.png` | Verified; whether it is creative enough is the owner's call |

**Problems found in this round, now fixed.**

- The coursework sheet's folded university core carries `data-fold`, so the first version of the
  About folds also opened it on desktop. The About folds have their own attribute now
  (`data-intro-fold`).
- With the coursework rows now also inside the Study track's view, closing a sheet could return
  focus to the hidden copy. `coursework.ts` returns it to the copy on the page.
- On the phone sheet, photographs pushed aside by the close-up or the viewer widened the page
  (90 px at 320 px wide, 789 px with the viewer open). The sheet's frame clips sideways.
- axe (target size): during the close-up, enlarged photographs pushed into the dark overlapped
  one another. They are not pointer targets until the camera pulls back (a tap there steps
  back anyway); the keys still reach them.
- The stage bar's first fix did nothing: a button sizes itself to its content, so centring
  inside it moved nothing. It now fills its fifth.
- The "now" line struck through a role written beneath a span. Roles have the names' halo.
- Arriving at `/about/?track=…` on a desktop left the view below the screen. It is brought into
  view.
- Lighthouse caught a layout shift on About on phones (CLS 0.121): the folds were open for the
  first frame and closed when the script ran. They now show closed from the first frame (open
  in the markup only for wide screens and browsers without JavaScript). CLS 0.
- Lighthouse caught the phone sheet loading about three screens of photographs during the
  arrival (1.6 to 1.8 MB), competing with the close-up: LCP 2.7 to 6.3 s, scores 52 to 97. The
  sheet is one screen tall until the camera pulls back (the page cannot scroll before then
  anyway), so only what is on screen loads.

- A Photos test helper stepped back from the close-up by pointing the mouse at x = 700, off the
  screen on a phone, so on a phone the step back sometimes never happened. It points at the
  middle of whichever screen the test runs on.

- The clipboard test noted the time before its last click, so under full load a late click
  made the earlier timer's ordinary expiry look like a second reset. It reads when each click
  actually lands, in the page (10 of 10 under six parallel workers).

**Lighthouse this round** (mobile preset, after the fixes): Photos 95, 98, 99, 95 (LCP 2.2 to
2.9 s, 480 to 770 KB, CLS 0); About 98, 99, 100 (LCP 0.9 to 1.0 s, CLS 0).

### The twelfth round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| Projects: a project hovered and then a heading: both stay lit | The row the loupe mirrors carried `data-active`, styled exactly like a hovered row, so it stayed lit after the pointer left. A row now lights only under the pointer or the keys; the loupe still shows the last project | `projects.spec.ts` (the exact sequence) | Verified |
| About: no real cue back from a track; a pop-out of its own, unlike Projects' | The **lens**: a viewfinder over the page. The page recedes behind a scrim, four corner marks open out from the row that was pressed, a close ring sits at the top right, the dark around the frame closes it (zoom-out pointer), and so do Escape and Back. No panel, so it is not the Projects sheet | `about.spec.ts`; `final-v12/wip/lens-open-*.png`, `lens-study.png` | Verified |
| Scroll from one track to the others, in any order; after the last, close smoothly back to About; fluid, creative | Each track is its own page of the lens's scroll: read down it, hold, then turn. On a turn the drum of names turns a notch like a focus ring, the page racks out of focus as the next focuses in and draws its thread, the ruler's bracket glides to the new years and the corners breathe in, all following the scroll both ways. The track pressed first comes first (Research → Study → Work). Past the last, the lens lets go with the scroll (the drum turns to "← About", the corners open outward, the scrim lifts and the page refocuses) and closes at the end. The scroll never rests between two tracks: past a nudge it carries on the way it was going | `about.spec.ts` (wheel and phone swipes through all three, then closed); `final-v12/wip/mid-journey-*.png`, `letting-go-*.png`, `lens-scroll-*.png`, `phone-lens-*.png` | Verified; how creative it feels is the owner's call |
| An obvious end for each entry: the bar as a progress bar, an end mark and the end date | Each entry's bar fills for what has happened: a node with the start date at the top, an end mark (a bar across the rail) with the end date beside it once ended. An entry under way fills to a violet "now", runs dashed and ends in an open ring with its expected end, faint | `about.spec.ts`; `final-v12/wip/lens-scroll-02.png` (both kinds) | Verified |
| A centrepiece for About | The lens is it, documented with the other rooms' centrepieces in `DESIGN.md` §5 and as a rule in `CLAUDE.md` | Docs | Done |

**Problems found in this round, now fixed.**

- The lens's first settling logic snapped back to the nearer page whenever the scroll paused, so
  scrolling a notch at a time could never get past the middle of a turn. It now carries on the
  way the scroll was going once past a nudge (12 % of the turn).
- axe (target size): a name two notches round the drum was squashed under 24 px but still a
  target, and on phones the next name was too. Names fade out entirely a notch and a half away,
  and each name's box is 1.3 em tall: at least 24 px turned, and clear of the name in front.
- The names behind the front one faded in at full strength as the lens opened (a sliver of the
  third name). Only their blur moves now; their dimming is the drum's own.
- The way on overlapped the last lines of a page on phones. It is one row (name and chevron),
  with room kept above it.
- Clashes of names: the corner marks' `tl` class matched the corner path in a site test, and the
  overlay's root shared `data-lens` with the island's drop. Both renamed (`lc-tl`,
  `data-chrono-lens`).
- The page behind showed through the scrim during turns; the scrim is darker (93 %).
- A fast flick could carry past a track, and a hard one through every track and out of the lens
  in one gesture. Native scroll snapping was tried and dropped: Chrome snaps a wheel only to the
  nearest resting place, and the next track is a whole turn away, so the wheel could never leave
  a track. Instead one gesture turns one page at most: it may carry the scroll to the top of the
  next track (or back to the end of the one before), no further. Jumps from the drum or the way
  on are not limited.
- Under heavy load a scroll-end event can go missing, which left a turn hanging halfway in one
  test run. A pause in the scroll now settles it as well (a safety net beside scrollend).
- A Projects drawing test measured the signal's arrow while the drawing was still drawing itself
  in (6 px off, three runs in five). It waits for the drawing to settle; the drawing itself was
  unchanged.

### The thirteenth round

| Request | Implementation | Evidence | Status |
| --- | --- | --- | --- |
| The lens's viewfinder: a little crammed, not using the page | The frame reaches nearly to the screen's edges and down to the island (corner marks a little larger), and each entry is two columns on a wide screen: its **story** (where, the role, the organisation, a sentence) beside its **particulars** (figures, notes, links, coursework). While particulars run on beside it (a list of courses laid out), the story is kept in view; on a phone they stack and the story scrolls on | `about.spec.ts`; `final-v13/wip/lens-research-*.png`, `lens-study-*.png`, `phone-lens-*.png` | Verified |
| A "Chronology" heading on About that opens the lens | The heading is the word "Chronology" in the drum's italic, with its years; pointed at, it steps forward and an arrow slides in. It opens the lens at its first track (Study), the corners opening out from it; closing hands focus back to it. Without JavaScript it is only a heading | `about.spec.ts`; `final-v13/wip/about-heading.png`, `heading-hover.png`, `phone-heading.png` | Verified |
| Courses on the unused right, clean and organised, instead of a pop-out | The pop-out sheet is gone. An entry's qualifications sit among its particulars; choosing one **lays its courses out beneath the rows**, in place: the space opens to fit, the name flies from the row into the list's caption, the groups develop in, and the row is lit (an accent line, its chevron turned) while the others step back. The rows never move, so another swaps the list and the open one puts it away. The same in the lens. Courses, descriptions, grades, the folded university core and transfer credit are as before. Addresses: `/about/#uta-physics`, and `/about/?track=study#uta-physics` in the lens | `about.spec.ts` (page, lens and phone), `a11y.spec.ts`; `final-v13/wip/about-details-uta-cs.png`, `lens-study-cs-read.png`, `phone-lens-cs.png` | Verified |
| Research (one entry) and the end of Study feel abrupt: more give, and a cue that a turn is coming | Every track takes at least half a screen of scrolling to read, however short (its **give**). The dot runs the bracket's length meanwhile and the ring of the way on fills; at the end the dot **docks** on the bracket's cap with a pulse, and the ring is complete and lit: that is the cue. Scrolling on **leans** into the turn (the page lifts a little, the corners draw in, the next name on the drum leans forward, the way on brightens and its chevron sinks) before the turn itself. Backing out of a lean settles back onto the dot; a pause while leaning on stays | `about.spec.ts` (Research takes at least four notches; the dot only moves on down; docked before it turns; settling out of a lean); `final-v13/wip/lens-research-6.png`, `lens-lean.png` | Verified; how much give feels right is the owner's call |
| The violet dot should run the whole highlighted line | The dot is now the reading's progress through the track, from the bracket's first year to its last, rather than the time of the line being read (which stopped short whenever a page was shorter than its years) | `about.spec.ts` (from `--b0` to `--b1`) | Verified |

**Problems found in this round, now fixed.**

- After a nudge into a turn, the lens glided back to the lean; that glide moved backwards, was
  read as the visitor backing out, and the reading was pulled all the way back to the dot. A
  glide's own movement no longer counts as the visitor's direction.
- On a phone the story was kept in view over the coursework rows (its particulars stack below
  it there). A story is only kept in view where its particulars sit beside it.
- Focusing a qualification's row slid the whole lens page 12 px sideways: the rows' wash bleeds
  past their column, the column now ends at the lens's edge, and the clipped view could still be
  scrolled. The view clips without being scrollable, and the page keeps room on its right.
- axe (`aria-allowed-attr`): a list carried `data-entry`, which the chronology's script took for
  a span; it set `aria-pressed` on the list and would have answered its clicks and arrow keys.
  Renamed (`data-q-entry`), and the chronology now looks only at its spans (`.span[data-entry]`).
- Without JavaScript, an address naming a list inside a closed entry showed nothing; the entry
  now opens for it.
- Tests: the no-JavaScript list check now looks only at entries' own summaries, and the "no
  community track" check at the tracks (a course description mentions community engagement).
  "The rows stay where they are" is measured within the entry's particulars: the chronology's
  row drawers above it open and close under the pointer.
- The focus walks (twelve stops, each compared focused and at rest after letting it settle, so
  about 15 s alone) ran past the 30 s limit on About under the full suite's load. They are
  marked slow (three times the limit); each passes alone.
- With reduced motion the page behind the lens still stepped back a little (a scale), and the
  new rows' accent line and chevrons still moved. The page now only dims and softens, and the
  rows change state at once.

**Checked by hand.** With reduced motion the lens opens at once, no page is ever blurred, and
the dot still runs its bracket in steps, docks, and the track turns. By keyboard, from the
heading: Enter opens the lens with focus in it; Tab goes through the drum, the close ring, the
five coursework rows of the page in view and the way on, then on to the island; Enter on a row
lays its list out (and the address names it); Escape closes the lens and focus returns to the
heading, with no ring. The privacy scan read the three identifiers from the transcripts in
memory and found none of them, and no GPA or Latin honours, in the 36 changed and built files.

**Found, not fixed (it predates this round).** On the first page of a visit in a cold browser,
the island's glass spends **1.27 s** of main thread drawing its refraction maps (`glass.ts`,
measured with Chrome's profiler on a Pixel 7 emulation; a few milliseconds once warm, and
cached for the rest of the visit). A phone flick made during it is held up and arrives too slow
to count as a swipe: that is why the swipe test failed whenever it ran in a fresh browser (after
another test's failure restarted its worker). The test now waits for the page to be idle before
flicking; the cost itself is left for its own change.

## 8. Not verified

- **Browsers:** Firefox and Safari were not tested. View transitions are feature-detected:
  where unsupported, changes are instant. The island's refraction is Chromium-only; elsewhere
  it is frosted glass. No physical phones; the phone results come from Chrome's Pixel 7
  emulation.
- **Screen readers:** not tested (axe and keyboard only).
- **Off-main-thread motion in a recording:** Chrome's screencast (headless or not) delivers no
  frames while the main thread is busy, even for animations the compositor runs, so recordings
  cannot show that the drop's glide stays smooth on a busy page. That claim rests on Chrome's own
  performance trace (the glide records no compositing failure).
- **The address bubble:** it is drawn by the browser, outside the page, so headless tests cannot
  see it. The tests prove the link has no address while the mouse is over it, which is what
  Chromium and Firefox check, after the pointer events, before they show the bubble. Check it
  in your own browser.
- **Dark Reader:** the lock tag is in every page, as Dark Reader's contributing guide documents;
  the extension itself was not run here.
- **Performance:** field INP needs real users. Photos' mobile LCP can exceed 2.5 s on some visits
  (2.1–2.7 s across runs). The 4 × CPU figures are noisy on this machine (§4).
- **The glass:** the refraction relies on SVG filters in `backdrop-filter`, which only Chromium
  supports; Safari and Firefox show frosted glass. It was not compared side by side with a real
  Apple device.
- **Prerendering outside Chromium:** Safari and Firefox do not support speculation rules; they
  fetch the next room's HTML instead, which was not measured. In Chrome, prerendering is off
  while DevTools is open, so a room change looks slower with DevTools open than it is.
- **Deployment:** the GitHub Actions workflows were not run here.
