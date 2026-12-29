import { createHash } from 'node:crypto';
import type { PolicyFileName, PolicyProblem } from '@hackfusion/shared';
import type {
  CategoryRow,
  DepartmentRow,
  FieldRow,
  LocalRuleRow,
  ParsedPolicy,
} from './policy-types.js';
import { type PolicySource, readTable, type Row } from './policy-csv.js';
import type {
  EvidenceMode,
  PolicyFieldType,
  Priority,
} from '../../../generated/prisma/client.js';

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
  const departments = readDepartments(files, problems);
  const fields = readFields(files, problems);
  // A null set means the file could not be read. Its own problem is reported once, not once per
  // reference to it.
  const departmentIds = idsOf(departments.map((d) => d.id));
  const categories = readCategories(files, problems, {
    departmentIds,
    fieldIds:
      files['fields.csv'] === undefined
        ? new Set<string>()
        : idsOf(fields.map((f) => f.fieldId)),
  });
  const localRules = readLocalRules(files, problems, {
    departmentIds,
    categoryIds: idsOf(categories.map((c) => c.categoryId)),
    talukas: idsOf(departments.flatMap((d) => d.jurisdictionMapping)),
  });
  return { policy: { departments, categories, localRules, fields }, problems };
}

type Known = Set<string> | null;

function readDepartments(
  files: PolicySource,
  problems: PolicyProblem[],
): DepartmentRow[] {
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
  return departments;
}

function readFields(
  files: PolicySource,
  problems: PolicyProblem[],
): FieldRow[] {
  const rows = readTable(
    files,
    'fields.csv',
    ['field_id', 'prompt', 'type', 'constraint'],
    problems,
  );
  const fields = rows.map((row, position) => readField(row, position));
  rejectDuplicates(rows, fields, (f) => f.fieldId, 'field_id');
  return fields;
}

const CATEGORY_COLUMNS = [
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
];

function readCategories(
  files: PolicySource,
  problems: PolicyProblem[],
  known: { departmentIds: Known; fieldIds: Known },
): CategoryRow[] {
  const rows = readTable(
    files,
    'grievance_category_master.csv',
    CATEGORY_COLUMNS,
    problems,
  );
  const categories = rows.map((row) => readCategory(row, known));
  rejectDuplicates(rows, categories, (c) => c.categoryId, 'category_id');
  return categories;
}

function readCategory(
  row: Row,
  { departmentIds, fieldIds }: { departmentIds: Known; fieldIds: Known },
): CategoryRow {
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
}

function readLocalRules(
  files: PolicySource,
  problems: PolicyProblem[],
  {
    departmentIds,
    categoryIds,
    talukas,
  }: { departmentIds: Known; categoryIds: Known; talukas: Known },
): LocalRuleRow[] {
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
  return localRules;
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
