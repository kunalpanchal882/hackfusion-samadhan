import type {
  PolicyFileName,
  PolicyFiles,
  PolicyProblem,
} from '@hackfusion/shared';
import { parse } from 'csv-parse/sync';

/** V1 has no local rules or intake questions, so those two files are optional here. */
export type PolicySource = Pick<
  PolicyFiles,
  'department_directory.csv' | 'grievance_category_master.csv'
> &
  Partial<PolicyFiles>;

/** Reads one CSV row and records a problem, with its line and ID, for each bad value. */
export class Row {
  constructor(
    private readonly file: PolicyFileName,
    readonly line: number,
    private readonly values: Record<string, string>,
    private readonly idColumn: string,
    private readonly problems: PolicyProblem[],
  ) {}

  has(column: string) {
    return column in this.values;
  }

  optional(column: string): string | null {
    return this.values[column]?.trim() || null;
  }

  text(column: string): string {
    const value = this.optional(column);
    if (!value) this.fail(column, 'A value is required');
    return value ?? '';
  }

  boolean(column: string): boolean {
    return this.choice(column, ['True', 'False']) === 'True';
  }

  positiveInteger(column: string): number {
    const value = this.optional(column) ?? '';
    if (/^[1-9]\d{0,3}$/.test(value)) return Number(value);
    this.fail(column, 'Use a positive whole number');
    return 1;
  }

  choice(column: string, allowed: string[]): string {
    const value = this.optional(column) ?? '';
    if (!allowed.includes(value)) {
      this.fail(column, `Use one of: ${allowed.join(', ')}`);
    }
    return value;
  }

  fail(column: string, message: string) {
    this.problems.push({
      file: this.file,
      row: this.line,
      id: this.optional(this.idColumn),
      column,
      message,
    });
  }
}

export function readTable(
  files: PolicySource,
  file: PolicyFileName,
  columns: string[],
  problems: PolicyProblem[],
): Row[] {
  const content = files[file];
  if (content === undefined) return [];
  const fail = (message: string) => {
    problems.push({ file, row: null, id: null, column: null, message });
    return [];
  };

  let records: { record: Record<string, string>; info: { lines: number } }[];
  let header: string[] = [];
  try {
    // Files edited on different systems can mix line endings.
    records = parse(content.replace(/\r\n?/g, '\n'), {
      bom: true,
      columns: (names: string[]) => (header = names.map((n) => n.trim())),
      info: true,
      skip_empty_lines: true,
    }) as unknown as typeof records;
  } catch (error) {
    return fail(`The file is not valid CSV: ${(error as Error).message}`);
  }
  const missing = columns.filter((column) => !header.includes(column));
  if (missing.length > 0) return fail(`Missing columns: ${missing.join(', ')}`);
  if (records.length === 0) return fail('The file has no rows');
  return records.map(
    ({ record, info }) =>
      new Row(file, info.lines, record, columns[0], problems),
  );
}
