import type { Language } from '@hackfusion/shared';

/** Spoken before we know the caller's language. */
export const GREETING_PARTS: { language: Language; text: string }[] = [
  {
    language: 'MR',
    text: 'नमस्कार, समाधान हेल्पलाइनमध्ये आपले स्वागत आहे. मराठीसाठी 1 दाबा.',
  },
  { language: 'HI', text: 'हिंदी के लिए 2 दबाइए।' },
  {
    language: 'EN',
    text: 'For English, press 3. Or simply tell me what is wrong.',
  },
];
export const GREETING = GREETING_PARTS.map(({ text }) => text).join(' ');

/** Spoken, so short and without symbols. Needs a native speaker's review. */
const EN = {
  urgentReview:
    'This is very urgent. {{summary}}. Shall I send it now? Say yes, or press 1. To change it, press 2. To cancel, press 3.',
  urgentSubmitted:
    'Your complaint is registered as very urgent, and the department is told now. The number is {{ref}}. If you are in danger, call 112.',
  urgentCodeSent:
    'To get updates, check your phone. I sent a six digit code by SMS to the number ending in {{end}}. Type it on the keypad, or press 0 to skip.',
  urgentNotChecked:
    'I could not check your phone, but your complaint is registered. Keep its number. Can I help with something else?',
  start: 'Thank you. What is the problem, and where is it?',
  oneMoment: 'One moment. ',
  review: 'This is your complaint. {{summary}}.',
  reviewKeys:
    'To send it, press 1. To change something, press 2. To cancel, press 3.',
  reviewWhatsApp: 'To go on with it on WhatsApp, press 4.',
  edit: 'What should I change?',
  cancelled:
    'The complaint is cancelled. Nothing was sent. Can I help with something else?',
  changed: 'The complaint has changed. Please listen to it again.',
  codeSent:
    'First I must check your phone. I sent a six digit code by SMS to the number ending in {{end}}. Type it on the keypad. Do not say it aloud. To stop, press 0.',
  askNumber:
    'I cannot see your number. Type your ten digit mobile number on the keypad, so I can send you a code by SMS. To stop, press 0.',
  numberOnKeypad: 'Please type your ten digit mobile number on the keypad.',
  numberUnclear:
    'That is not a mobile number I can use. Please type all ten digits again.',
  codeOnKeypad:
    'Please type the six digit code on the keypad. Do not say it. To stop, press 0.',
  codeMore: 'Digits left: {{left}}. To start again, press star.',
  codeWrong: 'That code is not right. Please type it again.',
  codeFailed:
    'I could not check your phone, so the complaint is not sent. Please call again or use the website.',
  codeNotSent:
    'I cannot send a code to this number now, so I cannot send the complaint. Please try again later or use the website.',
  codeStopped: 'All right. Your complaint is not sent yet.',
  verified: 'Thank you, your phone is checked.',
  submitted:
    'Your complaint is registered. The number is {{ref}}. Again, {{ref}}.',
  offerUpdates:
    'Do you want updates about it on WhatsApp? Press 1 for yes, or 2 for no.',
  offerContinue:
    'I can send you a WhatsApp message on this number, so you can go on there and add a photo. Press 1 for yes, or 2 for no.',
  updatesOn:
    'You will get updates on WhatsApp. Can I help with something else?',
  moved:
    'I sent you a message on WhatsApp. Answer it to go on with the same complaint. You can hang up now.',
  whatsappFailed:
    'WhatsApp is not available now. We can finish the complaint here.',
  declined: 'All right. Can I help with something else?',
  keysUnclear: 'I did not understand those keys. Please tell me in words.',
  problem: 'Something went wrong. Please say that again.',
};
export type PhoneText = typeof EN;

