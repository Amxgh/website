# Content

Everything the site says lives in plain files. You never need to touch components to change
the words, add a project or publish photographs.

| What | Where | Shown in |
| --- | --- | --- |
| Name, location, email, profiles | `src/site.config.ts` | Corners, island, Home, About, metadata |
| The greeting and the room hints | `src/content/pages/home.md` | Home |
| Statement, narrative, "Drawn to" | `src/content/pages/about.md` | About |
| Study, research and work | `src/content/timeline.yaml` | About → chronology |
| Coursework (courses, descriptions, grades) | `src/content/coursework/<entry>.yaml` | About → an entry's qualifications → their lists (on the page and in the lens) |
| Projects | `src/content/projects/<id>.md` | Projects (index, loupe, sheet) |
| Project areas | `src/lib/taxonomy.ts` | Projects → headings |
| Research | `src/content/research/<id>.md` | Research |
| Publications | `src/content/publications.yaml` | Research (only when there are entries) |
| Photographs | `src/content/photos/photos.yaml` + `src/content/photos/images/` | Photos |
| Favicon, touch icon, CNAME | `public/` | Not shown in a room |

Every collection is validated when the site builds (`src/content.config.ts`). A missing or
misspelled field fails the build, naming the file and the field.

**Only publish what is true and public.** If you are unsure about a fact, leave the field out;
optional fields disappear when empty. There are exactly five rooms. New kinds of content
become states or sections of a room, never a new page (see `docs/DESIGN.md` §13).

---

## Private source material

The facts on this site were curated from the owner's private details file. It is a
résumé-style JSON kept **outside this repository**, in the Job Application Agent project. It
was used as a source of facts, never as a source of layout:

- **Used:** name, public profiles, education, the three experiences, the projects worth
  showing, research at the level of design, and verified figures.
- **Omitted on purpose:**
  - the phone number;
  - certificate and "proof" links (OneDrive);
  - internal IDs, notes and keyword lists;
  - résumé bullets copied verbatim;
  - model and endpoint names, prompt rules and material rules from the research;
  - projects that did not earn a place: small exercises, configuration repositories.

Rules for future edits:

1. **Never copy the file, or any part of it, into this repository.** `.gitignore` refuses
   `candidate_details*.json` as a guard, and transcripts (`*transcript*.pdf`) too: the
   coursework on About was taken from the official transcript, which carries a student
   number, a date of birth and a Social Security number.
2. Rewrite facts for the web in plain sentences. Never paste bullets or internal notes.
3. Where the notes and a public repository disagree, check, choose and record the decision.
   The current decisions are listed in `docs/VERIFICATION.md` → "Data decisions".
4. Each content file starts with a comment naming its sources in neutral terms, for example
   "the owner's private notes; github.com/…".

## Drafts

Add `draft: true` to a project, research entry, publication or photograph to keep it out of
the site.

## Identity and contact (`src/site.config.ts`)

```ts
name: 'Amogh Modgekar Desai',
shortName: 'Amogh',             // the island's home item: "./Amogh"
location: 'Boston, MA',         // About's corner, and the city for Home's clock
timeZone: 'America/New_York',   // the clock in Home's corner
email: 'website@amxgh.com',     // or null: removes the email from About
profiles: [
  { label: 'GitHub', handle: 'amxgh', href: 'https://github.com/amxgh' },
  { label: 'LinkedIn', handle: 'amxgh', href: 'https://www.linkedin.com/in/amxgh/' },
],
```

The email address appears only on About, where the address itself is a copy control: a click
copies it and "Copied" rolls in for a moment. Without JavaScript, About shows the address as
text. Profiles always open the profile, in a new tab.

## Home (`src/content/pages/home.md`)

```yaml
lead: One or two lines under the name. Who you are and what you do, plainly.
rooms:              # what each room holds, shown when its island link is pointed at
  projects: …
  research: …
  photos: …
  about: …
```

Keep Home short. It is a greeting; everything else has a room.

## About (`src/content/pages/about.md` and `src/content/timeline.yaml`)

`about.md`:

- **`lead`** is the opening statement, set in display type. Keep it to two or three lines.
- **The Markdown body** is the narrative. Two short paragraphs is the intended length.
- **`interests`** is the "Drawn to" list.

`timeline.yaml` draws the chronology. Each entry is one span:

```yaml
- id: northeastern               # unique
  track: study                   # study | work | research (professional and educational only)
  title: MS Computer Science
  org: Northeastern University   # shown on the span
  place: Boston, MA              # optional
  start: 2026-09                 # YYYY-MM
  end: 2028-05                   # YYYY-MM, or present
  summary: One sentence.
  details:                       # optional: the expanded story
    - …
  metrics:                       # optional, verified numbers only
    - { value: '2,200', label: repositories tracked }
  project: miscellaneous-guild-bot   # optional link into Projects
```

