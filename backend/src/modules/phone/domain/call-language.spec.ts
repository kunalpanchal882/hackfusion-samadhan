import {
  askedLanguage,
  heardLanguage,
  languageOfKeys,
} from './call-language.js';

describe('Language of a call', () => {
  it('comes from the keys of the greeting', () => {
    expect(['1', '2', '3', '4', '12'].map(languageOfKeys)).toEqual([
      'MR',
      'HI',
      'EN',
      null,
      null,
    ]);
  });

  it.each([
    ['Please speak in Hindi.', 'HI'],
    ['English please', 'EN'],
    ['हिंदी में बात कीजिए', 'HI'],
    ['मराठीत बोला', 'MR'],
    ['कृपया मराठी मध्ये बोला.', 'MR'],
    ['The Hindi school has no water', null],
    ['मराठी शाळेत पाणी नाही', null],
    ['There is no water', null],
  ])('changes only when somebody asks: %s', (text, language) => {
    expect(askedLanguage(text)).toBe(language);
  });

  it.each([
    ['आमच्या गल्लीत पाणी येत नाही', 'MR'],
    ['हमारी गली में पानी नहीं आ रहा है', 'HI'],
    ['There is no water in our street', 'EN'],
    ['Hello', null],
    ['माझुरे गळनं?', null],
    ['पाणी', null],
  ])('is only guessed from clear words: %s', (text, language) => {
    expect(heardLanguage(text)).toBe(language);
  });
});
