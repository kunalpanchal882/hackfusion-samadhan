import {
  type EvaluatePolicyQuery,
  evaluatePolicySchema,
  importPolicySchema,
  type ImportPolicyInput,
} from '@hackfusion/shared';
import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { type Actor, CurrentActor, Roles } from '../auth/actor.js';
import { PolicyService } from './policy.service.js';

@Controller()
export class PolicyController {
  constructor(private readonly policy: PolicyService) {}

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
    return this.policy.import(version, files, actor.userId);
  }

  /** The current rule for a category and taluka. Any signed-in user may ask. */
  @Get('policies/evaluate')
  evaluate(
    @Query({ schema: evaluatePolicySchema }) query: EvaluatePolicyQuery,
  ) {
    return this.policy.evaluate(query);
  }
}
