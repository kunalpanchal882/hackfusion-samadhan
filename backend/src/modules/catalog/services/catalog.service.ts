import type {
  Category,
  CategorySettings,
  Department,
  setThresholdSchema,
} from '@hackfusion/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import type { GrievanceCategory } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';

/** Departments and categories. Policy rules change only through a policy version. */
@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  departments(): Promise<Department[]> {
    return this.prisma.department.findMany({
      select: { id: true, name: true, serviceScope: true },
      orderBy: { id: 'asc' },
    });
  }

  async talukas(): Promise<string[]> {
    const rows = await this.prisma.department.findMany({
      select: { jurisdictionMapping: true },
    });
    return [...new Set(rows.flatMap((row) => row.jurisdictionMapping))].sort();
  }

  categories(): Promise<Category[]> {
    return this.prisma.grievanceCategory.findMany({
      where: { active: true },
      select: { id: true, category: true, subcategory: true },
      orderBy: { id: 'asc' },
    });
  }

  async settings(): Promise<CategorySettings[]> {
    const items = await this.prisma.grievanceCategory.findMany({
      orderBy: { id: 'asc' },
    });
    return items.map(toSettings);
  }

  /** The confidence an automatic answer needs. The policy files have no such value. */
  async setThreshold(
    actor: Actor,
    id: string,
    { confidenceThreshold }: z.output<typeof setThresholdSchema>,
  ): Promise<CategorySettings> {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.grievanceCategory.findUnique({ where: { id } });
      if (!before) throw new NotFoundException('Category not found');
      const updated = await tx.grievanceCategory.update({
        where: { id },
        data: { confidenceThreshold },
      });
      await tx.auditLog.create({
        data: {
          actor: 'HUMAN_OFFICER',
          userId: actor.userId,
          action: 'THRESHOLD_CHANGED',
          entityType: 'GrievanceCategory',
          entityId: id,
          summary: `Confidence limit ${before.confidenceThreshold ?? 'none'} to ${confidenceThreshold ?? 'none'}`,
        },
      });
      return toSettings(updated);
    });
  }
}

const toSettings = (item: GrievanceCategory): CategorySettings => ({
  id: item.id,
  category: item.category,
  subcategory: item.subcategory,
  departmentId: item.responsibleDepartmentId,
  slaDays: item.slaDays,
  sensitive: item.sensitive,
  identityHiding: item.identityHiding,
  defaultPriority: item.defaultPriority,
  autoResolutionAllowed: item.autoResolutionAllowed,
  confidenceThreshold: item.confidenceThreshold,
  active: item.active,
});
