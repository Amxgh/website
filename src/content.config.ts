/**
 * Content collections: everything the site publishes, validated at build time.
 * Field-by-field documentation: docs/CONTENT.md.
 *
 * The facts here were curated from the owner's private notes (kept outside this repository) and public
 * GitHub repositories. Only public-safe details belong in this folder: never paste the raw
 * private notes, phone numbers, private links or confidential research material.
 */
import { existsSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { file, glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { projectGroupKeys, publicationStatus } from './lib/taxonomy';

const links = z
  .object({
    source: z.url().optional(),
    demo: z.url().optional(),
    paper: z.url().optional(),
    slides: z.url().optional(),
    poster: z.url().optional(),
    video: z.url().optional(),
    doi: z.url().optional(),
    arxiv: z.url().optional(),
    pdf: z.url().optional(),
  })
  .strict()
  .default({});

const metric = z.object({ value: z.string(), label: z.string() }).strict();

/* ── Diagrams for "Look closer" (src/components/projects/diagrams/) ──
   Few words, thin lines, and the accent on the one moment that matters. */

/** A step in a flow: its words, an optional quieter second line, and what kind of step it is. */
const step = z.union([
  z.string(),
  z
    .object({
      text: z.string(),
      /** A second, quieter line (often the call or the detail). */
      note: z.string().optional(),
      /** accent: the moment that matters (at most one per diagram); file: a file or artifact. */
      tone: z.enum(['accent', 'file']).optional(),
      /** An arrow to the step in the neighbouring lane on the same row. */
      send: z.enum(['left', 'right']).optional(),
      /** The step loops: drawn as a return mark with these words ("next batch"). */
      again: z.string().optional(),
      /** In lanes: this lane's thread ends here (no line on to what follows). */
      end: z.boolean().optional(),
    })
    .strict(),
]);
/** A row of a flow: one step per lane (null leaves a lane empty); one step across every lane;
    or a pause in time. */
const flowRow = z.union([z.array(step.nullable()).min(1), z.object({ span: step }).strict(), z.object({ phase: z.string() }).strict()]);
const diagram = z.discriminatedUnion('kind', [
  /** A flow of execution worth drawing: threads side by side, time running down, with what
      crosses between them. A simple sequence stays as words (`rows`), never a flow. */
  z
    .object({
      kind: z.literal('flow'),
      lanes: z.array(z.string()).optional(),
      rows: z.array(flowRow).min(2),
    })
    .strict(),
  /** Memory or a file, laid out block by block in order: stack frames, an image on disk. */
  z
    .object({
      kind: z.literal('stack'),
      /** The direction it grows or is written in, e.g. "grows down". */
      axis: z.string().optional(),
      blocks: z
        .array(
          z
            .object({
              name: z.string(),
              size: z.string().optional(),
              note: z.string().optional(),
              slots: z.array(z.string()).optional(),
              /** Repeated: drawn as a faint copy with these words ("× 25"). */
              repeat: z.string().optional(),
            })
            .strict(),
        )
        .min(1),
      /** What is deliberately not in it. */
      omitted: z.object({ label: z.string(), items: z.array(z.string()).min(1) }).strict().optional(),
    })
    .strict(),
  /** A game tree searched with minimax: the levels named, a pruned branch, the move chosen. */
  z.object({ kind: z.literal('minimax'), levels: z.array(z.string()).length(3), pruned: z.string(), chosen: z.string() }).strict(),
  /** A row of small pictograms, each with a few words. */
  z
    .object({
      kind: z.literal('glyphs'),
      items: z.array(z.object({ glyph: z.enum(['hsv', 'patches', 'crop', 'pyramid', 'jitter']), text: z.string(), note: z.string().optional() }).strict()).min(2),
    })
    .strict(),
]);

/** "Look closer": optional detail a reader reaches by choice, never shown on first open. */
const deeper = z
  .object({
    title: z.string(),
    intro: z.string().optional(),
    /** A drawing that replaces words: a flow, a memory layout, a search tree, pictograms. */
    diagram: diagram.optional(),
    /** One short line beside the diagram. */
    caption: z.string().optional(),
    /** What something is built with: each tool and what it does, set as a framed sheet. */
    tools: z.array(z.object({ name: z.string(), for: z.string() }).strict()).optional(),
    /** A sequence, drawn as a chain of steps. */
    steps: z.array(z.string()).optional(),
    /** Two columns: a term and what it means. */
    rows: z.array(z.object({ term: z.string(), text: z.string() }).strict()).optional(),
    /** A data model: tables, what each holds, and (one more step in) what each keys on. */
    tables: z.array(z.object({ name: z.string(), holds: z.string(), keys: z.array(z.string()).optional() }).strict()).optional(),
  })
  .strict();
const entries = (base: string) => glob({ pattern: '**/[!_]*.{md,mdx}', base });
const year = z.number().int().min(1990).max(2100);
/** "2026-09" style month, or "present". */
const month = z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM');

const projects = defineCollection({
  loader: entries('./src/content/projects'),
  schema: z
    .object({
      title: z.string().min(1),
      /** One or two plain sentences: the first thing people read (the loupe and the sheet). */
      summary: z.string().min(1).max(320),
      /** The problem the project answers, shown when the project is opened. */
      problem: z.string().optional(),
      group: z.enum(projectGroupKeys),
      start: year,
      end: z.union([year, z.literal('present')]).optional(),
      kind: z.enum(['personal', 'coursework', 'research']).default('personal'),
      /** Where it was made, e.g. "Northeastern University". */
      context: z.string().optional(),
      role: z.string().optional(),
      /** Who else was involved, or that it was individual work. */
      team: z.string().optional(),
      stack: z.array(z.string()).default([]),
      /** Two to four concrete points shown in the focused view. */
      highlights: z.array(z.string()).default([]),
      /** Verified numbers only. */
      metrics: z.array(metric).default([]),
      deeper: z.array(deeper).default([]),
      links,
      /** Shown in the focused view, e.g. why there is no source link. */
      note: z.string().optional(),
      order: z.number().default(100),
      draft: z.boolean().default(false),
    })
    .strict(),
});

const stage = z.object({ id: z.string(), name: z.string(), title: z.string(), body: z.string() }).strict();

const research = defineCollection({
  loader: entries('./src/content/research'),
  schema: z
    .object({
      title: z.string().min(1),
      summary: z.string().min(1).max(320),
      /** Ongoing; finished with its paper under review; or completed. */
      status: z.enum(['ongoing', 'under-review', 'completed']),
      /** The paper: its kind, where it is under review or published, and that venue's short name. */
      paper: z.object({ kind: z.string(), venue: z.string(), short: z.string() }).strict().optional(),
      start: month,
      end: month.optional(),
      role: z.string(),
      affiliation: z.string(),
      place: z.string().optional(),
      /** A hand-built scroll story for this thread (src/components/research/). Without one,
          the thread is told with the standard chapter layout. */
      story: z.enum(['waam']).optional(),
      /** Ongoing or unpublished work whose details cannot be shared: the story ends by saying so. */
      confidential: z.boolean().default(false),
      /** The first page of the story: the problem, and the context a reader needs. */
      problem: z.object({ title: z.string(), body: z.array(z.string()).min(1) }).strict().optional(),
      /** The research system, stage by stage, at the level that can be shared. */
      stages: z.array(stage).default([]),
      /** The last page: what can be shared, and where to go next. */
      closing: z.object({ title: z.string(), body: z.string() }).strict().optional(),
      /** Project ids (file names in src/content/projects) closely related to this work. */
      related: z.array(z.string()).default([]),
      order: z.number().default(100),
      draft: z.boolean().default(false),
    })
    .strict(),
});

const publications = defineCollection({
  loader: file('src/content/publications.yaml'),
  schema: z
    .object({
      id: z.string(),
      title: z.string().min(1),
      authors: z.array(z.string()).min(1),
      venue: z.string().min(1),
      year,
      status: z.enum(Object.keys(publicationStatus) as [keyof typeof publicationStatus]),
      links,
      note: z.string().optional(),
      draft: z.boolean().default(false),
    })
    .strict(),
});

/** The About page's chronology: study, research and work. It stays professional and educational. */
const timeline = defineCollection({
  loader: file('src/content/timeline.yaml'),
  schema: z
    .object({
      id: z.string(),
      track: z.enum(['study', 'work', 'research']),
      title: z.string(),
      org: z.string(),
      place: z.string().optional(),
      start: month,
      end: z.union([month, z.literal('present')]),
      summary: z.string(),
      details: z.array(z.string()).default([]),
      metrics: z.array(metric).default([]),
      /** A related project id, if the entry has one. */
      project: z.string().optional(),
    })
    .strict(),
});

/** A course code ("CSE 3318") anywhere in a name or a description. Codes stay off the site. */
const courseCode = /\b[A-Z]{2,5}\s?\d{4}\b/;
const slug = z.string().regex(/^[a-z0-9-]+$/, 'Use lowercase words joined by hyphens');

/** Coursework behind a chronology entry: one file per entry, named after the entry's id
    (coursework/uta.yaml belongs to "uta"). Each qualification lists its courses in groups; a
    course counted by several qualifications is defined once and named in each of them. */
const coursework = defineCollection({
  loader: glob({ pattern: '[!_]*.yaml', base: './src/content/coursework' }),
  schema: z
    .object({
      school: z.string(),
      /** Where the descriptions come from. */
      catalog: z.object({ name: z.string(), url: z.url() }).strict(),
      qualifications: z
        .array(
          z
            .object({
              id: slug,
              /** "Honors Bachelor of Science", "Second major", "Minor"... */
              kind: z.string(),
              name: z.string(),
              /** The catalog's page of requirements for it. */
              requirements: z.url(),
              /** Groups as the catalog arranges the requirements; a short list needs no name. A
                  folded group (the university core) waits closed at the end of the sheet. */
              groups: z
                .array(z.object({ name: z.string().optional(), folded: z.boolean().default(false), courses: z.array(slug).min(1) }).strict())
                .min(1),
            })
            .strict(),
        )
        .min(1),
      courses: z
        .array(
          z
            .object({
              id: slug,
              /** The catalog's title, written out in full. */
              name: z.string().refine((s) => !courseCode.test(s), 'Course codes stay off the site: name the course in full'),
              term: z
                .string()
                .regex(/^(Spring|Summer|Fall) \d{4}$/, 'Use terms like "Fall 2023"')
                .optional(),
              grade: z.enum(['A', 'B', 'C', 'D', 'P']).optional(),
              /** Credit brought in from another school: no grade here, only its term. */
              transfer: z.boolean().default(false),
              /** Taken for Honors credit (the transcript notes it). */
              honors: z.boolean().default(false),
              /** Finished (with a grade), under way, or enrolled and not yet begun. */
              status: z.enum(['completed', 'in-progress', 'enrolled']).default('completed'),
              /** The catalog's description (see docs/CONTENT.md for what is cut). */
              description: z.string().refine((s) => !courseCode.test(s), 'Course codes stay off the site: write the course name instead'),
            })
            .strict()
            .refine(
              (c) => (c.status !== 'completed' ? !!c.term && !c.grade && !c.transfer : c.transfer ? !c.grade : !!(c.term && c.grade)),
              'A finished course has a term and a grade; a transferred one has no grade; one under way or ahead has a term and no grade',
            ),
        )
        .min(1),
    })
    .strict()
    .superRefine((d, ctx) => {
      const ids = new Set(d.courses.map((c) => c.id));
      if (ids.size !== d.courses.length) ctx.addIssue({ code: 'custom', message: 'A course is defined twice' });
      const used = new Set(d.qualifications.flatMap((q) => q.groups.flatMap((g) => g.courses)));
      for (const id of used) if (!ids.has(id)) ctx.addIssue({ code: 'custom', message: `No course "${id}" is defined` });
      for (const id of ids) if (!used.has(id)) ctx.addIssue({ code: 'custom', message: `Course "${id}" belongs to no qualification` });
    }),
});

/** Copy for the home and about pages. */
const pages = defineCollection({
  loader: entries('./src/content/pages'),
  schema: z
    .object({
      title: z.string(),
      description: z.string().optional(),
      /** Home: one line under the name. About: the opening statement. */
      lead: z.string().optional(),
      /** Home: what each room holds, shown when its link is hovered or focused. */
      rooms: z.record(z.string(), z.string()).optional(),
      interests: z.array(z.string()).default([]),
    })
    .strict(),
});

const photoSchema = ({ image }: { image: () => z.ZodType }) =>
  z
    .object({
      id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase words separated by hyphens'),
      image: image(),
      alt: z.string().min(1),
      title: z.string().optional(),
      caption: z.string().optional(),
      date: z.coerce.date().optional(),
      location: z.string().optional(),
      series: z.string().optional(),
      camera: z.string().optional(),
      lens: z.string().optional(),
      focalLength: z.string().optional(),
      aperture: z.string().optional(),
      shutter: z.string().optional(),
      iso: z.number().int().positive().optional(),
      color: z
        .string()
        .regex(/^#[0-9a-f]{6}$/i)
        .optional(),
      draft: z.boolean().default(false),
      fixture: z.boolean().default(false),
    })
    .strict()
    .refine((photo) => photo.draft || !/^\s*TODO/i.test(photo.alt), {
      message: 'Write alt text for this photograph before publishing it (or keep `draft: true`).',
      path: ['alt'],
    });

const photos = defineCollection({ loader: file('src/content/photos/photos.yaml'), schema: photoSchema });

const emptyLoader: Loader = { name: 'empty', load: async ({ store }) => store.clear() };
const fixtureManifest = 'fixtures/photos/photos.yaml';
const fixturesEnabled = process.env.SITE_FIXTURES === '1' && existsSync(fixtureManifest);
if (process.env.SITE_FIXTURES === '1' && !fixturesEnabled) {
  console.warn('[fixtures] SITE_FIXTURES=1 but no fixtures exist yet. Run `npm run fixtures`.');
}
const photoFixtures = defineCollection({
  loader: fixturesEnabled ? file(fixtureManifest) : emptyLoader,
  schema: photoSchema,
});

export const collections = { projects, research, publications, timeline, coursework, pages, photos, photoFixtures };
