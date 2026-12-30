import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PolicyImportResult, SuppliedVersion } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import { PolicyImportService } from './policy-import.service.js';

const FOLDER = join(
  import.meta.dirname,
  '../../../../prisma/data/policy-updates',
);

/** The versions that come with the project, so an admin can activate one without choosing files. */
@Injectable()
export class SuppliedPoliciesService {
  constructor(private readonly imports: PolicyImportService) {}

  /** Passes the same checks as files that a person uploads. */
  async activate(
    version: SuppliedVersion,
    adminId: string,
  ): Promise<PolicyImportResult> {
    const read = (name: string) =>
      readFile(join(FOLDER, version, name), 'utf8');
    const [departments, categories, localRules, fields] = await Promise.all([
      read('department_directory.csv'),
      read('grievance_category_master.csv'),
      read('local_rules.csv'),
      read('fields.csv'),
    ]);
    return this.imports.import(
      version,
      {
        'department_directory.csv': departments,
        'grievance_category_master.csv': categories,
        'local_rules.csv': localRules,
        'fields.csv': fields,
      },
      adminId,
    );
  }
}
