import type { CaseStatus, Language } from '@hackfusion/shared';

/** Use {{ref}}, {{link}}, {{summary}}, {{status}} and {{dueDate}}. Needs a native speaker's review. */
const EN = {
  urgentReview:
    '🚨 *Very urgent*\n\nI will send what you told me to the responsible department now.\n📍 {{place}}\n\nReply *1* to send it now\nReply *2* to change something\nReply *3* to cancel it\n\nIf you are in danger, call *112*.',
  urgentSubmitted:
    '✅ *Registered as very urgent*\n\nThe department is told now. Your number is *{{ref}}*.\n\nIf you are in danger, call *112*.',
  urgentAskName:
    'To get updates about it, write your *full name*, or write *SKIP*. I will then send a code by SMS to check your number. Your complaint is already registered.',
  askNameToSend:
    'Before I send this, I check your mobile number. This is needed only once.\n\nPlease write your *full name*. I will then send you a code by SMS.',
  verifiedNoName:
    '✅ *Thank you. Your number is checked.*\n\nThe same number opens your complaints on the website.',
  help: '🙏 *Samadhan helpline, Nanded*\n\nTell me what is wrong and where. Write it, send a voice note, or add a photo. I will prepare your complaint.\n\n*STATUS*: your complaints\n*START*: get updates here\n*STOP*: pause updates\n*ENGLISH* / *हिंदी* / *मराठी*: change language',
  review:
    '📝 *Please check your complaint*\n\n{{summary}}\n\nReply *1* to send it\nReply *2* to change something\nReply *3* to cancel it',
  privateReview:
    '🔒 *This complaint is private*\n\nPlease check and send it on the website.\n\n{{link}}',
  submitted:
    '✅ *Complaint registered*\n\nYour number is *{{ref}}*. Reply STATUS any time to see where it is.',
  offerUpdates: '🔔 Reply *START* to get every update about it here.',
  edit: 'What should I change?',
  cancelled: 'The draft is cancelled. Nothing was sent.',
  changed: 'The complaint changed since that summary. Here is the new one.',
  whichOne:
    'More than one message is waiting for your answer. Press and hold the one you mean, choose Reply, and send the number.',
  accepted: 'Thank you. Complaint {{ref}} is closed.',
  disputed:
    'Complaint {{ref}} is open again and went to a higher officer. You can write what is still wrong.',
  alreadyDone: 'This was already answered.',
  resolutionChoices:
    'Reply *1* if it is fixed, or *2* if the problem continues.',
  statusItem: '📄 *{{ref}}*\n{{status}} · Target date: {{dueDate}}',
  statusNone: 'You have no complaints here yet.',
  statusPrivate:
    'You also have a private complaint. Sign in to read it.\n{{link}}',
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
  askName:
    '🙏 *Welcome to Samadhan*, the Nanded complaint helpline.\n\nBefore I take a complaint, I check your mobile number. This is needed only once.\n\nPlease write your *full name*. I will then send you a code by SMS.\n\n🚨 Is someone in danger? Call *112*, and tell me right here what is happening.',
  nameUnclear: 'Please write only your name, for example: Sunita Patil.',
  askNumber:
    'WhatsApp does not show me your number. Please write your *10 digit mobile number*. I will send the code there by SMS.',
  numberUnclear:
    'That is not a mobile number I can use. Please write the 10 digits, for example: 9876543210.',
  codeSent:
    '📩 I sent a *6 digit code* by SMS to the number ending in {{end}}. Please write it here. It works for 5 minutes.\n\nWrite *NEW* to get another code.',
  codeWrong:
    'That code is wrong or too old. Please check the SMS and write it again, or write *NEW* to get another code.',
  codeNotSent:
    'I cannot send a code now. Please wait a little and write *NEW*. Or sign in on the website with this mobile number, and come back here.\n\n{{link}}',
  verified:
    '✅ *Thank you, {{name}}. Your number is checked.*\n\nYou can now send complaints, photos and voice notes here. The same number opens your complaints on the website.',
  verifyFirst:
    'Please finish this check first. Then send the photo or voice note again.',
};
export type WhatsAppText = typeof EN;