const HI: PhoneText = {
  urgentReview:
    'यह बहुत ज़रूरी मामला है। {{summary}}। क्या मैं इसे अभी भेज दूँ? हाँ बोलिए, या 1 दबाइए। बदलने के लिए 2 दबाइए। रद्द करने के लिए 3 दबाइए।',
  urgentSubmitted:
    'आपकी शिकायत अति आवश्यक के रूप में दर्ज हो गई है, और विभाग को अभी सूचना दी गई है। क्रमांक है {{ref}}। खतरा हो तो 112 पर कॉल कीजिए।',
  urgentCodeSent:
    'सूचनाएँ पाने के लिए अपने फ़ोन की पुष्टि कीजिए। {{end}} पर समाप्त होने वाले नंबर पर SMS से छह अंकों का कोड भेजा है। इसे कीपैड पर दबाइए, या छोड़ने के लिए 0 दबाइए।',
  urgentNotChecked:
    'आपके फ़ोन की पुष्टि नहीं हुई, पर आपकी शिकायत दर्ज है। उसका क्रमांक याद रखिए। क्या कोई और मदद चाहिए?',
  start: 'धन्यवाद। क्या समस्या है, और कहाँ है?',
  oneMoment: 'एक क्षण। ',
  review: 'आपकी शिकायत यह है। {{summary}}।',
  reviewKeys:
    'भेजने के लिए 1 दबाइए। कुछ बदलने के लिए 2 दबाइए। रद्द करने के लिए 3 दबाइए।',
  reviewWhatsApp: 'WhatsApp पर आगे बढ़ने के लिए 4 दबाइए।',
  edit: 'क्या बदलना है?',
  cancelled: 'शिकायत रद्द कर दी गई। कुछ भी भेजा नहीं गया। क्या कोई और मदद चाहिए?',
  changed: 'शिकायत बदल गई है। कृपया इसे फिर से सुन लीजिए।',
  codeSent:
    'पहले मुझे आपके फ़ोन की पुष्टि करनी है। {{end}} पर समाप्त होने वाले नंबर पर SMS से छह अंकों का कोड भेजा है। इसे कीपैड पर दबाइए। बोलिए मत। रोकने के लिए 0 दबाइए।',
  askNumber:
    'मुझे आपका नंबर दिखाई नहीं दे रहा। अपना दस अंकों का मोबाइल नंबर कीपैड पर दबाइए, ताकि मैं SMS से कोड भेज सकूँ। रोकने के लिए 0 दबाइए।',
  numberOnKeypad: 'कृपया अपना दस अंकों का मोबाइल नंबर कीपैड पर दबाइए।',
  numberUnclear: 'यह मोबाइल नंबर सही नहीं लगता। कृपया दसों अंक फिर से दबाइए।',
  codeOnKeypad:
    'कृपया छह अंकों का कोड कीपैड पर दबाइए। बोलिए मत। रोकने के लिए 0 दबाइए।',
  codeMore: '{{left}} अंक बाकी हैं। फिर से शुरू करने के लिए स्टार दबाइए।',
  codeWrong: 'यह कोड सही नहीं है। कृपया फिर से दबाइए।',
  codeFailed:
    'आपके फ़ोन की पुष्टि नहीं हो सकी, इसलिए शिकायत नहीं भेजी गई। कृपया फिर से कॉल करें या वेबसाइट का उपयोग करें।',
  codeNotSent:
    'अभी इस नंबर पर कोड नहीं भेज सकते, इसलिए शिकायत नहीं भेज सकते। कृपया बाद में प्रयास करें या वेबसाइट का उपयोग करें।',
  codeStopped: 'ठीक है। आपकी शिकायत अभी भेजी नहीं गई है।',
  verified: 'धन्यवाद, आपके फ़ोन की पुष्टि हो गई।',
  submitted: 'आपकी शिकायत दर्ज हो गई है। क्रमांक है {{ref}}। फिर से, {{ref}}।',
  offerUpdates:
    'क्या आपको इसकी सूचनाएँ WhatsApp पर चाहिए? हाँ के लिए 1, नहीं के लिए 2 दबाइए।',
  offerContinue:
    'मैं इसी नंबर पर WhatsApp संदेश भेज सकता हूँ, ताकि आप वहाँ आगे बढ़ें और फ़ोटो जोड़ें। हाँ के लिए 1, नहीं के लिए 2 दबाइए।',
  updatesOn: 'आपको WhatsApp पर सूचनाएँ मिलेंगी। क्या कोई और मदद चाहिए?',
  moved:
    'मैंने WhatsApp पर संदेश भेज दिया है। उसी शिकायत को आगे बढ़ाने के लिए उसका उत्तर दीजिए। अब आप कॉल काट सकते हैं।',
  whatsappFailed: 'WhatsApp अभी उपलब्ध नहीं है। हम शिकायत यहीं पूरी कर सकते हैं।',
  declined: 'ठीक है। क्या कोई और मदद चाहिए?',
  keysUnclear: 'मैं ये बटन समझ नहीं पाया। कृपया बोलकर बताइए।',
  problem: 'कुछ गड़बड़ हो गई। कृपया फिर से बोलिए।',
};

