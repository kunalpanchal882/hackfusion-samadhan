import {
  PHONE_TEXT,
  type PhoneText,
} from '../../../constants/phone-messages.js';
import { fill } from '../../../common/fill.js';
import type { Call } from './call-records.service.js';

export interface DraftVersion {
  draftId: string;
  draftVersion: number;
}

/** The caller said yes to exactly this version, in this message. */
export interface Confirmed extends DraftVersion {
  messageId: string;
}

/** What the next key or word means. Kept in memory: after a restart the caller simply goes on talking. */
export type Step =
  | { name: 'talk' }
  /** `heardFrom` is where the live voice was when it got the summary. */
  | ({ name: 'review'; heardFrom: number } & DraftVersion)
  /** The caller ID is hidden, so they type their mobile number. */
  | {
      name: 'number';
      typed: string;
      send: Confirmed | null;
      registered: boolean;
    }
  | {
      name: 'code';
      phone: string;
      challengeId: string;
      typed: string;
      failures: number;
      /** Already confirmed. Sent as soon as the phone is checked. */
      send: Confirmed | null;
      /** A very urgent complaint is already in. The code only brings updates. */
      registered: boolean;
    }
  | { name: 'whatsapp'; wants: 'updates' | 'continue' };

/** One turn of one call: who speaks, where they are, and how to answer. */
export class Caller {
  constructor(
    public call: Call,
    public step: Step,
    /** Identifies this turn, for saving it once. */
    readonly turnId: string,
    private readonly speak: (text: string) => void,
    /** What a live voice said so far, in its own words. Null when our text is spoken as it is. */
    readonly voice: string | null = null,
  ) {}

  get language() {
    return this.call.language ?? 'MR';
  }

  say(name: keyof PhoneText, values: Record<string, string> = {}) {
    this.speak(`${fill(PHONE_TEXT[this.language][name], values)} `);
  }

  /** Text of the assistant, as it is written. */
  stream(text: string) {
    this.speak(text);
  }
}
