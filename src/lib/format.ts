const THIN = ' ';
const EN_DASH = '–';

/** "2025", "2021 – now", "2024 – 2025". */
export function formatYears(start: number, end?: number | 'present') {
  if (end === undefined || end === start) return String(start);
  return `${start}${THIN}${EN_DASH}${THIN}${end === 'present' ? 'now' : end}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-09" → "Sep 2026". */
export function formatMonth(value: string) {
  const [y, m] = value.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** "Jan 2025 – now", "Jul – Aug 2023". */
export function formatSpan(start: string, end: string) {
  if (end === 'present') return `${formatMonth(start)}${THIN}${EN_DASH}${THIN}now`;
  const [sy] = start.split('-');
  const [ey] = end.split('-');
  return sy === ey
    ? `${formatMonth(start).split(' ')[0]}${THIN}${EN_DASH}${THIN}${formatMonth(end)}`
    : `${formatMonth(start)}${THIN}${EN_DASH}${THIN}${formatMonth(end)}`;
}

/** Fractional year for positioning on a time axis: "2026-09" → 2026.67. */
export const yearFraction = (value: string) => {
  const [y, m] = value.split('-').map(Number);
  return (y ?? 0) + ((m ?? 1) - 1) / 12;
};

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (date: Date) => dateFormat.format(date);

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const joinMeta = (parts: Array<string | undefined | false | null>) => parts.filter(Boolean).join(' · ');
