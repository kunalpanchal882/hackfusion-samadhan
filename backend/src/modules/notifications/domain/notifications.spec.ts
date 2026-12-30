import { MESSAGES } from '../../../constants/notifications/topics.js';
import { channelsFor, type Recipient } from './channels.js';
import { maskDestination, render } from './render.js';
import { nextAttempt } from './retry.js';
import { toSms, type Update } from './update-content.js';

const citizen: Recipient = {
  role: 'CITIZEN',
  selected: ['WHATSAPP', 'SMS'],
  hasVerifiedEmail: false,
  hasVerifiedPhone: true,
};

const important = { staffEmail: true, important: true };
const minor = { staffEmail: false, important: false };

describe('channelsFor', () => {
  it('sends minor updates only where they are free', () => {
    expect(channelsFor(citizen, minor, undefined)).toEqual(['WHATSAPP']);
    expect(channelsFor(citizen, minor, 'sms')).toEqual([]);
  });

  it('uses the citizen’s own choice, and nothing without one', () => {
    expect(channelsFor(citizen, important, undefined)).toEqual(['WHATSAPP', 'SMS']);
    expect(channelsFor({ ...citizen, selected: [] }, important, undefined)).toEqual(
      [],
    );
  });

  it('lets the reply channel of one complaint replace it', () => {
    expect(channelsFor(citizen, important, 'portal')).toEqual([]);
    expect(channelsFor(citizen, important, 'sms')).toEqual(['SMS']);
    // Never sends to an address nobody confirmed.
    expect(channelsFor(citizen, important, 'email')).toEqual([]);
  });

  it('emails staff only for topics that need it', () => {
    const officer = { ...citizen, role: 'OFFICER', hasVerifiedEmail: true };
    expect(channelsFor(officer, important, 'sms')).toEqual(['EMAIL']);
    expect(channelsFor(officer, minor, undefined)).toEqual([]);
  });
});

describe('messages', () => {
  const all = Object.entries(MESSAGES).flatMap(([topic, languages]) =>
    Object.values(languages).map((message) => ({ topic, ...message })),
  );

  it('uses only placeholders that can be filled', () => {
    const values = { ref: 'R', department: 'D', dueDate: 'X', taluka: 'T' };
    for (const { title, body } of all) {
      expect(render(`${title} ${body}`, values)).not.toMatch(/[{}–]/);
    }
  });

  it('uses the same placeholders in every language', () => {
    const names = (body: string) => (body.match(/\{\{\w+\}\}/g) ?? []).sort();
    for (const { EN, HI, MR } of Object.values(MESSAGES)) {
      expect(names(HI.body)).toEqual(names(EN.body));
      expect(names(MR.body)).toEqual(names(EN.body));
    }
  });

  it('hides most of a destination and missing values', () => {
    expect(maskDestination('+919876543210')).toBe('••••3210');
    expect(maskDestination('ramesh@mail.in')).toBe('r•••@mail.in');
    expect(render('Case {{ref}}', {})).toBe('Case –');
  });
});

describe('toSms', () => {
  const update: Update = {
    language: 'EN',
    forStaff: false,
    tone: 'info',
    title: 'T',
    body: 'Is it fixed?',
    next: null,
    facts: [],
    link: 'https://samadhan.example/complaints/1',
    linkNeeded: true,
    aboutCase: true,
    replyHint: null,
  };

  it('adds a link only when the reader must answer and can open it', () => {
    expect(toSms(update)).toBe(
      'Samadhan: Is it fixed?\nhttps://samadhan.example/complaints/1',
    );
    const plain = 'Samadhan: Is it fixed?';
    expect(toSms({ ...update, linkNeeded: false })).toBe(plain);
    expect(toSms({ ...update, link: 'http://localhost:3000/x' })).toBe(plain);
  });
});

describe('nextAttempt', () => {
  it('waits longer each time, then stops', () => {
    const now = new Date(0);
    const waits = [1, 2, 3, 4, 5].map((n) => nextAttempt(n, now)?.getTime());
    expect(waits).toEqual([30_000, 120_000, 600_000, 3_600_000, undefined]);
  });
});