const MR: PhoneText = {
  urgentReview:
    'हे अतिशय तातडीचे आहे. {{summary}}. मी हे आत्ता पाठवू का? हो म्हणा, किंवा 1 दाबा. बदलण्यासाठी 2 दाबा. रद्द करण्यासाठी 3 दाबा.',
  urgentSubmitted:
    'तुमची तक्रार अतितातडीची म्हणून नोंदवली आहे, आणि विभागाला आत्ताच कळवले आहे. क्रमांक आहे {{ref}}. धोका असेल तर 112 वर कॉल करा.',
  urgentCodeSent:
    'सूचना मिळण्यासाठी तुमच्या फोनची पडताळणी करा. {{end}} ने संपणाऱ्या नंबरवर SMS ने सहा अंकी कोड पाठवला आहे. तो कीपॅडवर दाबा, किंवा वगळण्यासाठी 0 दाबा.',
  urgentNotChecked:
    'तुमच्या फोनची पडताळणी झाली नाही, पण तुमची तक्रार नोंदवली आहे. तिचा क्रमांक लक्षात ठेवा. आणखी काही मदत हवी आहे का?',
  start: 'धन्यवाद. काय समस्या आहे, आणि कुठे आहे?',
  oneMoment: 'एक क्षण. ',
  review: 'तुमची तक्रार अशी आहे. {{summary}}.',
  reviewKeys:
    'पाठवण्यासाठी 1 दाबा. काही बदलण्यासाठी 2 दाबा. रद्द करण्यासाठी 3 दाबा.',
  reviewWhatsApp: 'WhatsApp वर पुढे जाण्यासाठी 4 दाबा.',
  edit: 'काय बदलायचे आहे?',
  cancelled: 'तक्रार रद्द केली आहे. काहीही पाठवले नाही. आणखी काही मदत हवी आहे का?',
  changed: 'तक्रार बदलली आहे. कृपया ती पुन्हा ऐका.',
  codeSent:
    'आधी मला तुमच्या फोनची पडताळणी करायची आहे. {{end}} ने संपणाऱ्या नंबरवर SMS ने सहा अंकी कोड पाठवला आहे. तो कीपॅडवर दाबा. बोलू नका. थांबवण्यासाठी 0 दाबा.',
  askNumber:
    'मला तुमचा नंबर दिसत नाही. तुमचा दहा अंकी मोबाइल नंबर कीपॅडवर दाबा, म्हणजे मी SMS ने कोड पाठवू शकेन. थांबवण्यासाठी 0 दाबा.',
  numberOnKeypad: 'कृपया तुमचा दहा अंकी मोबाइल नंबर कीपॅडवर दाबा.',
  numberUnclear: 'हा मोबाइल नंबर बरोबर वाटत नाही. कृपया सर्व दहा अंक पुन्हा दाबा.',
  codeOnKeypad: 'कृपया सहा अंकी कोड कीपॅडवर दाबा. बोलू नका. थांबवण्यासाठी 0 दाबा.',
  codeMore: '{{left}} अंक बाकी आहेत. पुन्हा सुरू करण्यासाठी स्टार दाबा.',
  codeWrong: 'हा कोड बरोबर नाही. कृपया पुन्हा दाबा.',
  codeFailed:
    'तुमच्या फोनची पडताळणी झाली नाही, म्हणून तक्रार पाठवली नाही. कृपया पुन्हा कॉल करा किंवा वेबसाइट वापरा.',
  codeNotSent:
    'आत्ता या नंबरवर कोड पाठवता येत नाही, म्हणून तक्रार पाठवता येत नाही. कृपया नंतर प्रयत्न करा किंवा वेबसाइट वापरा.',
  codeStopped: 'ठीक आहे. तुमची तक्रार अजून पाठवलेली नाही.',
  verified: 'धन्यवाद, तुमच्या फोनची पडताळणी झाली.',
  submitted: 'तुमची तक्रार नोंदवली आहे. क्रमांक आहे {{ref}}. पुन्हा सांगतो, {{ref}}.',
  offerUpdates:
    'तिच्या सूचना WhatsApp वर हव्या आहेत का? हो साठी 1, नाही साठी 2 दाबा.',
  offerContinue:
    'मी याच नंबरवर WhatsApp संदेश पाठवू शकतो, म्हणजे तुम्ही तिथे पुढे जाऊन फोटो जोडू शकता. हो साठी 1, नाही साठी 2 दाबा.',
  updatesOn: 'तुम्हाला WhatsApp वर सूचना मिळतील. आणखी काही मदत हवी आहे का?',
  moved:
    'मी WhatsApp वर संदेश पाठवला आहे. तीच तक्रार पुढे नेण्यासाठी त्याला उत्तर द्या. आता तुम्ही कॉल बंद करू शकता.',
  whatsappFailed: 'WhatsApp आत्ता उपलब्ध नाही. आपण तक्रार इथेच पूर्ण करू शकतो.',
  declined: 'ठीक आहे. आणखी काही मदत हवी आहे का?',
  keysUnclear: 'मला ही बटणे समजली नाहीत. कृपया बोलून सांगा.',
  problem: 'काहीतरी चूक झाली. कृपया पुन्हा बोला.',
};

export const PHONE_TEXT: Record<Language, PhoneText> = { EN, HI, MR };
