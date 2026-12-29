import {
  type EvaluatePolicyQuery,
  evaluatePolicySchema,
  importPolicySchema,
  type ImportPolicyInput,
} from '@hackfusion/shared';
import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import {
  type Actor,
  CurrentActor,
  Public,
  Roles,
} from '../../auth/decorators/actor.js';
import { PolicyImportService } from '../services/policy-import.service.js';
import { PolicyService } from '../services/policy.service.js';

@Controller()
export class PolicyController {
  constructor(
    private readonly policy: PolicyService,
    private readonly imports: PolicyImportService,
  ) {}

  @Roles('ADMIN')
  @Get('admin/policies')
  log() {
    return this.policy.log();
  }

  @Roles('ADMIN')
  @HttpCode(200)
  @Post('admin/policies')
  import(
    @CurrentActor() actor: Actor,
    @Body({ schema: importPolicySchema }) { version, files }: ImportPolicyInput,
  ) {
    return this.imports.import(version, files, actor.userId);
  }

  /** The current rule for a category and taluka. Guests need the questions for the form. */
  @Public()
  @Get('policies/evaluate')
  evaluate(
    @Query({ schema: evaluatePolicySchema }) query: EvaluatePolicyQuery,
  ) {
    return this.policy.evaluate(query);
  }
}
