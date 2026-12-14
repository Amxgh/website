/**
 * Identity and public contact details.
 *
 * Source: the owner's private notes, reduced to
 * what is meant to be public. The phone number in that file is deliberately not used.
 * Editing guide: docs/CONTENT.md → "Identity and contact".
 */

export interface Profile {
  label: string;
  handle: string;
  href: string;
}

export const site = {
  name: 'Amogh Modgekar Desai',
  shortName: 'Amogh',
  handle: 'amxgh',
  /** Production origin, from the repository's original CNAME. */
  url: 'https://amxgh.com',
  description:
    'Amogh Modgekar Desai, a computer science graduate student at Northeastern with a background in physics. Projects, research, photographs.',
  location: 'Boston, MA',
  timeZone: 'America/New_York',
  /** Professional address on the owner's own domain. Shown as a copy control, never as a bare mailto in the HTML. */
  email: 'website@amxgh.com' as string | null,
  profiles: [
    { label: 'GitHub', handle: 'amxgh', href: 'https://github.com/amxgh' },
    { label: 'LinkedIn', handle: 'amxgh', href: 'https://www.linkedin.com/in/amxgh/' },
  ] as Profile[],
  source: 'https://github.com/Amxgh/website',
} as const;

export type Site = typeof site;