const HI: WhatsAppText = {
  urgentReview:
    '🚨 *अति आवश्यक*\n\nआपने जो बताया, वह मैं अभी संबंधित विभाग को भेजूँगा।\n📍 {{place}}\n\nअभी भेजने के लिए *1* लिखें\nकुछ बदलने के लिए *2* लिखें\nरद्द करने के लिए *3* लिखें\n\nखतरा हो तो *112* पर कॉल करें।',
  urgentSubmitted:
    '✅ *अति आवश्यक के रूप में दर्ज*\n\nविभाग को अभी सूचना दी गई है। आपका क्रमांक *{{ref}}* है।\n\nखतरा हो तो *112* पर कॉल करें।',
  urgentAskName:
    'इसकी सूचनाएँ पाने के लिए अपना *पूरा नाम* लिखें, या *SKIP* लिखें। फिर मैं आपके नंबर की पुष्टि के लिए SMS से कोड भेजूँगा। आपकी शिकायत दर्ज हो चुकी है।',
  askNameToSend:
    'इसे भेजने से पहले मैं आपके मोबाइल नंबर की पुष्टि करता हूँ। यह केवल एक बार करना होता है।\n\nकृपया अपना *पूरा नाम* लिखें। फिर मैं SMS से कोड भेजूँगा।',
  verifiedNoName:
    '✅ *धन्यवाद। आपके नंबर की पुष्टि हो गई।*\n\nइसी नंबर से वेबसाइट पर आपकी शिकायतें खुलेंगी।',
  help: '🙏 *समाधान हेल्पलाइन, नांदेड*\n\nक्या समस्या है और कहाँ है, यह लिखें, वॉइस नोट भेजें या फ़ोटो जोड़ें। मैं आपकी शिकायत तैयार करूँगा।\n\n*STATUS*: आपकी शिकायतें\n*START*: यहाँ सूचनाएँ पाएँ\n*STOP*: सूचनाएँ रोकें\n*ENGLISH* / *हिंदी* / *मराठी*: भाषा बदलें',
  review:
    '📝 *कृपया अपनी शिकायत देख लें*\n\n{{summary}}\n\nभेजने के लिए *1* लिखें\nबदलने के लिए *2* लिखें\nरद्द करने के लिए *3* लिखें',
  privateReview:
    '🔒 *यह शिकायत निजी है*\n\nकृपया इसे वेबसाइट पर देखकर भेजें।\n\n{{link}}',
  submitted:
    '✅ *शिकायत दर्ज हो गई*\n\nआपका क्रमांक *{{ref}}* है। जानकारी के लिए कभी भी STATUS लिखें।',
  offerUpdates: '🔔 इसकी हर सूचना यहाँ पाने के लिए *START* लिखें।',
  edit: 'क्या बदलना है?',
  cancelled: 'शिकायत का मसौदा रद्द कर दिया गया। कुछ भी भेजा नहीं गया।',
  changed: 'उस सारांश के बाद शिकायत बदल गई है। नया सारांश यह है।',
  whichOne:
    'एक से अधिक संदेश आपके उत्तर की प्रतीक्षा में हैं। जिस संदेश का उत्तर देना है उसे दबाकर रखें, Reply चुनें और अंक भेजें।',
  accepted: 'धन्यवाद। शिकायत {{ref}} बंद कर दी गई है।',
  disputed:
    'शिकायत {{ref}} फिर से खोल दी गई है और वरिष्ठ अधिकारी को भेजी गई है। अब भी क्या समस्या है, यह लिख सकते हैं।',
  alreadyDone: 'इसका उत्तर पहले ही दिया जा चुका है।',
  resolutionChoices: 'काम हो गया हो तो *1*, समस्या बनी हो तो *2* लिखें।',
  statusItem: '📄 *{{ref}}*\n{{status}} · लक्ष्य तिथि: {{dueDate}}',
  statusNone: 'यहाँ अभी आपकी कोई शिकायत नहीं है।',
  statusPrivate: 'आपकी एक निजी शिकायत भी है। पढ़ने के लिए साइन इन करें।\n{{link}}',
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
  askName:
    '🙏 *समाधान में आपका स्वागत है*, यह नांदेड की शिकायत हेल्पलाइन है।\n\nशिकायत लेने से पहले मैं आपके मोबाइल नंबर की पुष्टि करता हूँ। यह केवल एक बार करना है।\n\nकृपया अपना *पूरा नाम* लिखें। फिर मैं SMS से एक कोड भेजूँगा।\n\n🚨 क्या कोई खतरे में है? *112* पर कॉल करें, और यहीं बताएँ कि क्या हो रहा है।',
  nameUnclear: 'कृपया केवल अपना नाम लिखें, जैसे: सुनीता पाटिल।',
  askNumber:
    'WhatsApp मुझे आपका नंबर नहीं दिखाता। कृपया अपना *10 अंकों का मोबाइल नंबर* लिखें। कोड उसी पर SMS से भेजूँगा।',
  numberUnclear: 'यह मोबाइल नंबर सही नहीं लगता। कृपया 10 अंक लिखें, जैसे: 9876543210।',
  codeSent:
    '📩 {{end}} पर समाप्त होने वाले नंबर पर SMS से *6 अंकों का कोड* भेजा है। कृपया उसे यहाँ लिखें। यह 5 मिनट तक चलेगा।\n\nदूसरा कोड पाने के लिए *NEW* लिखें।',
  codeWrong:
    'कोड गलत है या पुराना हो गया है। कृपया SMS देखकर फिर से लिखें, या दूसरे कोड के लिए *NEW* लिखें।',
  codeNotSent:
    'अभी कोड नहीं भेज सकता। थोड़ी देर बाद *NEW* लिखें। या इसी मोबाइल नंबर से वेबसाइट पर साइन इन करें और फिर यहाँ लौटें।\n\n{{link}}',
  verified:
    '✅ *धन्यवाद, {{name}}। आपके नंबर की पुष्टि हो गई।*\n\nअब आप यहाँ शिकायत, फ़ोटो और वॉइस नोट भेज सकते हैं। इसी नंबर से वेबसाइट पर भी आपकी शिकायतें खुलेंगी।',
  verifyFirst: 'कृपया पहले यह पुष्टि पूरी करें। फिर फ़ोटो या वॉइस नोट दोबारा भेजें।',
};

