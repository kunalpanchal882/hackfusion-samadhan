import {
  extractMessageContent,
  getMessageAddonKind,
  isLidUser,
  isPnUser,
  isRealMessage,
  jidDecode,
  jidNormalizedUser,
  type WAMessage,
} from 'baileys';
import type { InboundWhatsApp, WhatsAppFile } from './whatsapp.sender.js';

/** After an outage WhatsApp hands over what waited. Older messages are history, not requests. */
const MAX_AGE_MS = 12 * 3_600_000;

/** Null for anything that is not a recent private message from a person. */
export function readInbound(
  message: WAMessage,
  download: () => Promise<Buffer>,
  now = Date.now(),
): InboundWhatsApp | null {
  const { key } = message;
  const chat = key.remoteJid;
  if (!chat || !key.id || key.fromMe) return null;
  if (!isPnUser(chat) && !isLidUser(chat)) return null;
  if (!isRealMessage(message) || getMessageAddonKind(message.message)) {
    return null;
  }
  if (now - Number(message.messageTimestamp ?? 0) * 1000 > MAX_AGE_MS) {
    return null;
  }
  const content = extractMessageContent(message.message);
  if (!content) return null;

  const media =
    content.imageMessage ??
    content.videoMessage ??
    content.documentMessage ??
    content.audioMessage ??
    null;
  const pin = content.locationMessage ?? content.liveLocationMessage;
  const file: WhatsAppFile | null = media && {
    name: content.documentMessage?.fileName ?? 'whatsapp',
    voiceNote: content.audioMessage?.ptt === true,
    sizeBytes: Number(media.fileLength ?? 0),
    download,
  };
  const context = (content.extendedTextMessage ?? media ?? pin)?.contextInfo;
  return {
    id: key.id,
    chatId: jidNormalizedUser(chat),
    phone: phoneOf(chat, key.remoteJidAlt),
    text:
      (
        content.conversation ??
        content.extendedTextMessage?.text ??
        content.imageMessage?.caption ??
        content.videoMessage?.caption ??
        content.documentMessage?.caption
      )?.trim() || null,
    quotedId: context?.stanzaId ?? null,
    location:
      pin?.degreesLatitude != null && pin.degreesLongitude != null
        ? {
            latitude: pin.degreesLatitude,
            longitude: pin.degreesLongitude,
            name: content.locationMessage?.name || null,
          }
        : null,
    file,
  };
}

function phoneOf(...ids: (string | null | undefined)[]): string | null {
  const id = ids.find((value) => value && isPnUser(value));
  const user = id && jidDecode(id)?.user;
  return user ? `+${user}` : null;
}

export const toChatId = (to: string): string =>
  to.includes('@') ? to : `${to.replace(/\D/g, '')}@s.whatsapp.net`;
