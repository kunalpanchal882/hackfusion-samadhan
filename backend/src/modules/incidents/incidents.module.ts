import { Module } from '@nestjs/common';
import { CasesModule } from '../cases/cases.module.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { IncidentsController } from './controllers/incidents.controller.js';
import { GroupFinishService } from './services/group-finish.service.js';
import { IncidentsService } from './services/incidents.service.js';

@Module({
  imports: [CasesModule, TasksModule],
  controllers: [IncidentsController],
  providers: [GroupFinishService, IncidentsService],
})
export class IncidentsModule {}
