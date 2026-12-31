import { uploadSchema } from '@hackfusion/shared';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Res,
  StreamableFile,
  UseInterceptors,
  UploadedFile as Uploaded,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { z } from 'zod';
import { MAX_UPLOAD_BYTES } from '../../../constants/cases.js';
import { AllowGuest } from '../../auth/decorators/actor.js';
import { CurrentViewer, type Viewer } from '../decorators/viewer.js';
import {
  AttachmentsService,
  type UploadedFile,
} from '../services/attachments.service.js';

@Controller()
export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  @AllowGuest()
  @Post('grievances/:id/attachments')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  upload(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Body({ schema: uploadSchema }) body: z.output<typeof uploadSchema>,
    @Uploaded() file: UploadedFile | undefined,
  ) {
    return this.attachments.add(viewer, id, body, file);
  }

  @AllowGuest()
  @HttpCode(204)
  @Delete('attachments/:id')
  remove(@CurrentViewer() viewer: Viewer, @Param('id') id: string) {
    return this.attachments.remove(viewer, id);
  }

  @AllowGuest()
  @Get('attachments/:id/content')
  async download(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const file = await this.attachments.open(viewer, id);
    response.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "sandbox; default-src 'none'",
    });
    return new StreamableFile(file.content, {
      type: file.mimeType,
      length: file.sizeBytes,
      disposition: file.mimeType.startsWith('image/') ? 'inline' : 'attachment',
    });
  }

  // Signed-in citizens.
}