The axis spans whole years around the entries. "now" follows the visitor's clock. The part of
a span after today (a degree that ends in the future) is drawn fainter, and an ongoing span
fades towards "now". The entry selected first is an ongoing research entry if there is one,
otherwise the most recent.

Each entry also appears in the chronology's lens (`/about/?track=study`), oldest first in its
track, beside its progress bar: its start date at the top, and its end date by an end mark once
it has ended (an entry whose `end` is still to come shows "now" on the bar and its expected
end, faint). On the page and in the lens an entry is two columns on a wide screen: its **story**
(`place`, `title`, `org`, `summary`) on the left, and its **particulars** (`metrics`, `details`,
its links and its coursework) on the right. Keep the summary to a sentence or two so the story
stays short beside them. There is nothing to add for the lens.
An entry's `title` is the role shown beneath its span when its row opens, so keep it short
(a degree or a role, not a sentence).

The chronology stays professional and educational: study, research and work, nothing else.
Honours belong in their degree's `details` (the Dean's List, an honor society), each in one
plain sentence; never a GPA or Latin honours.

### Coursework (`src/content/coursework/<entry>.yaml`)

A chronology entry with a coursework file lists its qualifications (a degree, a second
major, a minor, a certificate) among its particulars; choosing one lays its courses out beneath
the rows, in place (on the page and in the lens alike). The file is named after the entry's
`id`: `coursework/uta.yaml` belongs to `uta`, `coursework/northeastern.yaml` to `northeastern`.
A new one needs nothing else.

```yaml
school: The University of Texas at Arlington
catalog: { name: The University of Texas at Arlington catalog, 2026–2027, url: https://catalog.uta.edu/ }
qualifications:
  - id: computer-science              # the list's address: /about/#uta-computer-science
    kind: Honors Bachelor of Science  # "Second major", "Minor", "Undergraduate certificate"
    name: Computer Science
    requirements: https://catalog.uta.edu/…   # the catalog's requirements page
    groups:                           # as the catalog arranges the requirements
      - name: Foundations             # optional: a short list needs no group name
        courses: [algorithms-and-data-structures, …]
      - name: University core
        folded: true                  # optional: kept, but closed at the end of the list
        courses: [music-appreciation, …]
courses:
  - id: algorithms-and-data-structures
    name: Algorithms and Data Structures      # the catalog title, written out in full
    term: Fall 2023
    grade: A                          # A | B | C | D | P
    honors: true                      # optional: taken for Honors credit
    transfer: true                    # optional: transferred in (no grade; the term it came in)
    status: in-progress               # optional: completed (default) | in-progress | enrolled
                                      #   (no grade until finished; its point is half drawn
                                      #   or an empty ring, and it reads "In progress · Fall 2026")
    description: >-
      Design and analysis of algorithms with an emphasis on data structures. …
```

Rules (the build enforces the first and the last):

- **No course codes**, anywhere: not in names, descriptions, ids or addresses. A name or
  description containing one ("CSE 3318") fails the build.
