import { text } from './text.js';

/** Votes on showing a hidden name. Voters may not open the case, so they only get its number. */
export const REVEAL_MESSAGES = {
  'reveal.vote-needed': text(
    [
      'Your vote is needed',
      'Another department asks to show a hidden name to the senior officer. Vote on your work page within 48 hours.',
    ],
    [
      'आपका मत चाहिए',
      'एक अन्य विभाग छिपा हुआ नाम वरिष्ठ अधिकारी को दिखाने की अनुमति चाहता है। 48 घंटे में अपने कार्य पृष्ठ पर मत दें।',
    ],
    [
      'तुमचे मत हवे आहे',
      'दुसरा विभाग लपवलेले नाव वरिष्ठ अधिकाऱ्यांना दाखवण्याची परवानगी मागत आहे. 48 तासांत तुमच्या कामाच्या पानावर मत द्या.',
    ],
  ),
  'reveal.approved': text(
    [
      'Vote passed: name can be shown',
      'Supervisors agreed to show the name on case {{ref}}. Only a senior officer can see it.',
    ],
    [
      'मतदान पारित: नाम दिखाया जा सकता है',
      'पर्यवेक्षकों ने केस {{ref}} का नाम दिखाने पर सहमति दी। इसे केवल वरिष्ठ अधिकारी देख सकते हैं।',
    ],
    [
      'मतदान मंजूर: नाव दाखवता येईल',
      'पर्यवेक्षकांनी प्रकरण {{ref}} मधील नाव दाखवण्यास संमती दिली. ते फक्त वरिष्ठ अधिकारी पाहू शकतात.',
    ],
  ),
  'reveal.rejected': text(
    ['Vote ended: name stays hidden', 'The name on case {{ref}} stays hidden.'],
    ['मतदान समाप्त: नाम छिपा रहेगा', 'केस {{ref}} का नाम छिपा रहेगा।'],
    ['मतदान संपले: नाव लपलेले राहील', 'प्रकरण {{ref}} मधील नाव लपलेले राहील.'],
  ),
  'reveal.vote-started': text(
    [
      'Vote started on a hidden name',
      'Supervisors of other departments now vote on showing the name on case {{ref}} to senior officers.',
    ],
    [
      'छिपे हुए नाम पर मतदान शुरू',
      'केस {{ref}} का नाम वरिष्ठ अधिकारियों को दिखाने पर अन्य विभागों के पर्यवेक्षक अब मतदान कर रहे हैं।',
    ],
    [
      'लपवलेल्या नावावर मतदान सुरू',
      'प्रकरण {{ref}} मधील नाव वरिष्ठ अधिकाऱ्यांना दाखवण्याबाबत इतर विभागांचे पर्यवेक्षक आता मतदान करत आहेत.',
    ],
  ),
  'reveal.vote-reminder': text(
    [
      'Your vote is still missing',
      'The vote on the hidden name of case {{ref}} ends in less than 24 hours. Vote on your work page.',
    ],
    [
      'आपका मत अभी बाकी है',
      'केस {{ref}} के छिपे हुए नाम पर मतदान 24 घंटे से कम समय में समाप्त होगा। अपने कार्य पृष्ठ पर मत दें।',
    ],
    [
      'तुमचे मत अजून बाकी आहे',
      'प्रकरण {{ref}} मधील लपवलेल्या नावावरील मतदान 24 तासांपेक्षा कमी वेळेत संपेल. तुमच्या कामाच्या पानावर मत द्या.',
    ],
  ),
  'reveal.voter-approved': text(
    [
      'Result of your vote: name can be shown',
      'The vote on case {{ref}} passed. Only a senior officer can see the name.',
    ],
    [
      'आपके मतदान का परिणाम: नाम दिखाया जा सकता है',
      'केस {{ref}} पर मतदान पारित हुआ। नाम केवल वरिष्ठ अधिकारी देख सकते हैं।',
    ],
    [
      'तुमच्या मतदानाचा निकाल: नाव दाखवता येईल',
      'प्रकरण {{ref}} वरील मतदान मंजूर झाले. नाव फक्त वरिष्ठ अधिकारी पाहू शकतात.',
    ],
  ),
  'reveal.voter-rejected': text(
    [
      'Result of your vote: name stays hidden',
      'The vote on case {{ref}} ended. The name stays hidden.',
    ],
    [
      'आपके मतदान का परिणाम: नाम छिपा रहेगा',
      'केस {{ref}} पर मतदान समाप्त हुआ। नाम छिपा रहेगा।',
    ],
    [
      'तुमच्या मतदानाचा निकाल: नाव लपलेले राहील',
      'प्रकरण {{ref}} वरील मतदान संपले. नाव लपलेले राहील.',
    ],
  ),
};
