import { ChatLimit } from './chat-limit.js';
import { fill } from '../../../common/fill.js';
import { guessLanguage } from '../../../common/language.js';
import { readChoice, readCommand } from './commands.js';
import { matchAnswer, type Waiting } from './waiting.js';

describe('readCommand', () => {
  it('understands the words in three languages', () => {
    expect(readCommand(' Stop. ')).toEqual({ name: 'stop' });
    expect(readCommand('नमस्कार')).toEqual({ name: 'help' });
    expect(readCommand('Status SAM-2026-000123')).toEqual({ name: 'status' });
    expect(readCommand('मराठी')).toEqual({ name: 'language', language: 'MR' });
  });

  it('leaves complaints that contain a command word alone', () => {
    expect(readCommand('Stop the leak near the school')).toBeNull();
    expect(readCommand('मदद चाहिए, पानी नहीं आ रहा')).toBeNull();
  });
});

describe('readChoice', () => {
  it('reads Latin and Devanagari digits, and nothing longer', () => {
    expect([readChoice('1'), readChoice(' २ '), readChoice('3.')]).toEqual([
      1, 2, 3,
    ]);
    expect([readChoice('4'), readChoice('12'), readChoice('1 km')]).toEqual([
      null,
      null,
      null,
    ]);
  });
});

it('guesses the language from the script and common words', () => {
  expect(guessLanguage('No water for two days')).toBe('EN');
  expect(guessLanguage('दो दिन से पानी नहीं आ रहा')).toBe('HI');
  expect(guessLanguage('दोन दिवस पाणी आले नाही')).toBe('MR');
  expect(guessLanguage(null)).toBe('EN');
});

describe('matchAnswer', () => {
  const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 10, minute));
  const review: Waiting = {
    kind: 'review',
    messageKey: 'a',
    sentAt: at(5),
    grievanceId: 'g1',
    requestId: 'r1',
    draftVersion: 1,
  };
  const question: Waiting = {
    kind: 'resolution',
    messageKey: 'b',
    sentAt: at(6),
    grievanceId: 'g2',
    resolutionId: 's1',
    reference: 'SAM-2026-000001',
  };

  it('takes the only question that is newer than the assistant', () => {
    expect(matchAnswer([review], null, at(4))).toBe(review);
    expect(matchAnswer([review], null, null)).toBe(review);
  });

  it('gives the number to the assistant when it asked last', () => {
    expect(matchAnswer([review], null, at(7))).toBeNull();
  });

  it('does not guess between two complaints, but follows a quote', () => {
    expect(matchAnswer([review, question], null, null)).toBe('unclear');
    expect(matchAnswer([review, question], 'b', at(9))).toBe(question);
    expect(matchAnswer([review], 'other', null)).toBeNull();
  });

  it('treats a question and its reminder as one', () => {
    const reminder = { ...question, messageKey: 'c', sentAt: at(8) };
    expect(matchAnswer([reminder, question], null, null)).toBe(reminder);
  });
});

it('limits one chat, says so once, and recovers', () => {
  const limit = new ChatLimit(2, 1000);
  const at = (now: number, chat = 'a') => limit.check(chat, now);
  expect([at(0), at(1), at(2), at(3)]).toEqual([
    'ok',
    'ok',
    'notify',
    'ignore',
  ]);
  expect(at(3, 'b')).toBe('ok');
  expect(at(1500)).toBe('ok');
});

it('fills only known names and keeps the citizen’s own text as it is', () => {
  expect(fill('{{summary}} {{x}}', { summary: 'a {{link}} $& b' })).toBe(
    'a {{link}} $& b –',
  );
});
