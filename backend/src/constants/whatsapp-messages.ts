import type { CaseStatus, Language } from '@hackfusion/shared';

/** Use {{ref}}, {{link}}, {{summary}}, {{status}} and {{dueDate}}. Needs a native speaker's review. */
const EN = {
  help: 'Samadhan helpline. Write or say what is wrong and where, and I will prepare your complaint.\n\nSTATUS: your complaints\nSTOP: pause WhatsApp updates\nSTART: get updates here\nENGLISH / हिंदी / मराठी: change language',
  review:
    'Please check your complaint:\n\n{{summary}}\n\nReply 1 to send it, 2 to change something, or 3 to cancel it.',
  verify:
    'Your complaint is ready. Open this private link to verify your phone and send it. Do not share the link.\n{{link}}',
  privateReview:
    'This complaint is private. Please check and send it on the website.\n{{link}}',
  submitted: 'Complaint {{ref}} is registered. Reply STATUS any time.',
  offerUpdates: 'Reply START to get updates about it here.',
  edit: 'What should I change?',
  cancelled: 'The draft is cancelled. Nothing was sent.',
  changed: 'The complaint changed since that summary. Here is the new one.',
  whichOne:
    'More than one message is waiting for your answer. Press and hold the one you mean, choose Reply, and send the number.',
  accepted: 'Thank you. Complaint {{ref}} is closed.',
  disputed:
    'Complaint {{ref}} is open again and went to a higher officer. You can write what is still wrong.',
  alreadyDone: 'This was already answered.',
  resolutionChoices: 'Reply 1 if it is fixed, or 2 if the problem continues.',
  statusItem: '{{ref}}: {{status}}. Target date: {{dueDate}}',
  statusNone: 'You have no complaints here yet.',
  statusPrivate:
    'You also have a private complaint. Sign in to read it.\n{{link}}',
  statusVerify:
    'To see your complaints, sign in once on the website with this mobile number.\n{{link}}',
  stopped: 'WhatsApp updates are paused. Your complaints stay active.',
  started: 'You will get updates about your complaints here.',
  language: 'I will answer in English.',
  fileSaved:
    'The file is added to your complaint. You can send more, or tell me about the problem.',
  fileFailed:
    'That file could not be saved. Send a photo, PDF, voice note or short video of up to 15 MB.',
  voiceFailed:
    'I saved your voice note but could not understand it. Please write it, or record it again.',
  tooMany: 'That is a lot of messages. Please wait a few minutes.',
  problem: 'Something went wrong. Please try again in a moment.',
  handoff:
    'Samadhan here. You asked to continue on WhatsApp. Write here to go on with your complaint. You can also send a photo. Reply STOP to pause updates.',
};
export type WhatsAppText = typeof EN;

