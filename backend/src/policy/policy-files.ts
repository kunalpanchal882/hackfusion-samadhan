import { createHash } from 'node:crypto';
import type {
  PolicyFileName,
  PolicyFiles,
  PolicyProblem,
} from '@hackfusion/shared';
import { parse } from 'csv-parse/sync';
import type {
  EvidenceMode,
  PolicyFieldType,
  Priority,
} from '../generated/prisma/client.js';

export interface DepartmentRow {
  id: string;
  name: string;
  serviceScope: string;
  jurisdictionType: string;
  jurisdictionMapping: string[];
  contactEmailDemo: string | null;
  contactChannel: string | null;
  mockWebhookId: string | null;
}

export interface CategoryRow {
  categoryId: string;
  category: string;
  subcategory: string;
  departmentId: string;
  defaultAssignee: string;
  slaDays: number;
  sensitive: boolean;
  identityHiding: boolean;
  autoResolutionAllowed: boolean;
  defaultPriority: Priority;
  requiredFields: string[];
  evidenceMode: EvidenceMode | null;
  supervisorHours: number;
  seniorOfficerHours: number;
  note: string | null;
}

export interface LocalRuleRow {
  categoryId: string;
  taluka: string;
  departmentId: string;
  slaDays: number;
  requireReview: boolean;
}

export interface FieldRow {
  fieldId: string;
  position: number;
  prompt: string;
  type: PolicyFieldType;
  min: number | null;
  max: number | null;
  options: string[];
}

export interface PolicySnapshot {
  categories: CategoryRow[];
  localRules: LocalRuleRow[];
  fields: FieldRow[];
}

export interface ParsedPolicy extends PolicySnapshot {
  departments: DepartmentRow[];
}

/** The supplied brief sets this for versions without an escalation_hours column. */
const DEFAULT_ESCALATION_HOURS = [24, 12] as const;
const EVIDENCE_MODES: Record<string, EvidenceMode> = {
  before_after: 'BEFORE_AFTER',
  officer_note: 'OFFICER_NOTE',
};
const FIELD_TYPES: Record<string, PolicyFieldType> = {
  text: 'TEXT',
  integer: 'INTEGER',
  boolean: 'BOOLEAN',
  enum: 'ENUM',
};
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

/** V1 has no local rules or intake questions, so those two files are optional here. */
export type PolicySource = Pick<
  PolicyFiles,
  'department_directory.csv' | 'grievance_category_master.csv'
> &
  Partial<PolicyFiles>;

export function hashPolicy(version: string, files: PolicySource): string {
  const hash = createHash('sha256').update(version);
  for (const name of Object.keys(files).sort() as PolicyFileName[]) {
    const text = files[name]!.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    hash.update(`\0${name}\0${text.trimEnd()}`);
  }
  return hash.digest('hex');
}

