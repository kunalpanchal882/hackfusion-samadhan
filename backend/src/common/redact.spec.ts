import { redact } from './redact.js';

describe('redact', () => {
  it('removes contact details in English and Devanagari digits', () => {
    expect(redact('Mail a.b@mail.in or +91 98765-43210')).toBe(
      'Mail [email removed] or [number removed]',
    );
    expect(redact('फोन ९८७६५४३२१०')).toBe('फोन [number removed]');
  });

  it('keeps ordinary numbers', () => {
    const text = 'House 42, ward 7, since 2026, 15 homes';
    expect(redact(text)).toBe(text);
  });
});