const HI: WhatsAppText = {
  help: 'समाधान हेल्पलाइन। क्या समस्या है और कहाँ है, यह लिखें या बोलें। मैं आपकी शिकायत तैयार करूँगा।\n\nSTATUS: आपकी शिकायतें\nSTOP: WhatsApp सूचनाएँ रोकें\nSTART: यहाँ सूचनाएँ पाएँ\nENGLISH / हिंदी / मराठी: भाषा बदलें',
  review:
    'कृपया अपनी शिकायत देख लें:\n\n{{summary}}\n\nभेजने के लिए 1, बदलने के लिए 2 या रद्द करने के लिए 3 लिखें।',
  verify:
    'आपकी शिकायत तैयार है। फ़ोन की पुष्टि करके इसे भेजने के लिए यह निजी लिंक खोलें। लिंक किसी को न दें।\n{{link}}',
  privateReview: 'यह शिकायत निजी है। कृपया इसे वेबसाइट पर देखकर भेजें।\n{{link}}',
  submitted: 'शिकायत {{ref}} दर्ज हो गई है। जानकारी के लिए कभी भी STATUS लिखें।',
  offerUpdates: 'इसकी सूचनाएँ यहाँ पाने के लिए START लिखें।',
  edit: 'क्या बदलना है?',
  cancelled: 'शिकायत का मसौदा रद्द कर दिया गया। कुछ भी भेजा नहीं गया।',
  changed: 'उस सारांश के बाद शिकायत बदल गई है। नया सारांश यह है।',
  whichOne:
    'एक से अधिक संदेश आपके उत्तर की प्रतीक्षा में हैं। जिस संदेश का उत्तर देना है उसे दबाकर रखें, Reply चुनें और अंक भेजें।',
  accepted: 'धन्यवाद। शिकायत {{ref}} बंद कर दी गई है।',
  disputed:
    'शिकायत {{ref}} फिर से खोल दी गई है और वरिष्ठ अधिकारी को भेजी गई है। अब भी क्या समस्या है, यह लिख सकते हैं।',
  alreadyDone: 'इसका उत्तर पहले ही दिया जा चुका है।',
  resolutionChoices: 'काम हो गया हो तो 1, समस्या बनी हो तो 2 लिखें।',
  statusItem: '{{ref}}: {{status}}। लक्ष्य तिथि: {{dueDate}}',
  statusNone: 'यहाँ अभी आपकी कोई शिकायत नहीं है।',
  statusPrivate: 'आपकी एक निजी शिकायत भी है। पढ़ने के लिए साइन इन करें।\n{{link}}',
  statusVerify:
    'अपनी शिकायतें देखने के लिए वेबसाइट पर इसी मोबाइल नंबर से एक बार साइन इन करें।\n{{link}}',
  stopped: 'WhatsApp सूचनाएँ रोक दी गई हैं। आपकी शिकायतें चालू रहेंगी।',
  started: 'आपकी शिकायतों की सूचनाएँ यहाँ मिलेंगी।',
  language: 'मैं हिंदी में उत्तर दूँगा।',
  fileSaved:
    'फ़ाइल आपकी शिकायत में जोड़ दी गई है। आप और भेज सकते हैं, या समस्या बता सकते हैं।',
  fileFailed:
    'फ़ाइल सहेजी नहीं जा सकी। 15 MB तक की फ़ोटो, PDF, वॉइस नोट या छोटा वीडियो भेजें।',
  voiceFailed:
    'वॉइस नोट सहेज लिया है, पर समझ नहीं पाया। कृपया लिखें या फिर से रिकॉर्ड करें।',
  tooMany: 'बहुत सारे संदेश आ गए हैं। कृपया कुछ मिनट रुकें।',
  problem: 'कुछ गड़बड़ हो गई। कृपया थोड़ी देर में फिर प्रयास करें।',
  handoff:
    'समाधान से संदेश। आपने WhatsApp पर आगे बढ़ने को कहा था। अपनी शिकायत जारी रखने के लिए यहाँ लिखें। फ़ोटो भी भेज सकते हैं। सूचनाएँ रोकने के लिए STOP लिखें।',
};