/** Reads all files and reports every problem found, so one attempt shows everything to fix. */
export function parsePolicy(files: PolicySource): {
  policy: ParsedPolicy;
  problems: PolicyProblem[];
} {
  const problems: PolicyProblem[] = [];

  const departmentRows = readTable(
    files,
    'department_directory.csv',
    [
      'department_id',
      'department_name',
      'service_scope',
      'jurisdiction_type',
      'jurisdiction_mapping',
    ],
    problems,
  );
  const departments = departmentRows.map((row) => ({
    id: row.text('department_id'),
    name: row.text('department_name'),
    serviceScope: row.text('service_scope'),
    jurisdictionType: row.text('jurisdiction_type'),
    // "All 16 sample talukas: Nanded; Ardhapur; ..."
    jurisdictionMapping: row
      .text('jurisdiction_mapping')
      .replace(/^[^:]*:/, '')
      .split(';')
      .map((taluka) => taluka.trim())
      .filter(Boolean),
    contactEmailDemo: row.optional('contact_email_demo'),
    contactChannel: row.optional('contact_channel'),
    mockWebhookId: row.optional('mock_webhook_id'),
  }));
  rejectDuplicates(departmentRows, departments, (d) => d.id, 'department_id');
  // Null when a file could not be read. Its own problem is reported once, not once per reference.
  const departmentIds = idsOf(departments.map((d) => d.id));

  const fieldRows = readTable(
    files,
    'fields.csv',
    ['field_id', 'prompt', 'type', 'constraint'],
    problems,
  );
  const fields = fieldRows.map((row, position) => readField(row, position));
  rejectDuplicates(fieldRows, fields, (f) => f.fieldId, 'field_id');
  const fieldIds =
    files['fields.csv'] === undefined
      ? new Set<string>()
      : idsOf(fields.map((f) => f.fieldId));

  const categoryRows = readTable(
    files,
    'grievance_category_master.csv',
    [
      'category_id',
      'category',
      'subcategory',
      'responsible_department_id',
      'default_assignee',
      'sla_days',
      'sensitive',
      'identity_hiding',
      'default_priority',
      'auto_resolution_allowed',
    ],
    problems,
  );
  const categories = categoryRows.map((row): CategoryRow => {
    const sensitive = row.boolean('sensitive');
    const identityHiding = row.boolean('identity_hiding');
    const autoResolutionAllowed = row.boolean('auto_resolution_allowed');
    if (autoResolutionAllowed && (sensitive || identityHiding)) {
      row.fail(
        'auto_resolution_allowed',
        'A sensitive or identity-protected category cannot allow automatic closure',
      );
    }
    const requiredFields = (row.optional('required_fields') ?? '')
      .split('|')
      .map((field) => field.trim())
      .filter(Boolean);
    for (const field of requiredFields) {
      if (fieldIds && !fieldIds.has(field)) {
        row.fail(
          'required_fields',
          `Question "${field}" is not defined in fields.csv`,
        );
      }
    }
    const [supervisorHours, seniorOfficerHours] = readEscalationHours(row);
    return {
      categoryId: row.text('category_id'),
      category: row.text('category'),
      subcategory: row.text('subcategory'),
      departmentId: readDepartment(
        row,
        'responsible_department_id',
        departmentIds,
      ),
      defaultAssignee: row.text('default_assignee'),
      slaDays: row.positiveInteger('sla_days'),
      sensitive,
      identityHiding,
      autoResolutionAllowed,
      defaultPriority: row.choice('default_priority', PRIORITIES) as Priority,
      requiredFields: [...new Set(requiredFields)],
      evidenceMode: row.has('evidence_mode')
        ? (EVIDENCE_MODES[
            row.choice('evidence_mode', Object.keys(EVIDENCE_MODES))
          ] ?? null)
        : null,
      supervisorHours,
      seniorOfficerHours,
      note: row.optional('policy_note'),
    };
  });
  rejectDuplicates(
    categoryRows,
    categories,
    (c) => c.categoryId,
    'category_id',
  );
  const categoryIds = idsOf(categories.map((c) => c.categoryId));

  const talukas = idsOf(departments.flatMap((d) => d.jurisdictionMapping));
  const localRows = readTable(
    files,
    'local_rules.csv',
    ['category_id', 'taluka', 'department_id', 'sla_days', 'require_review'],
    problems,
  );
  const localRules = localRows.map((row): LocalRuleRow => {
    const categoryId = row.text('category_id');
    if (categoryId && categoryIds && !categoryIds.has(categoryId)) {
      row.fail('category_id', `Category "${categoryId}" does not exist`);
    }
    const taluka = row.text('taluka');
    if (taluka && talukas && !talukas.has(taluka)) {
      row.fail('taluka', `No department covers taluka "${taluka}"`);
    }
    return {
      categoryId,
      taluka,
      departmentId: readDepartment(row, 'department_id', departmentIds),
      slaDays: row.positiveInteger('sla_days'),
      requireReview: row.boolean('require_review'),
    };
  });
  rejectDuplicates(
    localRows,
    localRules,
    (r) => `${r.categoryId} in ${r.taluka}`,
    'category_id',
  );

  return { policy: { departments, categories, localRules, fields }, problems };
}

const idsOf = (ids: string[]) => (ids.length > 0 ? new Set(ids) : null);

function readField(row: Row, position: number): FieldRow {
  const name = row.choice('type', Object.keys(FIELD_TYPES));
  const constraint = row.optional('constraint') ?? '';
  const field: FieldRow = {
    fieldId: row.text('field_id'),
    position,
    prompt: row.text('prompt'),
    type: FIELD_TYPES[name] ?? 'TEXT',
    min: null,
    max: null,
    options: [],
  };
  if (field.type === 'INTEGER') {
    const range = /^(-?\d+)\.\.(-?\d+)$/.exec(constraint);
    if (range && Number(range[1]) <= Number(range[2])) {
      field.min = Number(range[1]);
      field.max = Number(range[2]);
    } else {
      row.fail(
        'constraint',
        'An integer question needs a range such as 1..500',
      );
    }
  }
  if (field.type === 'ENUM') {
    field.options = constraint.split('|').map((option) => option.trim());
    if (
      field.options.some((option) => !option) ||
      new Set(field.options).size !== field.options.length
    ) {
      row.fail('constraint', 'Choices must be unique and not blank');
    }
  }
  return field;
}

function readEscalationHours(row: Row): readonly [number, number] {
  if (!row.has('escalation_hours')) return DEFAULT_ESCALATION_HOURS;
  const hours = /^([1-9]\d{0,3})\|([1-9]\d{0,3})$/.exec(
    row.text('escalation_hours'),
  );
  if (!hours) {
    row.fail('escalation_hours', 'Use two positive whole hours such as 24|12');
    return DEFAULT_ESCALATION_HOURS;
  }
  return [Number(hours[1]), Number(hours[2])];
}

function readDepartment(
  row: Row,
  column: string,
  known: Set<string> | null,
): string {
  const id = row.text(column);
  if (id && known && !known.has(id)) {
    row.fail(column, `Department "${id}" does not exist`);
  }
  return id;
}

function rejectDuplicates<T>(
  rows: Row[],
  values: T[],
  key: (value: T) => string,
  column: string,
) {
  const firstLine = new Map<string, number>();
  values.forEach((value, index) => {
    const id = key(value);
    const earlier = firstLine.get(id);
    if (earlier === undefined) firstLine.set(id, rows[index].line);
    else {
      rows[index].fail(column, `${id} is already defined on line ${earlier}`);
    }
  });
}

/** Reads one CSV row and records a problem, with its line and ID, for each bad value. */
class Row {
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

function readTable(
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
