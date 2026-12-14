/** The five rooms: the whole public site. Shared by the specs. */
export const ROOMS = [
  { path: '/', key: 'home', label: 'Amogh' },
  { path: '/projects/', key: 'projects', label: 'Projects' },
  { path: '/research/', key: 'research', label: 'Research' },
  { path: '/photos/', key: 'photos', label: 'Photos' },
  { path: '/about/', key: 'about', label: 'About' },
] as const;

/** A photograph that is always on the wall (its address opens the viewer). */
export const PHOTO = 'img-2906';

/** States worth checking on their own: an open project, an area in focus, the viewer. */
export const STATES = ['/projects/#linux-checkpoint-restart', '/projects/?area=learning', `/photos/#${PHOTO}`] as const;
