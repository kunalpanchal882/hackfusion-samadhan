import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type {
  BrokenPolicy,
  PolicyFiles,
  PolicyImportResult,
  SuppliedVersion,
} from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import { PolicyImportService } from './policy-import.service.js';

const FOLDER = join(
  import.meta.dirname,
  '../../../../prisma/data/policy-updates',
);
const read = (...path: string[]) => readFile(join(FOLDER, ...path), 'utf8');

/** The versions that come with the project, so an admin can activate one without choosing files. */
@Injectable()
export class SuppliedPoliciesService {
  constructor(private readonly imports: PolicyImportService) {}

  /** Passes the same checks as files that a person uploads. */
  async activate(
    version: SuppliedVersion,
    adminId: string,
  ): Promise<PolicyImportResult> {
    return this.imports.import(version, await filesOf(version), adminId);
  }

  /** V3 with the category file that has this mistake. The normal checks must refuse it. */
  async tryBroken(
    mistake: BrokenPolicy,
    adminId: string,
  ): Promise<PolicyImportResult> {
    const files = {
      ...(await filesOf('V3')),
      'grievance_category_master.csv': await read(
        'invalid_V3',
        `${mistake}.csv`,
      ),
    };
    return this.imports.import('V3', files, adminId);
  }
}

async function filesOf(version: SuppliedVersion): Promise<PolicyFiles> {
  const [departments, categories, localRules, fields] = await Promise.all([
    read(version, 'department_directory.csv'),
    read(version, 'grievance_category_master.csv'),
    read(version, 'local_rules.csv'),
    read(version, 'fields.csv'),
  ]);
  return {
    'department_directory.csv': departments,
    'grievance_category_master.csv': categories,
    'local_rules.csv': localRules,
    'fields.csv': fields,
  };
}
