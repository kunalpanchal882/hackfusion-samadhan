import { Controller, Delete, Get, Post } from '@nestjs/common';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { LinkService } from '../services/link.service.js';

@Roles('ADMIN')
@Controller('admin/whatsapp')
export class WhatsAppAdminController {
  constructor(private readonly link: LinkService) {}

  @Get()
  status() {
    return this.link.status();
  }

  @Post('link')
  start(@CurrentActor() actor: Actor) {
    return this.link.link(actor);
  }

  @Delete('link')
  remove(@CurrentActor() actor: Actor) {
    return this.link.unlink(actor);
  }
}