- **Names are the catalog's titles in full**: "&" becomes "and", and abbreviations are spelled
  out ("Linear Algebra for CSE" becomes "Linear Algebra for Computer Science and
  Engineering"). A topics course carries its topic: "Special Topics: Gravitation and Geometry".
- **Descriptions are the catalog's own words.** Cut only what stops describing the course:
  prerequisites, who must take it, cross-listings, repeat rules, assumed background, the core
  requirement it satisfies, and a topics course's examples of other topics. A course code in
  the text becomes that course's name. Never paraphrase or add.
- **A course counted by several qualifications is defined once** and named in each
  qualification's groups. It appears in each, without a note.
- **Grades come from the transcript only.** The transcript itself (with its student number,
  date of birth and Social Security number) never enters this repository. A transferred course
  shows "Transfer credit" and its term, never the other school's grade. Leave out courses that
  count toward no listed qualification. Never show a GPA, Latin honours or zero-credit honors
  research: the owner chose to leave them out.
- **The university core is folded away** (`folded: true`): it is listed, but closed at the end
  of its list, and the course counts leave it out.
- Every course must belong to a qualification, and every course a qualification names must
  exist.

## Projects (`src/content/projects/<id>.md`)

The file name is the project's address: `unix-shell.md` → `/projects/#unix-shell`.

```markdown
---
# Sources: …
title: A Unix shell in C
summary: Two or three plain sentences (max 320 characters). The loupe and the sheet lead with it.
problem: optional. The problem it answers, shown when the project is opened.
group: systems                   # systems | learning | tools | search (src/lib/taxonomy.ts)
start: 2026                      # year
end: present                     # a year or "present"; omit for single-year work
kind: coursework                 # personal (default) | coursework | research
context: Northeastern University # optional: where it was made
role: Most active contributor    # optional: your part in shared work, or how it was built
team: Individual project         # optional: who else was involved
stack: [C, POSIX]
highlights:                      # two to four concrete points, shown in the sheet
  - …
metrics:                         # optional, verified numbers only (the first three appear in the loupe)
  - { value: '298', label: lines of C }
links:
  source: https://github.com/…   # also: demo, paper, slides, poster, video, doi, arxiv, pdf
note: Optional line, e.g. why there is no source link.
deeper:                          # optional: "Look closer" sections, each opened on request
  - title: One line, from prompt to prompt
    diagram:                      # a drawing, only when the thing has a shape (kinds below)
      kind: flow
      lanes: [The shell, The child]
      rows:
        - [Reads and parses a line]
        - [{ text: "`fork`", tone: accent, send: right }, A copy of the shell]  # `code` is set as code
        - [{ text: Waits for it }, { text: Becomes the command, end: true }]
    caption: One short line, beside the drawing.
  - title: How it is built
    tools:                        # a framed sheet of tools and what each does
      - { name: Astro, for: five static rooms }
  - title: Steps as a list
    intro: One sentence.          # optional
    steps: [Parse, Expand, Fork and exec]          # a sequence, drawn as a chain
  - title: Data model
    tables:                       # a data model: what each table holds; keys one click further
      - { name: users, holds: One row per member., keys: [user id] }
  - title: Design choices
    rows:                         # two columns: a term and what it means
      - { term: Pipes, text: One sentence. }
order: 2                         # lower sorts first within its area
draft: false
---
```

**Drawings** (`diagram`, in `src/components/projects/diagrams/`). Only for what has a shape
that words cannot give: a complicated flow of execution (threads at once, a signal from outside),
a layout in memory, a search tree, image operations. A plain sequence or a list stays as `rows`
or `steps`; if the sheet's highlights already say it, leave the section out. Keep the words in each
step to a line or two; facts follow the same rules as everywhere else.

- `kind: flow`: `rows` of steps, lanes side by side. A row is a list with one step per lane
  (`null` leaves a lane empty); `span: step` is one step across every lane; `phase: words` is a
  pause in time. Name the lanes with `lanes: [...]`. A step is words, or `{ text, note, tone:
  accent | file, send: left | right, again: words, end: true }`: `send` is an arrow to the
  neighbouring lane (a signal, a fork), `again` marks a loop, `end` stops a lane's line (its thread
  is done), `file` draws an artifact, dashed.
- `kind: stack`: `blocks` of `{ name, size, note, slots: [...], repeat: words }` in order, with
  an `axis` ("grows down") and `omitted: { label, items }` for what is deliberately left out.
- `kind: minimax`: `levels` (three names), and the words for the `pruned` and `chosen` marks.
- `kind: glyphs`: `items` of `{ glyph: hsv | patches | crop | pyramid | jitter, text, note }`;
  a new pictogram is a new key in the schema and a drawing in `Glyphs.astro`.

**Tools** (`tools: [{ name, for }]`): what a project is built with, set as a framed sheet (each
name over what it does). Never a flowchart, never badges.

Projects are numbered in display order, across areas. A project has no body: the sheet is built
from these fields, so every sheet keeps the same rhythm. Keep the sheet itself to the story
(summary, problem, highlights, figures); put anything more in `deeper`, which readers open only if
they want it. A data model describes what is stored, never the implementation. Areas are defined
in `src/lib/taxonomy.ts`; add a key there to create one, and it gets its own focused view at
`/projects/?area=<key>`. Empty areas are not shown.

## Research (`src/content/research/<id>.md`)

```markdown
---
title: Defect-aware decision support for …
summary: The lede at the top of the room (max 320 characters).
status: under-review             # ongoing | under-review (finished; its paper is under review) | completed
paper:                           # optional: the paper, once there is one
  kind: Brief paper              #   status reads "Brief paper under review · ASME MSEC"
  venue: ASME Manufacturing Science and Engineering Conference (MSEC)   # in full, in the chapter
  short: ASME MSEC
start: 2025-01                   # YYYY-MM
end: 2026-05                     # optional
role: Undergraduate researcher, LLM systems and NLP
affiliation: The University of Texas at Arlington
place: Arlington, TX             # optional
story: waam                      # optional: a hand-built scroll story (see below)
confidential: true               # the story ends by saying the details cannot be shared
problem:                         # the first page: the problem and the context a reader needs
  title: Every layer is a weld
  body: [A paragraph., Another.]
stages:                          # the system, stage by stage, at the level you may share
  - { id: detect, name: Detect, title: A defect is seen, body: Two or three sentences. }
closing:                         # the last page: what can be shared, and where to go next
  title: The rest stays in the lab
  body: One paragraph.
related: [thermal-weld-classification]   # project ids, linked from the last page (on phones, after the story)
order: 1
---
```

