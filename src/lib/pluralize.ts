/**
 * Formats a count with its noun, using the singular form for exactly one.
 *
 * @param count The number of items.
 * @param singular The noun for one item, such as `voter`.
 * @param plural The noun for any other count; defaults to the singular with an `s` added.
 * @returns Text such as `1 voter` or `21 voters`.
 */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${String(count)} ${count === 1 ? singular : plural}`;
}
