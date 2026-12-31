import { describe, expect, it } from 'vitest';
import { LiveTranscript, wasReadOut } from './live-transcript.js';

const user = (text: string) => ({ role: 'user' as const, text });
const voice = (text: string) => ({ role: 'assistant' as const, text });
const key = (keys: string) => user(`User's Keypad Entry: ${keys}`);

describe('LiveTranscript', () => {
  it('finds what is new, although the voice spoke in between', () => {
    const call = new LiveTranscript();
    const first = [user('There is a pothole'), voice('One moment.')];
    expect(call.next(first)?.input).toEqual({
      kind: 'speech',
      text: 'There is a pothole',
    });
    expect(call.next(first)).toBeNull();
    const next = call.next([...first, key('1'), voice('Thanks.')]);
    expect(next).toMatchObject({
      number: 2,
      input: { kind: 'keys', keys: '1' },
      voice: 'One moment. Thanks.',
    });
  });

  it('takes words that were added to an earlier message', () => {
    const call = new LiveTranscript();
    call.next([user('A pothole')]);
    expect(call.next([user('A pothole near the bus stand')])?.input).toEqual({
      kind: 'speech',
      text: 'near the bus stand',
    });
  });

  it('never counts an old key again when earlier words are corrected', () => {
    const call = new LiveTranscript();
    call.next([user('A pot hole'), key('1')]);
    expect(call.next([user('A pothole'), key('1')])).toBeNull();
    expect(
      call.next([user('A big pothole'), key('1'), key('2')])?.input,
    ).toEqual({ kind: 'keys', keys: '2' });
  });
});

describe('wasReadOut', () => {
  const text = 'Large pothole near the bus stand';

  it('accepts small changes, but not a short version', () => {
    expect(wasReadOut(text, 'A large pothole near the bus stand, yes?')).toBe(
      true,
    );
    expect(wasReadOut(text, 'One moment. You have a road problem.')).toBe(
      false,
    );
    expect(wasReadOut(text, '')).toBe(false);
  });

  it('works in Marathi', () => {
    const marathi = 'बस स्थानकाजवळ मोठा खड्डा आहे';
    expect(wasReadOut(marathi, `तुमची तक्रार: ${marathi}.`)).toBe(true);
    expect(wasReadOut(marathi, 'रस्त्याची तक्रार.')).toBe(false);
  });
});
