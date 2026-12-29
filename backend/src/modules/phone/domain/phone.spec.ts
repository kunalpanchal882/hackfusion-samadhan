import { endStatus } from './call-end.js';
import { readAnswer, readTurn, readYesNo } from './caller-input.js';
import { spell } from './speech.js';

const user = (content: string) => ({ role: 'user', content });
const assistant = (content: string) => ({ role: 'assistant', content });

describe('readTurn', () => {
  it('takes everything said since our last answer', () => {
    expect(
      readTurn([
        assistant('Hello'),
        user('No water'),
        assistant('Where?'),
        user('In Vazirabad'),
        user('near the temple'),
      ]),
    ).toEqual({
      number: 3,
      since: 2,
      input: { kind: 'speech', text: 'In Vazirabad near the temple' },
    });
  });

  it('keeps typed keys apart from speech', () => {
    expect(
      readTurn([user("my code is User's Keypad Entry: 0412"), assistant('x')]),
    ).toBeNull();
    expect(
      readTurn([
        assistant('Type the code'),
        user("wait User's Keypad Entry: 0412"),
        user("User's Keypad Entry: 95"),
      ])?.input,
    ).toEqual({ kind: 'keys', keys: '041295' });
  });
});

it('confirms only with a clear yes or no', () => {
  expect(readYesNo('Yes.')).toBe('yes');
  expect(readYesNo('हो, पाठवा')).toBe('yes');
  expect(readYesNo('नको')).toBe('no');
  expect(readYesNo('Yes but the street is wrong')).toBeNull();
  expect(readAnswer({ kind: 'speech', text: 'हाँ' })).toBe('1');
  expect(readAnswer({ kind: 'keys', keys: '4' })).toBe('4');
});

it('spells a reference sign by sign', () => {
  expect(spell('SAM-2026-000123')).toBe('S A M, 2 0 2 6, 0 0 0 1 2 3');
});

it('tells how a call ended', () => {
  expect(endStatus('customer-ended-call')).toBe('COMPLETED');
  expect(endStatus('silence-timed-out')).toBe('DISCONNECTED');
  expect(endStatus('call.in-progress.error-vapifault-x')).toBe('FAILED');
});
