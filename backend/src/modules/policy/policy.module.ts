import { Module } from '@nestjs/common';
import { PolicyController } from './controllers/policy.controller.js';
import { PolicyImportService } from './services/policy-import.service.js';
import { PolicyRolloutService } from './services/policy-rollout.service.js';
import { PolicyService } from './services/policy.service.js';

@Module({
  controllers: [PolicyController],
  providers: [PolicyService, PolicyImportService, PolicyRolloutService],
  exports: [PolicyService],
})
export class PolicyModule {}
