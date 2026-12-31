import type { Language } from '@hackfusion/shared';

const KEYS: Record<string, Language> = { 1: 'MR', 2: 'HI', 3: 'EN' };

/** The keys that the greeting offers. */
export const languageOfKeys = (keys: string): Language | null =>
  KEYS[keys] ?? null;

const NAMES: [Language, string][] = [
  ['EN', 'english|इंग्लिश|इंग्रजी|अंग्रेजी|अंग्रेज़ी'],
  ['HI', 'hindi|हिंदी|हिन्दी'],
  ['MR', 'marathi|मराठी'],
];
const MAX_REQUEST_WORDS = 7;

/** "Please speak Hindi", but not "The Hindi school has no water". */
export function askedLanguage(text: string): Language | null {
  const said = text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[.,!?।]/g, ' ')
    .trim();
  if (said.split(/\s+/).length > MAX_REQUEST_WORDS) return null;
  for (const [language, name] of NAMES) {
    const asks = new RegExp(
      `^(${name})( please)?$|(speak|talk|use|in|to) (in )?(${name})( please| now)?$|(${name})\\S*( में| मध्ये| मधे| भाषेत)? (बात|बोल|सांग|बताइ|बताओ)`,
    );
    if (asks.test(said)) return language;
  }
  return null;
}

const SIGNS: [Language, RegExp][] = [
  [
    'MR',
    /^(आहे|आहेत|नाही|नाहीत|आणि|मध्ये|पाहिजे|झाला|झाली|झाले|येत|माझा|माझी|माझे|माझ्या|आमचा|आमची|आमचे|आमच्या|खूप|इथे|तिथे)$/,
  ],
  [
    'HI',
    /^(है|हैं|नहीं|और|में|मेरा|मेरी|मेरे|हमारा|हमारी|हमारे|रहा|रही|रहे|यहाँ|यहां|बहुत|गया|गई)$/,
  ],
  ['EN', /^(the|there|my|our|has|have|not|with|and|are|please|near)$/],
];

/**
 * The language of someone who speaks before pressing a key. Null for a word or two, noise, or
 * anything that fits several languages: a wrong guess would stay for the whole call.
 */
export function heardLanguage(text: string): Language | null {
  const words =
    text
      .normalize('NFC')
      .toLowerCase()
      .match(/[\p{L}\p{M}]+/gu) ?? [];
  const found = SIGNS.filter(([, sign]) =>
    words.some((word) => sign.test(word)),
  );
  return found.length === 1 ? found[0][0] : null;
}
