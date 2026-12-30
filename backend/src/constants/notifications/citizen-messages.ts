import { text } from './text.js';

/** Hindi and Marathi need a native speaker's review before public use. */
export const CITIZEN_MESSAGES = {
  'case.registered': text(
    [
      'Complaint registered',
      'Complaint {{ref}} is registered with {{department}}. Target date: {{dueDate}}.',
    ],
    [
      'शिकायत दर्ज हुई',
      'शिकायत {{ref}} {{department}} में दर्ज हो गई है। लक्ष्य तिथि: {{dueDate}}।',
    ],
    [
      'तक्रार नोंदवली',
      'तक्रार {{ref}} {{department}} कडे नोंदवली आहे. अपेक्षित तारीख: {{dueDate}}.',
    ],
  ),
  'case.progress': text(
    ['New update', 'There is a new update on complaint {{ref}}.'],
    ['नई जानकारी', 'शिकायत {{ref}} पर नई जानकारी है।'],
    ['नवीन माहिती', 'तक्रार {{ref}} बाबत नवीन माहिती आहे.'],
  ),
  'case.in-review': text(
    [
      'An officer is checking your complaint',
      'An officer is checking complaint {{ref}} before work starts. It stays registered.',
    ],
    [
      'अधिकारी आपकी शिकायत की जांच कर रहे हैं',
      'काम शुरू होने से पहले एक अधिकारी शिकायत {{ref}} की जांच कर रहे हैं। आपकी शिकायत दर्ज रहेगी।',
    ],
    [
      'अधिकारी तुमची तक्रार तपासत आहेत',
      'काम सुरू होण्यापूर्वी एक अधिकारी तक्रार {{ref}} तपासत आहेत. तुमची तक्रार नोंदलेली राहील.',
    ],
  ),
  'case.reviewed': text(
    [
      'Your complaint was checked',
      'Complaint {{ref}} was checked and is with {{department}}.',
    ],
    [
      'आपकी शिकायत की जांच हो गई',
      'शिकायत {{ref}} की जांच हो गई है और वह {{department}} के पास है।',
    ],
    ['तुमची तक्रार तपासली', 'तक्रार {{ref}} तपासली असून ती {{department}} कडे आहे.'],
  ),
  'case.started': text(
    [
      'Work has started',
      '{{department}} has started work on complaint {{ref}}.',
    ],
    ['काम शुरू हुआ', '{{department}} ने शिकायत {{ref}} पर काम शुरू कर दिया है।'],
    ['काम सुरू झाले', '{{department}} ने तक्रार {{ref}} वर काम सुरू केले आहे.'],
  ),
  'case.department-added': text(
    [
      'Another department is helping',
      '{{department}} now also works on complaint {{ref}}. Your reference stays the same.',
    ],
    [
      'एक और विभाग मदद कर रहा है',
      'अब {{department}} भी शिकायत {{ref}} पर काम कर रहा है। आपका संदर्भ क्रमांक वही रहेगा।',
    ],
    [
      'आणखी एक विभाग मदत करत आहे',
      'आता {{department}} देखील तक्रार {{ref}} वर काम करत आहे. तुमचा संदर्भ क्रमांक तोच राहील.',
    ],
  ),
  'case.department-finished': text(
    [
      'One department finished its part',
      '{{department}} finished its part of complaint {{ref}}.',
    ],
    [
      'एक विभाग ने अपना काम पूरा किया',
      '{{department}} ने शिकायत {{ref}} में अपना काम पूरा कर लिया है।',
    ],
    [
      'एका विभागाने आपले काम पूर्ण केले',
      '{{department}} ने तक्रार {{ref}} मधील आपले काम पूर्ण केले आहे.',
    ],
  ),
  'case.officer-changed': text(
    [
      'A new officer has your complaint',
      'A new officer is now working on complaint {{ref}}.',
    ],
    [
      'नए अधिकारी को सौंपी गई',
      'अब एक नए अधिकारी शिकायत {{ref}} पर काम कर रहे हैं।',
    ],
    [
      'नवीन अधिकाऱ्याकडे दिली',
      'आता एक नवीन अधिकारी तक्रार {{ref}} वर काम करत आहेत.',
    ],
  ),
  'case.moved': text(
    [
      'Sent to another department',
      'Complaint {{ref}} is now with {{department}}. Your reference stays the same. Target date: {{dueDate}}.',
    ],
    [
      'दूसरे विभाग को भेजी गई',
      'शिकायत {{ref}} अब {{department}} के पास है। आपका संदर्भ क्रमांक वही रहेगा। लक्ष्य तिथि: {{dueDate}}।',
    ],
    [
      'दुसऱ्या विभागाकडे पाठवली',
      'तक्रार {{ref}} आता {{department}} कडे आहे. तुमचा संदर्भ क्रमांक तोच राहील. अपेक्षित तारीख: {{dueDate}}.',
    ],
  ),
  'case.deadline': text(
    [
      'New target date',
      'The target date for complaint {{ref}} is now {{dueDate}}.',
    ],
    ['नई लक्ष्य तिथि', 'शिकायत {{ref}} की लक्ष्य तिथि अब {{dueDate}} है।'],
    ['नवीन अपेक्षित तारीख', 'तक्रार {{ref}} ची अपेक्षित तारीख आता {{dueDate}} आहे.'],
  ),
  'case.name-shown': text(
    [
      'A senior officer can see your name',
      'Supervisors voted to show your name on complaint {{ref}} to senior officers. Nobody else can see it.',
    ],
    [
      'वरिष्ठ अधिकारी आपका नाम देख सकते हैं',
      'पर्यवेक्षकों ने मतदान से शिकायत {{ref}} में आपका नाम वरिष्ठ अधिकारियों को दिखाने का निर्णय लिया। कोई और इसे नहीं देख सकता।',
    ],
    [
      'वरिष्ठ अधिकारी तुमचे नाव पाहू शकतात',
      'पर्यवेक्षकांनी मतदानाने तक्रार {{ref}} मधील तुमचे नाव वरिष्ठ अधिकाऱ्यांना दाखवण्याचा निर्णय घेतला. इतर कोणीही ते पाहू शकत नाही.',
    ],
  ),
  'case.grouped': text(
    [
      'Others reported this problem too',
      'Complaint {{ref}} was linked to other reports of the same problem. It keeps its own reference and updates.',
    ],
    [
      'यह समस्या अन्य लोगों ने भी बताई है',
      'शिकायत {{ref}} को इसी समस्या की अन्य शिकायतों से जोड़ा गया है। इसका संदर्भ क्रमांक और सूचनाएं अलग रहेंगी।',
    ],
    [
      'ही समस्या इतरांनीही कळवली आहे',
      'तक्रार {{ref}} याच समस्येच्या इतर तक्रारींशी जोडली आहे. तिचा संदर्भ क्रमांक आणि माहिती स्वतंत्र राहतील.',
    ],
  ),
  'case.ungrouped': text(
    [
      'Your complaint is handled on its own',
      'Complaint {{ref}} is no longer linked to other reports. Your reference stays the same.',
    ],
    [
      'आपकी शिकायत अलग से देखी जाएगी',
      'शिकायत {{ref}} अब अन्य शिकायतों से जुड़ी नहीं है। आपका संदर्भ क्रमांक वही रहेगा।',
    ],
    [
      'तुमची तक्रार स्वतंत्रपणे हाताळली जाईल',
      'तक्रार {{ref}} आता इतर तक्रारींशी जोडलेली नाही. तुमचा संदर्भ क्रमांक तोच राहील.',
    ],
  ),
  'case.escalated': text(
    [
      'Sent for senior follow-up',
      'Complaint {{ref}} was sent to a higher officer. Your reference stays the same.',
    ],
    [
      'वरिष्ठ अधिकारी को भेजी गई',
      'शिकायत {{ref}} वरिष्ठ अधिकारी को भेजी गई है। आपका संदर्भ क्रमांक वही रहेगा।',
    ],
    [
      'वरिष्ठ अधिकाऱ्याकडे पाठवली',
      'तक्रार {{ref}} वरिष्ठ अधिकाऱ्याकडे पाठवली आहे. तुमचा संदर्भ क्रमांक तोच राहील.',
    ],
  ),
  'case.resolved': text(
    [
      'Is the problem fixed?',
      'The department reports complaint {{ref}} as fixed. Please accept it, or tell us if the problem continues.',
    ],
    [
      'क्या समस्या हल हो गई?',
      'विभाग के अनुसार शिकायत {{ref}} हल हो गई है। कृपया स्वीकार करें, या समस्या बनी हो तो बताएं।',
    ],
    [
      'समस्या सुटली का?',
      'विभागाच्या मते तक्रार {{ref}} सोडवली आहे. कृपया मान्य करा, किंवा समस्या कायम असल्यास कळवा.',
    ],
  ),
  'case.closed': text(
    [
      'Complaint closed',
      'Complaint {{ref}} is closed after your confirmation.',
    ],
    ['शिकायत बंद हुई', 'आपकी पुष्टि के बाद शिकायत {{ref}} बंद कर दी गई है।'],
    ['तक्रार बंद झाली', 'तुमच्या पुष्टीनंतर तक्रार {{ref}} बंद केली आहे.'],
  ),
  'case.reopened': text(
    [
      'Complaint reopened',
      'Complaint {{ref}} is open again and was sent to a higher officer.',
    ],
    [
      'शिकायत फिर से खोली गई',
      'शिकायत {{ref}} फिर से खोली गई है और वरिष्ठ अधिकारी को भेजी गई है।',
    ],
    [
      'तक्रार पुन्हा उघडली',
      'तक्रार {{ref}} पुन्हा उघडली असून वरिष्ठ अधिकाऱ्याकडे पाठवली आहे.',
    ],
  ),
  'details.requested': text(
    [
      'We need more details',
      'Complaint {{ref}} needs a few more details. It stays registered while you reply.',
    ],
    [
      'कुछ और जानकारी चाहिए',
      'शिकायत {{ref}} के लिए कुछ और जानकारी चाहिए। आपकी शिकायत दर्ज रहेगी।',
    ],
    [
      'आणखी माहिती हवी आहे',
      'तक्रार {{ref}} साठी आणखी माहिती हवी आहे. तुमची तक्रार नोंदलेली राहील.',
    ],
  ),
  'reminder.details': text(
    [
      'Reminder: details needed',
      'We are still waiting for details on complaint {{ref}}.',
    ],
    [
      'याद दिलाना: जानकारी चाहिए',
      'शिकायत {{ref}} के लिए हमें अब भी जानकारी चाहिए।',
    ],
    ['आठवण: माहिती हवी आहे', 'तक्रार {{ref}} साठी आम्हाला अजूनही माहिती हवी आहे.'],
  ),
  'reminder.resolution': text(
    [
      'Reminder: please confirm',
      'Is the problem in complaint {{ref}} fixed? It stays open for your reply.',
    ],
    [
      'याद दिलाना: कृपया पुष्टि करें',
      'क्या शिकायत {{ref}} की समस्या हल हो गई? हम आपके उत्तर की प्रतीक्षा कर रहे हैं।',
    ],
    [
      'आठवण: कृपया पुष्टी करा',
      'तक्रार {{ref}} ची समस्या सुटली का? आम्ही तुमच्या उत्तराची वाट पाहत आहोत.',
    ],
  ),
  'reminder.draft': text(
    [
      'Your complaint is not sent yet',
      'Your draft is saved. Open it to finish and send it.',
    ],
    [
      'आपकी शिकायत अभी भेजी नहीं गई',
      'आपका मसौदा सुरक्षित है। पूरा करके भेजने के लिए इसे खोलें।',
    ],
    [
      'तुमची तक्रार अजून पाठवलेली नाही',
      'तुमचा मसुदा जतन केला आहे. पूर्ण करून पाठवण्यासाठी तो उघडा.',
    ],
  ),
};

/** Replaces every external message about a protected case. Reveals nothing about it. */
export const PRIVATE_MESSAGE = text(
  ['Private update', 'You have a private update. Sign in to read it.'],
  ['निजी सूचना', 'आपके लिए एक निजी सूचना है। पढ़ने के लिए साइन इन करें।'],
  ['खाजगी सूचना', 'तुमच्यासाठी खाजगी सूचना आहे. वाचण्यासाठी साइन इन करा.'],
);
