import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { projectGroups, type ProjectGroup } from './taxonomy';

const DEV = import.meta.env.DEV;
const FIXTURES = process.env.SITE_FIXTURES === '1';

/** Production builds read each collection once; development always reads fresh content. */
const memo = new Map<string, Promise<unknown>>();
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (DEV) return load();
  if (!memo.has(key)) memo.set(key, load());
  return memo.get(key) as Promise<T>;
}

export const isPublished = (entry: { data: { draft?: boolean } }) => DEV || !entry.data.draft;

export type Project = CollectionEntry<'projects'>;
export type Photo = CollectionEntry<'photos'> | CollectionEntry<'photoFixtures'>;
export type TimelineEntry = CollectionEntry<'timeline'>;
export type Coursework = CollectionEntry<'coursework'>['data'];
export type Course = Coursework['courses'][number];

/** The five rooms of the site. They always exist, whatever their content. */
export const rooms = [
  { href: '/', label: 'Home', key: 'home' },
  { href: '/projects/', label: 'Projects', key: 'projects' },
  { href: '/research/', label: 'Research', key: 'research' },
  { href: '/photos/', label: 'Photos', key: 'photos' },
  { href: '/about/', label: 'About', key: 'about' },
] as const;
export type RoomKey = (typeof rooms)[number]['key'];

const endYear = (p: Project) => (p.data.end === 'present' ? 9999 : (p.data.end ?? p.data.start));

export function getProjects(): Promise<Project[]> {
  return once('projects', async () =>
    (await getCollection('projects', isPublished)).sort(
      (a, b) => a.data.order - b.data.order || endYear(b) - endYear(a) || a.data.title.localeCompare(b.data.title),
    ),
  );
}

export async function getProjectGroups() {
  const projects = await getProjects();
  return (Object.keys(projectGroups) as ProjectGroup[])
    .map((key) => ({ key, ...projectGroups[key], projects: projects.filter((p) => p.data.group === key) }))
    .filter((group) => group.projects.length > 0);
}

export function getResearch() {
  return once('research', async () => {
    const [entries, publications] = await Promise.all([
      getCollection('research', isPublished),
      getCollection('publications', isPublished),
    ]);
    return {
      entries: entries.sort((a, b) => a.data.order - b.data.order || b.data.start.localeCompare(a.data.start)),
      publications: publications.sort((a, b) => b.data.year - a.data.year),
    };
  });
}

export function getTimeline(): Promise<TimelineEntry[]> {
  return once('timeline', async () => (await getCollection('timeline')).sort((a, b) => b.data.start.localeCompare(a.data.start)));
}

/** Coursework by chronology entry id. */
export function getCoursework(): Promise<Map<string, Coursework>> {
  return once('coursework', async () => new Map((await getCollection('coursework')).map((c) => [c.id, c.data])));
}

/** A qualification's courses with the other qualifications each one also counts toward. */
export function coursesOf(cw: Coursework, qualification: Coursework['qualifications'][number]) {
  const byId = new Map(cw.courses.map((c) => [c.id, c]));
  const counted = (id: string) => cw.qualifications.filter((q) => q.id !== qualification.id && q.groups.some((g) => g.courses.includes(id)));
  return qualification.groups.map((g) => ({
    name: g.name,
    folded: g.folded,
    courses: g.courses.map((id) => ({ ...byId.get(id)!, also: counted(id) })),
  }));
}

export function getPhotos(): Promise<Photo[]> {
  return once('photos', async () => {
    const real = await getCollection('photos', isPublished);
    // Fixtures stand in only while there are no real photographs (never in production).
    if (real.length > 0 || !FIXTURES) return real;
    return getCollection('photoFixtures');
  });
}

export async function getPage(id: 'home' | 'about') {
  const page = await getEntry('pages', id);
  if (!page) throw new Error(`Missing src/content/pages/${id}.md`);
  return page;
}
