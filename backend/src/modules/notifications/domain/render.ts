export type Values = Partial<
  Record<'ref' | 'department' | 'dueDate' | 'taluka', string | null>
>;

/** Unknown values become a dash, so a citizen never sees raw braces. */
export const render = (template: string, values: Values): string =>
  template.replace(
    /\{\{(\w+)\}\}/g,
    (_, name: string) => values[name as keyof Values] ?? '–',
  );

/** Shows only the end of a phone, or the first letter and domain of an email. */
export function maskDestination(value: string): string {
  const at = value.indexOf('@');
  return at > 0 ? `${value[0]}•••${value.slice(at)}` : `••••${value.slice(-4)}`;
}
