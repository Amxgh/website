# amxgh.com

The personal website of Amogh Modgekar Desai. It has five rooms: **Home, Projects,
Research, Photos, About**.

It is a static site built with [Astro](https://astro.build), designed as a darkroom:

- type develops into focus;
- an island of liquid glass, labelled like a path (`./Amogh  /Projects …`), floats at the
  bottom of every page, and a firm sideways swipe moves between rooms;
- moving between rooms pulls focus;
- the Photos room opens with the camera in close, pulls back to a shuffled wall whose columns
  drift at their own pace, and a photograph opens by pushing the wall away.

[docs/DESIGN.md](docs/DESIGN.md) explains how it looks and moves, and why.

## Quick start

Requires Node.js 22.12 or newer.

```powershell
npm install
```

```powershell
npm run dev
```

Open http://localhost:4321. The first run generates placeholder photographs, which take
about 30 seconds. Development shows them only while there are no real photographs, and
production never does (see [docs/CONTENT.md](docs/CONTENT.md#development-fixtures)).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with live reload (photo fixtures only while there are no photographs) |
| `npm run check` | Type-checks the code and validates all content |
| `npm run build` | Production build into `dist/` (never includes fixtures) |
| `npm run preview` | Serves `dist/` locally |
| `npm run photos` | Adds photographs from `photos-inbox/`, stripping all embedded metadata |
| `npm run fixtures` | Regenerates the development fixtures |
| `npm test` | End-to-end, interaction and accessibility tests (Playwright + axe; 75 tests) |
| `npm run perf` | Lighthouse lab metrics for the five rooms |

Tests and `perf` use the installed Google Chrome. Without it, run
`npx playwright install chromium`, then set `PW_CHANNEL=chromium` for the tests or
`CHROME_PATH` for `perf`.

## Editing content

Everything the site says lives in `src/content/` and `src/site.config.ts`. The
[content guide](docs/CONTENT.md) covers:

- the greeting;
- projects;
- research;
- the About chronology, and the coursework behind it;
- photographs;
- contact details;
- how the owner's private source material is handled.

## Structure

```text
src/
  site.config.ts        identity, contact, profiles
  content.config.ts     content schemas (validated at build time)
  content/              projects, research, timeline, coursework, pages (home, about), photos, publications
  layouts/Base.astro    document shell: meta, fonts, corners, island, arrival flags
  components/           Island, Corners, CopyButton, Decode, photos/Wall, photos/Viewer, research/WaamStory, about/Coursework
  pages/                the five rooms and the 404 page
  scripts/              behaviour: island, swipe, path, home, projects, story, wall, viewer, about, coursework, copy, decode, motion, vt-input
  styles/               tokens.css (design tokens), global.css (roles, develop, rack focus), copy.css, prose.css
  lib/                  content helpers, formatting, taxonomy, image sizes
scripts/                photo ingest, fixture generator, fixture site, Lighthouse runner
tests/                  Playwright specs
docs/                   DESIGN.md, CONTENT.md, VERIFICATION.md
```

## Deployment

`.github/workflows/deploy.yml` builds the site and publishes `dist/` to GitHub Pages on every
push to `main`.

**One-time setup before the first deploy:** in the repository settings, open
**Pages → Build and deployment** and set **Source** to **GitHub Actions**. Until then, Pages
keeps serving the repository root, which no longer contains a page. The custom domain
(`amxgh.com`) is set on the same settings page; `public/CNAME` is also included in the build.

`.github/workflows/ci.yml` runs the type check, build and tests on pull requests.

## Privacy

- **No cookies, analytics or third-party requests.** Fonts are self-hosted.
- **Photographs** lose all embedded metadata, including GPS, before they enter the repository.
- **The owner's private source material** stays outside the repository (see the content guide).

## Verification

The latest results are in [docs/VERIFICATION.md](docs/VERIFICATION.md): tests, accessibility,
Lighthouse, frame pacing, privacy scan and the requirements matrix.

## Credits

The island's liquid glass adapts two MIT-licensed recreations of Apple's Liquid Glass:
[liquid-glass](https://github.com/shuding/liquid-glass) by Shu Ding and
[liquid-glass-react](https://github.com/rdev/liquid-glass-react) by Max Rovensky. Their
copyright and licence notices are kept in `src/scripts/glass.ts` and ship with the site as
`public/third-party-notices.txt` (not linked from any page).

## License

[MIT](LICENSE).
