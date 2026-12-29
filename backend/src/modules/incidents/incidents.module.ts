import { Module } from '@nestjs/common';
import { IncidentsController } from './controllers/incidents.controller.js';
import { IncidentsService } from './services/incidents.service.js';

@Module({ controllers: [IncidentsController], providers: [IncidentsService] })
export class IncidentsModule {}
