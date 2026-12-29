import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DeliveriesController } from './controllers/deliveries.controller.js';
import { NotificationsController } from './controllers/notifications.controller.js';
import { PreferencesController } from './controllers/preferences.controller.js';
import { DeliveryAdminService } from './services/delivery-admin.service.js';
import { DeliveryService } from './services/delivery.service.js';
import { DispatchService } from './services/dispatch.service.js';
import { InboxService } from './services/inbox.service.js';
import { LiveUpdatesService } from './services/live-updates.service.js';
import { NotificationWorkerService } from './services/notification-worker.service.js';
import { PreferencesService } from './services/preferences.service.js';
import { RecipientsService } from './services/recipients.service.js';
import { TemplatesService } from './services/templates.service.js';

@Module({
  imports: [AuthModule],
  controllers: [
    NotificationsController,
    PreferencesController,
    DeliveriesController,
  ],
  providers: [
    DeliveryAdminService,
    DeliveryService,
    DispatchService,
    InboxService,
    LiveUpdatesService,
    NotificationWorkerService,
    PreferencesService,
    RecipientsService,
    TemplatesService,
  ],
  exports: [PreferencesService],
})
export class NotificationsModule {}