The room lists every entry as a **thread** (by `order`), and each thread is a chapter of the
page. Threads are meant to be composed one by one: a thread with `story` is told by its own
component in `src/components/research/` (the WAAM thread is `WaamStory.astro`, a scroll story:
the problem, one page per stage, then the closing page, each with its own drawing). In a scroll
story each stroke of a drawing carries a beat (`style="--k: 2"`) that orders the drawing;
`scripts/story.ts` stretches the beats so the last stroke lands as the page arrives at its stop,
and the story's `--travel` and `--dwell` set how far the scroll goes between stops and how long
each stop holds. To give a
new thread a story, write a component for it, add its key to the `story` enum in
`src/content.config.ts`, and render it in `src/pages/research/index.astro`. A thread without a
story uses the standard chapter layout. With no entries, the room stays in the navigation and
says plainly that nothing is listed yet.

**Describe research at the level you are permitted to share.** Leave out model names, internal
endpoints, datasets and unpublished results unless they are public. A research project is not a
publication.

## Publications (`src/content/publications.yaml`)

Empty today (`[]`). Entries appear in a section of the Research room:

```yaml
- id: short-slug
  title: Paper title
  authors: [Amogh Modgekar Desai, Co-Author]
  venue: Conference or journal
  year: 2027
  status: published              # published | accepted | preprint | under-review
  links:
    doi: https://doi.org/…
```

## Photographs

### Adding photographs

1. Put the original files (JPEG, PNG, TIFF, WebP or AVIF) in `photos-inbox/`, which is
   git-ignored.
2. Run `npm run photos`.
3. Open `src/content/photos/photos.yaml`. Each new photograph has been appended as a draft.
   - Write its `alt` text (the current descriptions were drafted from the photographs and are
     worth a read).
   - Optionally add a `title`, `caption`, `location` or `series`.
   - Remove `draft: true` when it is ready.
4. Delete the originals from `photos-inbox/` when you no longer need them.

What `npm run photos` does:

- Applies the camera's orientation, converts to sRGB and limits the long edge to 3000 px.
- **Removes all embedded metadata: EXIF, GPS, XMP, IPTC and maker notes.** It reads each copy
  back and stops if anything survived.
- Copies the camera, lens, exposure and date into the YAML, for you to keep or delete.

**Location is never filled in automatically.** Write a place name at whatever precision you are
comfortable publishing, or leave it out. A photograph cannot be published with placeholder alt
text: the build fails until the text is written, or the photograph stays a draft.

### Fields

```yaml
- id: charles-river-dusk         # address: /photos/#charles-river-dusk
  image: ./images/charles-river-dusk.jpg
  alt: What is in the photograph, for people who cannot see it.   # required
  title: Charles River, dusk     # optional
  caption: A sentence or two.    # optional
  date: 2026-11-02               # optional
  location: Boston, MA           # optional: a place name, never coordinates
  series: Boston                 # optional
  camera: …                      # optional (filled in from EXIF): lens, focalLength, aperture, shutter, iso
  color: '#587898'               # the colour a frame shows while it loads (filled in for you)
  draft: false
```

**Order.** The wall is shuffled on every visit, and the close-up it opens on is whichever
photograph lands near the middle, so the order of `photos.yaml` does not matter. Every
photograph keeps its proportions; portrait, landscape and square all work.

**Removing.** Delete the entry and its file in `src/content/photos/images/`.

### Until there are photographs

Production shows a truthful empty state: an empty 3:2 frame and "No photographs here yet".
The room stays in the navigation.

### Development fixtures

To design and test the wall without real photographs, `npm run dev` shows 18 generated
placeholders, labelled "FIXTURE" and "not a photograph", but only while there are no real
photographs. They can never be published:

- they live in the git-ignored `fixtures/` folder;
- they load only when `SITE_FIXTURES=1`, the default for `npm run dev`;
- `npm run build` never loads them;
- fixture builds go to `.fixture-dist/`, with `noindex` on every page and a `robots.txt` that
  disallows everything.

To see exactly what production will show, turn them off:

```powershell
$env:SITE_FIXTURES='0'; npm run dev
```

Never put photographs in `public/`: files there are copied unprocessed, metadata included.

## Checking your changes

```powershell
npm run dev       # http://localhost:4321; edits appear immediately
```

```powershell
npm run check     # type and content validation
```

```powershell
npm run build     # the production site, in dist/
```

```powershell
npm test          # end-to-end, interaction and accessibility tests
```
