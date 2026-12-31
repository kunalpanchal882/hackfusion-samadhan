import type { Turn } from '../domain/caller-input.js';
import { LiveTranscript } from '../domain/live-transcript.js';
import type { Step } from './caller.js';

type Speak = (text: string) => void;

interface Handled {
  key: string;
  since: number;
  before: Step;
  spoken: string;
}

/**
 * The order of one running call. Turns are handled one after another, a repeated request gets the
 * same answer again, and an answer the caller cut off never counts as heard.
 */
export class Line {
  readonly openedAt = Date.now();
  /** Only used with a live voice. */
  readonly transcript = new LiveTranscript();
  /** Our newest answer to a live voice, for when it asks again without news. */
  answer = Promise.resolve('');
  private step: Step = { name: 'talk' };
  private queue = Promise.resolve();
  private received = 0;
  /** What is being handled now. Can hold a typed code, so it stays in memory. */
  private busy: string | null = null;
  private last: Handled | null = null;

  /** `work` returns the next step and never throws, or the call would stop answering. */
  take(
    turn: Turn,
    speak: Speak,
    work: (step: Step, speak: Speak) => Promise<Step>,
  ): Promise<void> {
    const key = `${turn.number}:${JSON.stringify(turn.input)}`;
    // A live voice sends only what is new. Skipping it would lose words or digits.
    const repeats = turn.voice === undefined;
    const interrupts = this.busy !== null && this.busy !== key;
    const order = ++this.received;
    this.queue = this.queue.then(async () => {
      // The caller went on speaking. The newer request holds everything of this one.
      if (repeats && order < this.received) return;
      if (this.last?.key === key) return speak(this.last.spoken);
      if (interrupts || this.last?.since === turn.since)
        this.forgetAnswer(repeats);
      const before = this.step;
      let spoken = '';
      this.busy = key;
      this.step = await work(before, (text) => {
        spoken += text;
        speak(text);
      });
      this.busy = null;
      this.last = { key, since: turn.since, before, spoken };
    });
    return this.queue;
  }

  /** Nobody can confirm a summary or an offer they did not hear to the end. */
  private forgetAnswer(repeats: boolean) {
    const { step, last } = this;
    if (step.name === 'review' || step.name === 'whatsapp') {
      this.step = { name: 'talk' };
    } else if (!repeats) {
      return;
    } else if (step.name === 'number') {
      const before = last?.before.name === 'number' ? last.before : null;
      this.step = { ...step, typed: before?.typed ?? '' };
    } else if (step.name === 'code') {
      // The new request repeats the digits of the last one.
      const before = last?.before.name === 'code' ? last.before : null;
      const typed =
        before?.challengeId === step.challengeId ? before.typed : '';
      this.step = { ...step, typed };
    }
  }
}
