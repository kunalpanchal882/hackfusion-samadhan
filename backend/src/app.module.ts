import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { UsersModule } from './modules/users/users.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { AuthGuard } from './modules/auth/guards/auth.guard.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { AgentModule } from './modules/agent/agent.module.js';
import { CasesModule } from './modules/cases/cases.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { HotspotsModule } from './modules/hotspots/hotspots.module.js';
import { IncidentsModule } from './modules/incidents/incidents.module.js';
import { InsightsModule } from './modules/insights/insights.module.js';
import { ClockModule } from './modules/clock/clock.module.js';
import { CommonModule } from './common/common.module.js';
import { ConfigModule } from './config/config.module.js';
import { DEFAULT_THROTTLE } from './constants/auth.js';
import { HttpThrottlerGuard } from './common/http-throttler.guard.js';
import { AiModule } from './integrations/ai/ai.module.js';
import { MessagingModule } from './integrations/messaging.module.js';
import { McpServerModule } from './modules/mcp/mcp-server.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PhoneModule } from './modules/phone/phone.module.js';
import { PolicyModule } from './modules/policy/policy.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { WhatsAppModule } from './modules/whatsapp/whatsapp.module.js';
import { TasksModule } from './modules/tasks/tasks.module.js';

@Module({
  imports: [
    ConfigModule,
    CommonModule,
    PrismaModule,
    MessagingModule,
    ThrottlerModule.forRoot([DEFAULT_THROTTLE]),
    ScheduleModule.forRoot(),
    AuthModule,
    UsersModule,
    ClockModule,
    PolicyModule,
    TasksModule,
    CasesModule,
    AgentModule,
    McpServerModule,
    AiModule,
    HealthModule,
    NotificationsModule,
    CatalogModule,
    HotspotsModule,
    IncidentsModule,
    InsightsModule,
    WhatsAppModule,
    PhoneModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: HttpThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
