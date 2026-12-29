import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { OtpService } from './otp.service.js';
import { SessionsService } from './sessions.service.js';
import { StaffAuthService } from './staff-auth.service.js';

@Module({
  controllers: [AuthController],
  providers: [OtpService, SessionsService, StaffAuthService],
  exports: [SessionsService, StaffAuthService],
})
export class AuthModule {}
