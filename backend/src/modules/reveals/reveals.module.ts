import { Module } from '@nestjs/common';
import { RevealDemoController } from './controllers/reveal-demo.controller.js';
import { RevealsController } from './controllers/reveals.controller.js';
import { RevealClosingService } from './services/reveal-closing.service.js';
import { RevealDemoService } from './services/reveal-demo.service.js';
import { RevealRequestsService } from './services/reveal-requests.service.js';
import { RevealVotesService } from './services/reveal-votes.service.js';

@Module({
  controllers: [RevealsController, RevealDemoController],
  providers: [
    RevealClosingService,
    RevealDemoService,
    RevealRequestsService,
    RevealVotesService,
  ],
  exports: [RevealClosingService],
})
export class RevealsModule {}
