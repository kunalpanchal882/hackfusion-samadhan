import { Module } from '@nestjs/common';
import { AuthController } from './controllers/auth.controller.js';
import { ProfileController } from './controllers/profile.controller.js';
import { CitizenEmailService } from './services/citizen-email.service.js';
import { OtpService } from './services/otp.service.js';
import { ProfileService } from './services/profile.service.js';
import { SessionsService } from './services/sessions.service.js';
import { StaffAuthService } from './services/staff-auth.service.js';

@Module({
  controllers: [AuthController, ProfileController],
  providers: [
    CitizenEmailService,
    OtpService,
    ProfileService,
    SessionsService,
    StaffAuthService,
  ],
  exports: [OtpService, SessionsService, StaffAuthService],
})
export class AuthModule {}
