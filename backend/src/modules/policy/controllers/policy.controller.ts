import {
  type BrokenPolicy,
  brokenPolicySchema,
  type EvaluatePolicyQuery,
  evaluatePolicySchema,
  importPolicySchema,
  type ImportPolicyInput,
  type SuppliedVersion,
  suppliedVersionSchema,
} from '@hackfusion/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  type Actor,
  CurrentActor,
  Public,
  Roles,
} from '../../auth/decorators/actor.js';
import { PolicyImportService } from '../services/policy-import.service.js';
import { PolicyService } from '../services/policy.service.js';
import { SuppliedPoliciesService } from '../services/supplied-policies.service.js';

@Controller()
export class PolicyController {
  constructor(
    private readonly policy: PolicyService,
    private readonly imports: PolicyImportService,
    private readonly supplied: SuppliedPoliciesService,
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

  @Roles('ADMIN')
  @HttpCode(200)
  @Post('admin/policies/:version/activate')
  activate(
    @CurrentActor() actor: Actor,
    @Param('version', { schema: suppliedVersionSchema })
    version: SuppliedVersion,
  ) {
    return this.supplied.activate(version, actor.userId);
  }

  @Roles('ADMIN')
  @HttpCode(200)
  @Post('admin/policies/broken-v3/:mistake')
  tryBroken(
    @CurrentActor() actor: Actor,
    @Param('mistake', { schema: brokenPolicySchema }) mistake: BrokenPolicy,
  ) {
    return this.supplied.tryBroken(mistake, actor.userId);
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