const MR: WhatsAppText = {
  urgentReview:
    '🚨 *अतितातडीचे*\n\nतुम्ही जे सांगितले ते मी आत्ताच संबंधित विभागाला पाठवतो.\n📍 {{place}}\n\nआत्ता पाठवण्यासाठी *1* लिहा\nकाही बदलण्यासाठी *2* लिहा\nरद्द करण्यासाठी *3* लिहा\n\nधोका असेल तर *112* वर कॉल करा.',
  urgentSubmitted:
    '✅ *अतितातडीची म्हणून नोंदवली*\n\nविभागाला आत्ताच कळवले आहे. तुमचा क्रमांक *{{ref}}* आहे.\n\nधोका असेल तर *112* वर कॉल करा.',
  urgentAskName:
    'तिच्या सूचना मिळण्यासाठी तुमचे *पूर्ण नाव* लिहा, किंवा *SKIP* लिहा. मग तुमच्या नंबरची पडताळणी करण्यासाठी मी SMS ने कोड पाठवेन. तुमची तक्रार आधीच नोंदवली आहे.',
  askNameToSend:
    'हे पाठवण्याआधी मी तुमच्या मोबाइल नंबरची पडताळणी करतो. हे एकदाच करावे लागते.\n\nकृपया तुमचे *पूर्ण नाव* लिहा. मग मी SMS ने कोड पाठवेन.',
  verifiedNoName:
    '✅ *धन्यवाद. तुमच्या नंबरची पडताळणी झाली.*\n\nयाच नंबरने वेबसाइटवर तुमच्या तक्रारी उघडतील.',
  help: '🙏 *समाधान हेल्पलाइन, नांदेड*\n\nकाय समस्या आहे आणि कुठे आहे ते लिहा, व्हॉइस नोट पाठवा किंवा फोटो जोडा. मी तुमची तक्रार तयार करेन.\n\n*STATUS*: तुमच्या तक्रारी\n*START*: इथे सूचना मिळवा\n*STOP*: सूचना थांबवा\n*ENGLISH* / *हिंदी* / *मराठी*: भाषा बदला',
  review:
    '📝 *कृपया तुमची तक्रार तपासा*\n\n{{summary}}\n\nपाठवण्यासाठी *1* लिहा\nबदलण्यासाठी *2* लिहा\nरद्द करण्यासाठी *3* लिहा',
  privateReview:
    '🔒 *ही तक्रार खाजगी आहे*\n\nकृपया ती वेबसाइटवर तपासून पाठवा.\n\n{{link}}',
  submitted:
    '✅ *तक्रार नोंदवली*\n\nतुमचा क्रमांक *{{ref}}* आहे. माहितीसाठी कधीही STATUS लिहा.',
  offerUpdates: '🔔 तिची प्रत्येक सूचना इथे मिळवण्यासाठी *START* लिहा.',
  edit: 'काय बदलायचे आहे?',
  cancelled: 'तक्रारीचा मसुदा रद्द केला आहे. काहीही पाठवले नाही.',
  changed: 'त्या सारांशानंतर तक्रार बदलली आहे. नवीन सारांश हा आहे.',
  whichOne:
    'एकापेक्षा जास्त संदेश तुमच्या उत्तराची वाट पाहत आहेत. ज्या संदेशाला उत्तर द्यायचे आहे तो दाबून धरा, Reply निवडा आणि अंक पाठवा.',
  accepted: 'धन्यवाद. तक्रार {{ref}} बंद केली आहे.',
  disputed:
    'तक्रार {{ref}} पुन्हा उघडली आहे आणि वरिष्ठ अधिकाऱ्याकडे पाठवली आहे. अजून काय समस्या आहे ते लिहू शकता.',
  alreadyDone: 'याचे उत्तर आधीच दिले आहे.',
  resolutionChoices: 'काम झाले असेल तर *1*, समस्या कायम असेल तर *2* लिहा.',
  statusItem: '📄 *{{ref}}*\n{{status}} · अपेक्षित तारीख: {{dueDate}}',
  statusNone: 'इथे अजून तुमची एकही तक्रार नाही.',
  statusPrivate: 'तुमची एक खाजगी तक्रारही आहे. वाचण्यासाठी साइन इन करा.\n{{link}}',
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
  askName:
    '🙏 *समाधानमध्ये स्वागत आहे*, ही नांदेडची तक्रार हेल्पलाइन आहे.\n\nतक्रार घेण्यापूर्वी मी तुमच्या मोबाइल नंबरची पडताळणी करतो. हे फक्त एकदाच करायचे आहे.\n\nकृपया तुमचे *पूर्ण नाव* लिहा. मग मी SMS ने एक कोड पाठवेन.\n\n🚨 कोणी धोक्यात आहे का? *112* वर कॉल करा, आणि काय होत आहे ते इथेच सांगा.',
  nameUnclear: 'कृपया फक्त तुमचे नाव लिहा, उदा. सुनीता पाटील.',
  askNumber:
    'WhatsApp मला तुमचा नंबर दाखवत नाही. कृपया तुमचा *10 अंकी मोबाइल नंबर* लिहा. कोड त्यावर SMS ने पाठवेन.',
  numberUnclear:
    'हा मोबाइल नंबर बरोबर वाटत नाही. कृपया 10 अंक लिहा, उदा. 9876543210.',
  codeSent:
    '📩 {{end}} ने संपणाऱ्या नंबरवर SMS ने *6 अंकी कोड* पाठवला आहे. कृपया तो इथे लिहा. तो 5 मिनिटे चालेल.\n\nदुसऱ्या कोडसाठी *NEW* लिहा.',
  codeWrong:
    'कोड चुकीचा आहे किंवा जुना झाला आहे. कृपया SMS पाहून पुन्हा लिहा, किंवा दुसऱ्या कोडसाठी *NEW* लिहा.',
  codeNotSent:
    'आत्ता कोड पाठवता येत नाही. थोड्या वेळाने *NEW* लिहा. किंवा याच मोबाइल नंबरने वेबसाइटवर साइन इन करा आणि मग इथे परत या.\n\n{{link}}',
  verified:
    '✅ *धन्यवाद, {{name}}. तुमच्या नंबरची पडताळणी झाली.*\n\nआता तुम्ही इथे तक्रारी, फोटो आणि व्हॉइस नोट पाठवू शकता. याच नंबरने वेबसाइटवरही तुमच्या तक्रारी उघडतील.',
  verifyFirst:
    'कृपया आधी ही पडताळणी पूर्ण करा. मग फोटो किंवा व्हॉइस नोट पुन्हा पाठवा.',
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