const MR: WhatsAppText = {
  help: 'समाधान हेल्पलाइन. काय समस्या आहे आणि कुठे आहे ते लिहा किंवा बोला. मी तुमची तक्रार तयार करेन.\n\nSTATUS: तुमच्या तक्रारी\nSTOP: WhatsApp सूचना थांबवा\nSTART: इथे सूचना मिळवा\nENGLISH / हिंदी / मराठी: भाषा बदला',
  review:
    'कृपया तुमची तक्रार तपासा:\n\n{{summary}}\n\nपाठवण्यासाठी 1, बदलण्यासाठी 2 किंवा रद्द करण्यासाठी 3 लिहा.',
  verify:
    'तुमची तक्रार तयार आहे. फोनची पडताळणी करून ती पाठवण्यासाठी ही खाजगी लिंक उघडा. लिंक कोणालाही देऊ नका.\n{{link}}',
  privateReview: 'ही तक्रार खाजगी आहे. कृपया ती वेबसाइटवर तपासून पाठवा.\n{{link}}',
  submitted: 'तक्रार {{ref}} नोंदवली आहे. माहितीसाठी कधीही STATUS लिहा.',
  offerUpdates: 'तिच्या सूचना इथे मिळवण्यासाठी START लिहा.',
  edit: 'काय बदलायचे आहे?',
  cancelled: 'तक्रारीचा मसुदा रद्द केला आहे. काहीही पाठवले नाही.',
  changed: 'त्या सारांशानंतर तक्रार बदलली आहे. नवीन सारांश हा आहे.',
  whichOne:
    'एकापेक्षा जास्त संदेश तुमच्या उत्तराची वाट पाहत आहेत. ज्या संदेशाला उत्तर द्यायचे आहे तो दाबून धरा, Reply निवडा आणि अंक पाठवा.',
  accepted: 'धन्यवाद. तक्रार {{ref}} बंद केली आहे.',
  disputed:
    'तक्रार {{ref}} पुन्हा उघडली आहे आणि वरिष्ठ अधिकाऱ्याकडे पाठवली आहे. अजून काय समस्या आहे ते लिहू शकता.',
  alreadyDone: 'याचे उत्तर आधीच दिले आहे.',
  resolutionChoices: 'काम झाले असेल तर 1, समस्या कायम असेल तर 2 लिहा.',
  statusItem: '{{ref}}: {{status}}. अपेक्षित तारीख: {{dueDate}}',
  statusNone: 'इथे अजून तुमची एकही तक्रार नाही.',
  statusPrivate: 'तुमची एक खाजगी तक्रारही आहे. वाचण्यासाठी साइन इन करा.\n{{link}}',
  statusVerify:
    'तुमच्या तक्रारी पाहण्यासाठी वेबसाइटवर याच मोबाइल नंबरने एकदा साइन इन करा.\n{{link}}',
  stopped: 'WhatsApp सूचना थांबवल्या आहेत. तुमच्या तक्रारी सुरू राहतील.',
  started: 'तुमच्या तक्रारींच्या सूचना इथे मिळतील.',
  language: 'मी मराठीत उत्तर देईन.',
  fileSaved: 'फाइल तुमच्या तक्रारीत जोडली आहे. आणखी पाठवू शकता किंवा समस्या सांगू शकता.',
  fileFailed:
    'फाइल जतन करता आली नाही. 15 MB पर्यंतचा फोटो, PDF, व्हॉइस नोट किंवा छोटा व्हिडिओ पाठवा.',
  voiceFailed:
    'व्हॉइस नोट जतन केली, पण समजली नाही. कृपया लिहा किंवा पुन्हा रेकॉर्ड करा.',
  tooMany: 'खूप संदेश आले आहेत. कृपया काही मिनिटे थांबा.',
  problem: 'काहीतरी चूक झाली. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
  handoff:
    'समाधानकडून संदेश. तुम्ही WhatsApp वर पुढे जाण्यास सांगितले होते. तक्रार पुढे नेण्यासाठी इथे लिहा. फोटोही पाठवू शकता. सूचना थांबवण्यासाठी STOP लिहा.',
};

export const WHATSAPP_TEXT: Record<Language, WhatsAppText> = { EN, HI, MR };

export const STATUS_TEXT: Record<Language, Record<CaseStatus, string>> = {
  EN: {
    DRAFT: 'Not sent yet',
    SUBMITTED: 'Received',
    HUMAN_REVIEW: 'Being checked',
    ASSIGNED: 'With the department',
    IN_PROGRESS: 'Work started',
    RESOLVED: 'Reported fixed',
    REOPENED: 'Open again',
    CLOSED: 'Closed',
    CANCELLED: 'Cancelled',
  },
  HI: {
    DRAFT: 'अभी नहीं भेजी',
    SUBMITTED: 'मिल गई',
    HUMAN_REVIEW: 'जाँच हो रही है',
    ASSIGNED: 'विभाग के पास',
    IN_PROGRESS: 'काम शुरू',
    RESOLVED: 'काम पूरा बताया गया',
    REOPENED: 'फिर से खुली',
    CLOSED: 'बंद',
    CANCELLED: 'रद्द',
  },
  MR: {
    DRAFT: 'अजून पाठवली नाही',
    SUBMITTED: 'मिळाली',
    HUMAN_REVIEW: 'तपासणी सुरू',
    ASSIGNED: 'विभागाकडे',
    IN_PROGRESS: 'काम सुरू',
    RESOLVED: 'काम झाल्याचे कळवले',
    REOPENED: 'पुन्हा उघडली',
    CLOSED: 'बंद',
    CANCELLED: 'रद्द',
  },
};
