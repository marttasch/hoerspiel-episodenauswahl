/** `1989-11-24` → `24.11.1989` (no Date parsing, so no time-zone shifts). */
export function formatDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : isoDate;
}

/**
 * Titles of the "… und der/die/das" kind are stored without the leading
 * ellipsis (`und der giftige Gockel`); show them as `… und der giftige Gockel`.
 */
export function displayTitle(title: string): string {
  return /^und\s/.test(title) ? `… ${title}` : title;
}
