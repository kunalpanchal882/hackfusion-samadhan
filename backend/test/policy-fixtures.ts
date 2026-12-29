import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PolicyFiles } from '@hackfusion/shared';
import type { PolicySource } from '../src/modules/policy/domain/policy-csv.js';

const data = join(import.meta.dirname, '../prisma/data');
const read = (...path: string[]) => readFileSync(join(data, ...path), 'utf8');

export const v1: PolicySource = {
  'department_directory.csv': read('department_directory.csv'),
  'grievance_category_master.csv': read('grievance_category_master.csv'),
};

/** The supplied snapshot, with optional edits to the category master. */
export function policyFiles(
  version: 'V2' | 'V3' | 'V4',
  editMaster: (csv: string) => string = (csv) => csv,
): PolicyFiles {
  const file = (name: string) => read('policy-updates', version, name);
  return {
    'department_directory.csv': file('department_directory.csv'),
    'grievance_category_master.csv': editMaster(
      file('grievance_category_master.csv'),
    ),
    'local_rules.csv': file('local_rules.csv'),
    'fields.csv': file('fields.csv'),
  };
}

const editRow = (id: string, edit: (line: string) => string) => (csv: string) =>
  csv
    .split('\n')
    .map((line) => (line.startsWith(`${id},`) ? edit(line) : line))
    .join('\n');

/** The same four mistakes as the supplied invalid_V3 files. */
export const badMasters = {
  duplicate_id: (csv: string) =>
    `${csv.trimEnd()}\n${csv.split('\n').find((line) => line.startsWith('C001,'))}`,
  unknown_department: editRow('C008', (line) =>
    line.replace(',D023,', ',D999,'),
  ),
  unknown_field: editRow('C007', (line) =>
    line.replace('landmark|time_band', 'floor_number'),
  ),
  unsafe_closure: editRow('C017', (line) => {
    const cells = line.split(',');
    cells[10] = 'True';
    return cells.join(',');
  }),
};
