import { text } from './text.js';

/** Hindi and Marathi need a native speaker's review before public use. */
export const STAFF_MESSAGES = {
  'task.assigned': text(
    [
      'New task',
      'A task on case {{ref}} is assigned to you. Case deadline: {{dueDate}}.',
    ],
    [
      'नया कार्य',
      'केस {{ref}} का एक कार्य आपको सौंपा गया है। केस की अंतिम तिथि: {{dueDate}}।',
    ],
    [
      'नवीन काम',
      'प्रकरण {{ref}} मधील एक काम तुम्हाला दिले आहे. प्रकरणाची अंतिम तारीख: {{dueDate}}.',
    ],
  ),
  'task.ready': text(
    [
      'Task can start',
      'The work you were waiting for on case {{ref}} is finished.',
    ],
    [
      'कार्य शुरू हो सकता है',
      'केस {{ref}} में जिस काम की प्रतीक्षा थी, वह पूरा हो गया है।',
    ],
    [
      'काम सुरू करता येईल',
      'प्रकरण {{ref}} मधील ज्या कामाची वाट पाहत होता ते पूर्ण झाले आहे.',
    ],
  ),
  'transfer.requested': text(
    [
      'Transfer needs approval',
      'An officer asked to transfer a task on case {{ref}}.',
    ],
    [
      'स्थानांतरण की मंज़ूरी चाहिए',
      'एक अधिकारी ने केस {{ref}} का कार्य स्थानांतरित करने का अनुरोध किया है।',
    ],
    [
      'हस्तांतरणास मंजुरी हवी',
      'एका अधिकाऱ्याने प्रकरण {{ref}} मधील काम हस्तांतरित करण्याची विनंती केली आहे.',
    ],
  ),
  'transfer.decided': text(
    ['Transfer decided', 'Your transfer request on case {{ref}} was decided.'],
    [
      'स्थानांतरण पर निर्णय',
      'केस {{ref}} पर आपके स्थानांतरण अनुरोध का निर्णय हो गया है।',
    ],
    [
      'हस्तांतरणावर निर्णय',
      'प्रकरण {{ref}} वरील तुमच्या हस्तांतरण विनंतीवर निर्णय झाला आहे.',
    ],
  ),
  'transfer.loop': text(
    [
      'Decision needed: transfer loop',
      'Departments keep returning a task on case {{ref}}. Choose who must do it.',
    ],
    [
      'निर्णय चाहिए: बार-बार स्थानांतरण',
      'विभाग केस {{ref}} का कार्य लौटा रहे हैं। तय करें कि इसे कौन करेगा।',
    ],
    [
      'निर्णय हवा: वारंवार हस्तांतरण',
      'विभाग प्रकरण {{ref}} मधील काम परत करत आहेत. ते कोण करेल ते ठरवा.',
    ],
  ),
  'senior-officer.missing': text(
    [
      'No senior officer available',
      'Case {{ref}} needs the decision of a senior officer, but none is active.',
    ],
    [
      'कोई वरिष्ठ अधिकारी उपलब्ध नहीं',
      'केस {{ref}} पर वरिष्ठ अधिकारी का निर्णय चाहिए, पर कोई सक्रिय नहीं है।',
    ],
    [
      'वरिष्ठ अधिकारी उपलब्ध नाही',
      'प्रकरण {{ref}} साठी वरिष्ठ अधिकारी हवा आहे, पण कोणीही सक्रिय नाही.',
    ],
  ),
  'case.escalated-to-you': text(
    [
      'Case escalated to you',
      'You are now responsible for case {{ref}}. Deadline: {{dueDate}}.',
    ],
    [
      'केस आपको भेजा गया',
      'अब केस {{ref}} की ज़िम्मेदारी आपकी है। अंतिम तिथि: {{dueDate}}।',
    ],
    [
      'प्रकरण तुमच्याकडे पाठवले',
      'आता प्रकरण {{ref}} ची जबाबदारी तुमची आहे. अंतिम तारीख: {{dueDate}}.',
    ],
  ),
  'case.intervention': text(
    [
      'Case needs intervention',
      'Case {{ref}} was not settled at its current level. A person must step in.',
    ],
    [
      'केस में हस्तक्षेप चाहिए',
      'केस {{ref}} मौजूदा स्तर पर हल नहीं हुआ। किसी को हस्तक्षेप करना होगा।',
    ],
    [
      'प्रकरणात हस्तक्षेप हवा',
      'प्रकरण {{ref}} सध्याच्या स्तरावर सुटले नाही. कोणीतरी हस्तक्षेप करायला हवा.',
    ],
  ),
  'case.at-risk': text(
    [
      'Deadline at risk',
      'Similar cases often ran late. Check case {{ref}} before {{dueDate}}.',
    ],
    [
      'समय-सीमा का जोखिम',
      'ऐसे केस अक्सर देर से पूरे हुए। {{dueDate}} से पहले केस {{ref}} देखें।',
    ],
    [
      'मुदतीचा धोका',
      'अशी प्रकरणे अनेकदा उशिरा पूर्ण झाली. {{dueDate}} पूर्वी प्रकरण {{ref}} तपासा.',
    ],
  ),
  'evidence.review': text(
    [
      'Repair photos need review',
      'The photo check on case {{ref}} was not conclusive. Please look at the photos.',
    ],
    [
      'मरम्मत की तस्वीरों की जाँच करें',
      'केस {{ref}} की तस्वीरों की जाँच निर्णायक नहीं रही। कृपया तस्वीरें देखें।',
    ],
    [
      'दुरुस्तीचे फोटो तपासा',
      'प्रकरण {{ref}} च्या फोटोंची तपासणी निर्णायक ठरली नाही. कृपया फोटो पाहा.',
    ],
  ),
  'evidence.decided': text(
    ['Photos reviewed', 'A supervisor reviewed your photos on case {{ref}}.'],
    ['तस्वीरों की समीक्षा हुई', 'पर्यवेक्षक ने केस {{ref}} की आपकी तस्वीरें देख ली हैं।'],
    ['फोटो तपासले', 'पर्यवेक्षकाने प्रकरण {{ref}} मधील तुमचे फोटो तपासले आहेत.'],
  ),
  'case.disputed': text(
    [
      'Citizen disputed the fix',
      'The citizen says the problem in case {{ref}} continues. Work must restart.',
    ],
    [
      'नागरिक ने समाधान अस्वीकार किया',
      'नागरिक के अनुसार केस {{ref}} की समस्या बनी हुई है। काम फिर शुरू करें।',
    ],
    [
      'नागरिकाने उपाय नाकारला',
      'नागरिकाच्या मते प्रकरण {{ref}} ची समस्या कायम आहे. काम पुन्हा सुरू करा.',
    ],
  ),
  'case.citizen-silent': text(
    [
      'No reply on an urgent case',
      'The citizen has not replied on case {{ref}}. Please check it.',
    ],
    [
      'ज़रूरी केस पर उत्तर नहीं',
      'केस {{ref}} पर नागरिक ने उत्तर नहीं दिया है। कृपया जाँच करें।',
    ],
    [
      'तातडीच्या प्रकरणावर उत्तर नाही',
      'प्रकरण {{ref}} वर नागरिकाने उत्तर दिलेले नाही. कृपया तपासा.',
    ],
  ),
  'details.received': text(
    ['Details received', 'The citizen added details to case {{ref}}.'],
    ['जानकारी मिली', 'नागरिक ने केस {{ref}} में जानकारी जोड़ी है।'],
    ['माहिती मिळाली', 'नागरिकाने प्रकरण {{ref}} मध्ये माहिती दिली आहे.'],
  ),
  'case.very-urgent': text(
    [
      'Very urgent complaint',
      'Case {{ref}} is about danger to people. Open it now.',
    ],
    ['अति आवश्यक शिकायत', 'केस {{ref}} लोगों के लिए खतरे से जुड़ा है। इसे अभी खोलें।'],
    [
      'अतितातडीची तक्रार',
      'प्रकरण {{ref}} लोकांना असलेल्या धोक्याबद्दल आहे. ते आत्ताच उघडा.',
    ],
  ),
  'draft.very-urgent': text(
    [
      'Very urgent complaint not sent',
      'Someone in {{taluka}} started a very urgent complaint and has not sent it. The details stay private until they do.',
    ],
    [
      'अति आवश्यक शिकायत भेजी नहीं गई',
      '{{taluka}} में किसी ने अति आवश्यक शिकायत शुरू की है, पर भेजी नहीं। भेजने तक विवरण निजी रहेगा।',
    ],
    [
      'अतितातडीची तक्रार पाठवलेली नाही',
      '{{taluka}} मध्ये कोणीतरी अतितातडीची तक्रार सुरू केली आहे, पण पाठवलेली नाही. पाठवेपर्यंत तपशील खाजगी राहील.',
    ],
  ),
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
  'hotspots.found': text(
    [
      'Recurring problems found',
      'New places where a problem keeps returning are ready for your review.',
    ],
    [
      'बार-बार होने वाली समस्याएँ मिलीं',
      'जिन स्थानों पर समस्या बार-बार लौट रही है, वे आपकी समीक्षा के लिए तैयार हैं।',
    ],
    [
      'वारंवार येणाऱ्या समस्या आढळल्या',
      'जिथे समस्या पुन्हा पुन्हा येत आहे अशी नवीन ठिकाणे तुमच्या पुनरावलोकनासाठी तयार आहेत.',
    ],
  ),
  'whatsapp.unlinked': text(
    [
      'WhatsApp is disconnected',
      'Citizens get no WhatsApp messages. Open your admin profile to link the account again.',
    ],
    [
      'WhatsApp का संपर्क टूट गया',
      'नागरिकों को WhatsApp संदेश नहीं मिल रहे। खाता फिर से जोड़ने के लिए अपना एडमिन प्रोफ़ाइल खोलें।',
    ],
    [
      'WhatsApp चा संपर्क तुटला',
      'नागरिकांना WhatsApp संदेश मिळत नाहीत. खाते पुन्हा जोडण्यासाठी तुमचे ॲडमिन प्रोफाइल उघडा.',
    ],
  ),
  'delivery.failed': text(
    [
      'Messages are failing',
      'Some messages could not be sent. Check the failed deliveries list.',
    ],
    ['संदेश नहीं भेजे जा रहे', 'कुछ संदेश नहीं भेजे जा सके। असफल संदेशों की सूची देखें।'],
    [
      'संदेश पाठवले जात नाहीत',
      'काही संदेश पाठवता आले नाहीत. अयशस्वी संदेशांची यादी पाहा.',
    ],
  ),
};
