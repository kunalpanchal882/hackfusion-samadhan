import { text } from './text.js';

/** Departments that agree on the order of their work. */
export const PLAN_MESSAGES = {
  'plan.answer-needed': text(
    [
      'Agree on the order of work',
      'Case {{ref}} needs several departments. Check which work comes first, and agree or object.',
    ],
    [
      'काम के क्रम पर सहमति दें',
      'केस {{ref}} में कई विभागों का काम है। देखें कि पहले कौन सा काम होगा, फिर सहमति या आपत्ति दें।',
    ],
    [
      'कामाच्या क्रमाला संमती द्या',
      'प्रकरण {{ref}} मध्ये अनेक विभागांचे काम आहे. आधी कोणते काम होईल ते पाहा, मग संमती किंवा हरकत द्या.',
    ],
  ),
  'plan.agreed': text(
    [
      'Order of work agreed',
      'All departments agreed on the order of work for case {{ref}}.',
    ],
    ['काम का क्रम तय हुआ', 'केस {{ref}} के काम के क्रम पर सभी विभाग सहमत हैं।'],
    [
      'कामाचा क्रम ठरला',
      'प्रकरण {{ref}} मधील कामाच्या क्रमावर सर्व विभाग सहमत आहेत.',
    ],
  ),
  'plan.disputed': text(
    [
      'Decision needed: order of work',
      'The departments did not agree on the order of work for case {{ref}}. Please decide.',
    ],
    [
      'निर्णय चाहिए: काम का क्रम',
      'केस {{ref}} के काम के क्रम पर विभाग सहमत नहीं हुए। कृपया निर्णय लें।',
    ],
    [
      'निर्णय हवा: कामाचा क्रम',
      'प्रकरण {{ref}} मधील कामाच्या क्रमावर विभागांचे एकमत झाले नाही. कृपया निर्णय घ्या.',
    ],
  ),
  'plan.decided': text(
    [
      'Order of work decided',
      'A senior officer decided the order of work for case {{ref}}.',
    ],
    [
      'काम का क्रम तय किया गया',
      'वरिष्ठ अधिकारी ने केस {{ref}} के काम का क्रम तय किया है।',
    ],
    [
      'कामाचा क्रम ठरवला',
      'वरिष्ठ अधिकाऱ्यांनी प्रकरण {{ref}} मधील कामाचा क्रम ठरवला आहे.',
    ],
  ),
  'plan.message': text(
    [
      'New message from a department',
      'Someone wrote in the discussion of case {{ref}}.',
    ],
    ['विभाग का नया संदेश', 'केस {{ref}} की चर्चा में किसी ने लिखा है।'],
    ['विभागाचा नवीन संदेश', 'प्रकरण {{ref}} च्या चर्चेत कोणीतरी लिहिले आहे.'],
  ),
};
