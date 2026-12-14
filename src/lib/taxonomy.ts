/** Project groups, in display order. Empty groups are not shown. */
export const projectGroups = {
  systems: { label: 'Systems', blurb: 'Processes, memory and machines, close to the metal.' },
  learning: { label: 'Learning & vision', blurb: 'Models built from first principles up to convolutional networks.' },
  tools: { label: 'Tools & communities', blurb: 'Software other people rely on.' },
  search: { label: 'Search & games', blurb: 'Uninformed, informed and adversarial search.' },
} as const;

export type ProjectGroup = keyof typeof projectGroups;
export const projectGroupKeys = Object.keys(projectGroups) as [ProjectGroup, ...ProjectGroup[]];

export const kindLabel = { personal: 'Personal', coursework: 'Coursework', research: 'Research' } as const;

export const trackLabel = { study: 'Study', work: 'Work', research: 'Research', community: 'Community' } as const;

export const publicationStatus = {
  published: 'Published',
  accepted: 'Accepted',
  preprint: 'Preprint',
  'under-review': 'Under review',
} as const;
