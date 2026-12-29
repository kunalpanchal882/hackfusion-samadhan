import { type WAMessage, proto } from 'baileys';
import { readInbound, toChatId } from './inbound-message.js';

const NOW = Date.UTC(2026, 11, 30, 10);
const read = (
  key: Partial<WAMessage['key']>,
  message: proto.IMessage,
  ageMs = 0,
) =>
  readInbound(
    {
      key: { id: 'M1', remoteJid: '919200000001@s.whatsapp.net', ...key },
      messageTimestamp: (NOW - ageMs) / 1000,
      message,
    } as WAMessage,
    () => Promise.resolve(Buffer.from('x')),
    NOW,
  );

describe('readInbound', () => {
  it('reads a text and the message it answers', () => {
    expect(
      read(
        {},
        {
          extendedTextMessage: {
            text: ' 1 ',
            contextInfo: { stanzaId: 'OURS' },
          },
        },
      ),
    ).toMatchObject({
      id: 'M1',
      chatId: '919200000001@s.whatsapp.net',
      phone: '+919200000001',
      text: '1',
      quotedId: 'OURS',
    });
  });

  it('finds the number behind a hidden ID, or leaves it empty', () => {
    const hidden = { remoteJid: '55@lid' };
    const hello = { conversation: 'hello' };
    expect(
      read({ ...hidden, remoteJidAlt: '919200000001:4@s.whatsapp.net' }, hello),
    ).toMatchObject({ chatId: '55@lid', phone: '+919200000001' });
    expect(read(hidden, hello)).toMatchObject({ phone: null });
  });

  it('reads a voice note and a photo with a caption', () => {
    expect(
      read({}, { audioMessage: { ptt: true, fileLength: 900 } })?.file,
    ).toMatchObject({ voiceNote: true, sizeBytes: 900 });
    expect(
      read({}, { imageMessage: { caption: 'Broken pipe' } }),
    ).toMatchObject({ text: 'Broken pipe', file: { voiceNote: false } });
  });

  it('ignores our own, group and old messages', () => {
    const text = { conversation: 'hello' };
    expect(read({ fromMe: true }, text)).toBeNull();
    expect(read({ remoteJid: '123@g.us' }, text)).toBeNull();
    expect(read({ remoteJid: 'status@broadcast' }, text)).toBeNull();
    expect(read({}, text, 13 * 3_600_000)).toBeNull();
  });
});

it('turns a phone number into a chat, and keeps a chat', () => {
  expect(toChatId('+91 92000 00001')).toBe('919200000001@s.whatsapp.net');
  expect(toChatId('55@lid')).toBe('55@lid');
});
