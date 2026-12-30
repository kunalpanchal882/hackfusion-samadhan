import {
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  MAX_CODE_FAILURES,
  MOBILE_LENGTH,
  OTP_LENGTH,
} from '../../../constants/phone.js';
import { indianMobile } from '../../../common/mobile.js';
import { OtpService } from '../../auth/services/otp.service.js';
import type { CallerInput } from '../domain/caller-input.js';
import type { Caller, Confirmed } from './caller.js';

/**
 * The private step that proves the caller has the phone. The code is typed, checked here and
 * forgotten. It is never saved and never reaches the assistant.
 */
@Injectable()
export class PhoneCheckService {
  constructor(private readonly otp: OtpService) {}

  async start(caller: Caller, send: Confirmed | null): Promise<void> {
    const { phone } = caller.call;
    if (phone) return this.sendCode(caller, phone, send);
    caller.step = { name: 'number', typed: '', send };
    caller.say('askNumber');
  }

  /** Takes the mobile number of someone who hides their caller ID. */
  async takeNumber(caller: Caller, input: CallerInput): Promise<void> {
    const { step } = caller;
    if (step.name !== 'number') return;
    if (input.kind === 'speech') return caller.say('numberOnKeypad');
    if (input.keys === '0' && !step.typed) {
      caller.step = { name: 'talk' };
      return caller.say('codeStopped');
    }
    const typed = `${step.typed}${input.keys.replace(/\D/g, '')}`;
    if (typed.length < MOBILE_LENGTH) {
      caller.step = { ...step, typed };
      return caller.say('codeMore');
    }
    const phone = indianMobile(typed);
    if (phone) return this.sendCode(caller, phone, step.send);
    caller.step = { ...step, typed: '' };
    caller.say('numberUnclear');
  }

  private async sendCode(
    caller: Caller,
    phone: string,
    send: Confirmed | null,
  ): Promise<void> {
    caller.step = { name: 'talk' };
    try {
      const { challengeId } = await this.otp.request(
        { phone, language: caller.language },
        'CALL_VERIFICATION',
      );
      caller.step = {
        name: 'code',
        phone,
        challengeId,
        typed: '',
        failures: 0,
        send,
      };
      caller.say('codeSent', { end: phone.slice(-4).split('').join(' ') });
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      caller.say('codeNotSent');
    }
  }

  /** True once the phone is checked. `caller.call` then belongs to the citizen. */
  async check(caller: Caller, input: CallerInput): Promise<boolean> {
    const { step, call } = caller;
    if (step.name !== 'code') return false;
    if (input.kind === 'speech') {
      caller.say('codeOnKeypad');
      return false;
    }
    if (input.keys === '0' && !step.typed) {
      caller.step = { name: 'talk' };
      caller.say('codeStopped');
      return false;
    }
    // People look at the SMS between digits, so an entry can arrive in parts.
    const typed = `${step.typed}${input.keys.replace(/\D/g, '')}`;
    if (typed.length < OTP_LENGTH) {
      caller.step = { ...step, typed };
      caller.say('codeMore');
      return false;
    }
    try {
      const user = await this.otp.verifyConversation(
        {
          challengeId: step.challengeId,
          phone: step.phone,
          // Someone who starts again types the whole code a second time.
          code: typed.slice(-OTP_LENGTH),
          language: caller.language,
        },
        'CALL_VERIFICATION',
        call.conversationId,
      );
      caller.call = {
        ...call,
        viewer: {
          actor: {
            userId: user.id,
            sessionId: 'phone',
            role: user.role,
            departmentId: null,
          },
        },
      };
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) throw error;
      this.countFailure(caller, step);
      return false;
    }
    caller.step = { name: 'talk' };
    caller.say('verified');
    return true;
  }

  private countFailure(
    caller: Caller,
    step: Extract<Caller['step'], { name: 'code' }>,
  ) {
    const failures = step.failures + 1;
    if (failures >= MAX_CODE_FAILURES) {
      caller.step = { name: 'talk' };
      caller.say('codeFailed');
      return;
    }
    caller.step = { ...step, typed: '', failures };
    caller.say('codeWrong');
  }
}
