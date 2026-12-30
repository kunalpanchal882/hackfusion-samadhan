# Hindi and Marathi review

For a native speaker of Hindi or Marathi. These texts were written with AI help and **no native speaker has checked them yet**.

## How to review

1. Read the English line, then the Hindi and Marathi ones.
2. Write **OK** in the last column, or the corrected text.
3. Check that it is polite, simple and natural for someone in Nanded, and that it means the same as the English.
4. Keep everything in double braces, such as `{{ref}}`, unchanged. The system fills it in. Department names are inserted in English.
5. Read the phone texts aloud. They are spoken, not shown.

| Language | Reviewed by | Date |
|---|---|---|
| Hindi | | |
| Marathi | | |

Texts in the app itself are in `frontend/src/lib/i18n/messages` and are not in this list. The texts below were copied from `backend/src/constants` on 30 December 2026. If one changes there, that file is right and this copy is old.

## 1. Newest messages: please start here

### case.in-review

| | Text | OK or correction |
|---|---|---|
| English | **An officer is checking your complaint**<br>An officer is checking complaint {{ref}} before work starts. It stays registered. | – |
| Hindi | **अधिकारी आपकी शिकायत की जांच कर रहे हैं**<br>काम शुरू होने से पहले एक अधिकारी शिकायत {{ref}} की जांच कर रहे हैं। आपकी शिकायत दर्ज रहेगी। |   |
| Marathi | **अधिकारी तुमची तक्रार तपासत आहेत**<br>काम सुरू होण्यापूर्वी एक अधिकारी तक्रार {{ref}} तपासत आहेत. तुमची तक्रार नोंदलेली राहील. |   |

### case.reviewed

| | Text | OK or correction |
|---|---|---|
| English | **Your complaint was checked**<br>Complaint {{ref}} was checked and is with {{department}}. | – |
| Hindi | **आपकी शिकायत की जांच हो गई**<br>शिकायत {{ref}} की जांच हो गई है और वह {{department}} के पास है। |   |
| Marathi | **तुमची तक्रार तपासली**<br>तक्रार {{ref}} तपासली असून ती {{department}} कडे आहे. |   |

### case.started

| | Text | OK or correction |
|---|---|---|
| English | **Work has started**<br>{{department}} has started work on complaint {{ref}}. | – |
| Hindi | **काम शुरू हुआ**<br>{{department}} ने शिकायत {{ref}} पर काम शुरू कर दिया है। |   |
| Marathi | **काम सुरू झाले**<br>{{department}} ने तक्रार {{ref}} वर काम सुरू केले आहे. |   |

### case.moved

| | Text | OK or correction |
|---|---|---|
| English | **Sent to another department**<br>Complaint {{ref}} is now with {{department}}. Your reference stays the same. Target date: {{dueDate}}. | – |
| Hindi | **दूसरे विभाग को भेजी गई**<br>शिकायत {{ref}} अब {{department}} के पास है। आपका संदर्भ क्रमांक वही रहेगा। लक्ष्य तिथि: {{dueDate}}। |   |
| Marathi | **दुसऱ्या विभागाकडे पाठवली**<br>तक्रार {{ref}} आता {{department}} कडे आहे. तुमचा संदर्भ क्रमांक तोच राहील. अपेक्षित तारीख: {{dueDate}}. |   |

### case.deadline

| | Text | OK or correction |
|---|---|---|
| English | **New target date**<br>The target date for complaint {{ref}} is now {{dueDate}}. | – |
| Hindi | **नई लक्ष्य तिथि**<br>शिकायत {{ref}} की लक्ष्य तिथि अब {{dueDate}} है। |   |
| Marathi | **नवीन अपेक्षित तारीख**<br>तक्रार {{ref}} ची अपेक्षित तारीख आता {{dueDate}} आहे. |   |

### case.grouped

| | Text | OK or correction |
|---|---|---|
| English | **Others reported this problem too**<br>Complaint {{ref}} was linked to other reports of the same problem. It keeps its own reference and updates. | – |
| Hindi | **यह समस्या अन्य लोगों ने भी बताई है**<br>शिकायत {{ref}} को इसी समस्या की अन्य शिकायतों से जोड़ा गया है। इसका संदर्भ क्रमांक और सूचनाएं अलग रहेंगी। |   |
| Marathi | **ही समस्या इतरांनीही कळवली आहे**<br>तक्रार {{ref}} याच समस्येच्या इतर तक्रारींशी जोडली आहे. तिचा संदर्भ क्रमांक आणि माहिती स्वतंत्र राहतील. |   |

### case.ungrouped

| | Text | OK or correction |
|---|---|---|
| English | **Your complaint is handled on its own**<br>Complaint {{ref}} is no longer linked to other reports. Your reference stays the same. | – |
| Hindi | **आपकी शिकायत अलग से देखी जाएगी**<br>शिकायत {{ref}} अब अन्य शिकायतों से जुड़ी नहीं है। आपका संदर्भ क्रमांक वही रहेगा। |   |
| Marathi | **तुमची तक्रार स्वतंत्रपणे हाताळली जाईल**<br>तक्रार {{ref}} आता इतर तक्रारींशी जोडलेली नाही. तुमचा संदर्भ क्रमांक तोच राहील. |   |

## 2. Other updates to citizens

### case.registered

| | Text | OK or correction |
|---|---|---|
| English | **Complaint registered**<br>Complaint {{ref}} is registered with {{department}}. Target date: {{dueDate}}. | – |
| Hindi | **शिकायत दर्ज हुई**<br>शिकायत {{ref}} {{department}} में दर्ज हो गई है। लक्ष्य तिथि: {{dueDate}}। |   |
| Marathi | **तक्रार नोंदवली**<br>तक्रार {{ref}} {{department}} कडे नोंदवली आहे. अपेक्षित तारीख: {{dueDate}}. |   |

### case.progress

| | Text | OK or correction |
|---|---|---|
| English | **New update**<br>There is a new update on complaint {{ref}}. | – |
| Hindi | **नई जानकारी**<br>शिकायत {{ref}} पर नई जानकारी है। |   |
| Marathi | **नवीन माहिती**<br>तक्रार {{ref}} बाबत नवीन माहिती आहे. |   |

### case.escalated

| | Text | OK or correction |
|---|---|---|
| English | **Sent for senior follow-up**<br>Complaint {{ref}} was sent to a higher officer. Your reference stays the same. | – |
| Hindi | **वरिष्ठ अधिकारी को भेजी गई**<br>शिकायत {{ref}} वरिष्ठ अधिकारी को भेजी गई है। आपका संदर्भ क्रमांक वही रहेगा। |   |
| Marathi | **वरिष्ठ अधिकाऱ्याकडे पाठवली**<br>तक्रार {{ref}} वरिष्ठ अधिकाऱ्याकडे पाठवली आहे. तुमचा संदर्भ क्रमांक तोच राहील. |   |

### case.resolved

| | Text | OK or correction |
|---|---|---|
| English | **Is the problem fixed?**<br>The department reports complaint {{ref}} as fixed. Please accept it, or tell us if the problem continues. | – |
| Hindi | **क्या समस्या हल हो गई?**<br>विभाग के अनुसार शिकायत {{ref}} हल हो गई है। कृपया स्वीकार करें, या समस्या बनी हो तो बताएं। |   |
| Marathi | **समस्या सुटली का?**<br>विभागाच्या मते तक्रार {{ref}} सोडवली आहे. कृपया मान्य करा, किंवा समस्या कायम असल्यास कळवा. |   |

### case.closed

| | Text | OK or correction |
|---|---|---|
| English | **Complaint closed**<br>Complaint {{ref}} is closed after your confirmation. | – |
| Hindi | **शिकायत बंद हुई**<br>आपकी पुष्टि के बाद शिकायत {{ref}} बंद कर दी गई है। |   |
| Marathi | **तक्रार बंद झाली**<br>तुमच्या पुष्टीनंतर तक्रार {{ref}} बंद केली आहे. |   |

### case.reopened

| | Text | OK or correction |
|---|---|---|
| English | **Complaint reopened**<br>Complaint {{ref}} is open again and was sent to a higher officer. | – |
| Hindi | **शिकायत फिर से खोली गई**<br>शिकायत {{ref}} फिर से खोली गई है और वरिष्ठ अधिकारी को भेजी गई है। |   |
| Marathi | **तक्रार पुन्हा उघडली**<br>तक्रार {{ref}} पुन्हा उघडली असून वरिष्ठ अधिकाऱ्याकडे पाठवली आहे. |   |

### details.requested

| | Text | OK or correction |
|---|---|---|
| English | **We need more details**<br>Complaint {{ref}} needs a few more details. It stays registered while you reply. | – |
| Hindi | **कुछ और जानकारी चाहिए**<br>शिकायत {{ref}} के लिए कुछ और जानकारी चाहिए। आपकी शिकायत दर्ज रहेगी। |   |
| Marathi | **आणखी माहिती हवी आहे**<br>तक्रार {{ref}} साठी आणखी माहिती हवी आहे. तुमची तक्रार नोंदलेली राहील. |   |

### reminder.details

| | Text | OK or correction |
|---|---|---|
| English | **Reminder: details needed**<br>We are still waiting for details on complaint {{ref}}. | – |
| Hindi | **याद दिलाना: जानकारी चाहिए**<br>शिकायत {{ref}} के लिए हमें अब भी जानकारी चाहिए। |   |
| Marathi | **आठवण: माहिती हवी आहे**<br>तक्रार {{ref}} साठी आम्हाला अजूनही माहिती हवी आहे. |   |

### reminder.resolution

| | Text | OK or correction |
|---|---|---|
| English | **Reminder: please confirm**<br>Is the problem in complaint {{ref}} fixed? It stays open for your reply. | – |
| Hindi | **याद दिलाना: कृपया पुष्टि करें**<br>क्या शिकायत {{ref}} की समस्या हल हो गई? हम आपके उत्तर की प्रतीक्षा कर रहे हैं। |   |
| Marathi | **आठवण: कृपया पुष्टी करा**<br>तक्रार {{ref}} ची समस्या सुटली का? आम्ही तुमच्या उत्तराची वाट पाहत आहोत. |   |

### reminder.draft

| | Text | OK or correction |
|---|---|---|
| English | **Your complaint is not sent yet**<br>Your draft is saved. Open it to finish and send it. | – |
| Hindi | **आपकी शिकायत अभी भेजी नहीं गई**<br>आपका मसौदा सुरक्षित है। पूरा करके भेजने के लिए इसे खोलें। |   |
| Marathi | **तुमची तक्रार अजून पाठवलेली नाही**<br>तुमचा मसुदा जतन केला आहे. पूर्ण करून पाठवण्यासाठी तो उघडा. |   |

### Private update

| | Text | OK or correction |
|---|---|---|
| English | **Private update**<br>You have a private update from Samadhan. Sign in to read it. | – |
| Hindi | **निजी सूचना**<br>समाधान से आपके लिए एक निजी सूचना है। पढ़ने के लिए साइन इन करें। |   |
| Marathi | **खाजगी सूचना**<br>समाधानकडून तुमच्यासाठी खाजगी सूचना आहे. वाचण्यासाठी साइन इन करा. |   |

### Assistant not available

| | Text | OK or correction |
|---|---|---|
| English | I cannot reply right now, but your message is saved. Please try again in a moment, or fill in the complaint form yourself. | – |
| Hindi | मैं अभी उत्तर नहीं दे पा रहा हूँ, पर आपका संदेश सुरक्षित है। कृपया थोड़ी देर में फिर प्रयास करें, या शिकायत फ़ॉर्म स्वयं भरें। |   |
| Marathi | मी आत्ता उत्तर देऊ शकत नाही, पण तुमचा संदेश जतन केला आहे. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा, किंवा तक्रार फॉर्म स्वतः भरा. |   |

## 3. Phone calls

The greeting mixes all three languages, because the caller has not chosen one yet:

> नमस्कार, समाधान हेल्पलाइनमध्ये आपले स्वागत आहे. मराठीसाठी 1 दाबा. हिंदी के लिए 2 दबाइए। For English, press 3. Or simply tell me what is wrong.

### start

| | Text | OK or correction |
|---|---|---|
| English | Thank you. What is the problem, and where is it? | – |
| Hindi | धन्यवाद। क्या समस्या है, और कहाँ है? |   |
| Marathi | धन्यवाद. काय समस्या आहे, आणि कुठे आहे? |   |

### oneMoment

| | Text | OK or correction |
|---|---|---|
| English | One moment.  | – |
| Hindi | एक क्षण।  |   |
| Marathi | एक क्षण.  |   |

### review

| | Text | OK or correction |
|---|---|---|
| English | This is your complaint. {{summary}}. | – |
| Hindi | आपकी शिकायत यह है। {{summary}}। |   |
| Marathi | तुमची तक्रार अशी आहे. {{summary}}. |   |

### reviewKeys

| | Text | OK or correction |
|---|---|---|
| English | To send it, press 1. To change something, press 2. To cancel, press 3. | – |
| Hindi | भेजने के लिए 1 दबाइए। कुछ बदलने के लिए 2 दबाइए। रद्द करने के लिए 3 दबाइए। |   |
| Marathi | पाठवण्यासाठी 1 दाबा. काही बदलण्यासाठी 2 दाबा. रद्द करण्यासाठी 3 दाबा. |   |

### reviewWhatsApp

| | Text | OK or correction |
|---|---|---|
| English | To go on with it on WhatsApp, press 4. | – |
| Hindi | WhatsApp पर आगे बढ़ने के लिए 4 दबाइए। |   |
| Marathi | WhatsApp वर पुढे जाण्यासाठी 4 दाबा. |   |

### edit

| | Text | OK or correction |
|---|---|---|
| English | What should I change? | – |
| Hindi | क्या बदलना है? |   |
| Marathi | काय बदलायचे आहे? |   |

### cancelled

| | Text | OK or correction |
|---|---|---|
| English | The complaint is cancelled. Nothing was sent. Can I help with something else? | – |
| Hindi | शिकायत रद्द कर दी गई। कुछ भी भेजा नहीं गया। क्या कोई और मदद चाहिए? |   |
| Marathi | तक्रार रद्द केली आहे. काहीही पाठवले नाही. आणखी काही मदत हवी आहे का? |   |

### changed

| | Text | OK or correction |
|---|---|---|
| English | The complaint has changed. Please listen to it again. | – |
| Hindi | शिकायत बदल गई है। कृपया इसे फिर से सुन लीजिए। |   |
| Marathi | तक्रार बदलली आहे. कृपया ती पुन्हा ऐका. |   |

### codeSent

| | Text | OK or correction |
|---|---|---|
| English | First I must check your phone. I sent a six digit code by SMS to the number ending in {{end}}. Type it on the keypad. Do not say it aloud. To stop, press 0. | – |
| Hindi | पहले मुझे आपके फ़ोन की पुष्टि करनी है। {{end}} पर समाप्त होने वाले नंबर पर SMS से छह अंकों का कोड भेजा है। इसे कीपैड पर दबाइए। बोलिए मत। रोकने के लिए 0 दबाइए। |   |
| Marathi | आधी मला तुमच्या फोनची पडताळणी करायची आहे. {{end}} ने संपणाऱ्या नंबरवर SMS ने सहा अंकी कोड पाठवला आहे. तो कीपॅडवर दाबा. बोलू नका. थांबवण्यासाठी 0 दाबा. |   |

### codeOnKeypad

| | Text | OK or correction |
|---|---|---|
| English | Please type the six digit code on the keypad. Do not say it. To stop, press 0. | – |
| Hindi | कृपया छह अंकों का कोड कीपैड पर दबाइए। बोलिए मत। रोकने के लिए 0 दबाइए। |   |
| Marathi | कृपया सहा अंकी कोड कीपॅडवर दाबा. बोलू नका. थांबवण्यासाठी 0 दाबा. |   |

### codeMore

| | Text | OK or correction |
|---|---|---|
| English | Please type the remaining digits. | – |
| Hindi | कृपया बाकी अंक दबाइए। |   |
| Marathi | कृपया उरलेले अंक दाबा. |   |

### codeWrong

| | Text | OK or correction |
|---|---|---|
| English | That code is not right. Please type it again. | – |
| Hindi | यह कोड सही नहीं है। कृपया फिर से दबाइए। |   |
| Marathi | हा कोड बरोबर नाही. कृपया पुन्हा दाबा. |   |

### codeFailed

| | Text | OK or correction |
|---|---|---|
| English | I could not check your phone, so the complaint is not sent. Please call again or use the website. | – |
| Hindi | आपके फ़ोन की पुष्टि नहीं हो सकी, इसलिए शिकायत नहीं भेजी गई। कृपया फिर से कॉल करें या वेबसाइट का उपयोग करें। |   |
| Marathi | तुमच्या फोनची पडताळणी झाली नाही, म्हणून तक्रार पाठवली नाही. कृपया पुन्हा कॉल करा किंवा वेबसाइट वापरा. |   |

### codeNotSent

| | Text | OK or correction |
|---|---|---|
| English | I cannot send a code to this number now, so I cannot send the complaint. Please try again later or use the website. | – |
| Hindi | अभी इस नंबर पर कोड नहीं भेज सकते, इसलिए शिकायत नहीं भेज सकते। कृपया बाद में प्रयास करें या वेबसाइट का उपयोग करें। |   |
| Marathi | आत्ता या नंबरवर कोड पाठवता येत नाही, म्हणून तक्रार पाठवता येत नाही. कृपया नंतर प्रयत्न करा किंवा वेबसाइट वापरा. |   |

### codeStopped

| | Text | OK or correction |
|---|---|---|
| English | All right. Your complaint is not sent yet. | – |
| Hindi | ठीक है। आपकी शिकायत अभी भेजी नहीं गई है। |   |
| Marathi | ठीक आहे. तुमची तक्रार अजून पाठवलेली नाही. |   |

### verified

| | Text | OK or correction |
|---|---|---|
| English | Thank you, your phone is checked. | – |
| Hindi | धन्यवाद, आपके फ़ोन की पुष्टि हो गई। |   |
| Marathi | धन्यवाद, तुमच्या फोनची पडताळणी झाली. |   |

### submitted

| | Text | OK or correction |
|---|---|---|
| English | Your complaint is registered. The number is {{ref}}. Again, {{ref}}. | – |
| Hindi | आपकी शिकायत दर्ज हो गई है। क्रमांक है {{ref}}। फिर से, {{ref}}। |   |
| Marathi | तुमची तक्रार नोंदवली आहे. क्रमांक आहे {{ref}}. पुन्हा सांगतो, {{ref}}. |   |

### offerUpdates

| | Text | OK or correction |
|---|---|---|
| English | Do you want updates about it on WhatsApp? Press 1 for yes, or 2 for no. | – |
| Hindi | क्या आपको इसकी सूचनाएँ WhatsApp पर चाहिए? हाँ के लिए 1, नहीं के लिए 2 दबाइए। |   |
| Marathi | तिच्या सूचना WhatsApp वर हव्या आहेत का? हो साठी 1, नाही साठी 2 दाबा. |   |

### offerContinue

| | Text | OK or correction |
|---|---|---|
| English | I can send you a WhatsApp message on this number, so you can go on there and add a photo. Press 1 for yes, or 2 for no. | – |
| Hindi | मैं इसी नंबर पर WhatsApp संदेश भेज सकता हूँ, ताकि आप वहाँ आगे बढ़ें और फ़ोटो जोड़ें। हाँ के लिए 1, नहीं के लिए 2 दबाइए। |   |
| Marathi | मी याच नंबरवर WhatsApp संदेश पाठवू शकतो, म्हणजे तुम्ही तिथे पुढे जाऊन फोटो जोडू शकता. हो साठी 1, नाही साठी 2 दाबा. |   |

### updatesOn

| | Text | OK or correction |
|---|---|---|
| English | You will get updates on WhatsApp. Can I help with something else? | – |
| Hindi | आपको WhatsApp पर सूचनाएँ मिलेंगी। क्या कोई और मदद चाहिए? |   |
| Marathi | तुम्हाला WhatsApp वर सूचना मिळतील. आणखी काही मदत हवी आहे का? |   |

### moved

| | Text | OK or correction |
|---|---|---|
| English | I sent you a message on WhatsApp. Answer it to go on with the same complaint. You can hang up now. | – |
| Hindi | मैंने WhatsApp पर संदेश भेज दिया है। उसी शिकायत को आगे बढ़ाने के लिए उसका उत्तर दीजिए। अब आप कॉल काट सकते हैं। |   |
| Marathi | मी WhatsApp वर संदेश पाठवला आहे. तीच तक्रार पुढे नेण्यासाठी त्याला उत्तर द्या. आता तुम्ही कॉल बंद करू शकता. |   |

### whatsappFailed

| | Text | OK or correction |
|---|---|---|
| English | WhatsApp is not available now. We can finish the complaint here. | – |
| Hindi | WhatsApp अभी उपलब्ध नहीं है। हम शिकायत यहीं पूरी कर सकते हैं। |   |
| Marathi | WhatsApp आत्ता उपलब्ध नाही. आपण तक्रार इथेच पूर्ण करू शकतो. |   |

### declined

| | Text | OK or correction |
|---|---|---|
| English | All right. Can I help with something else? | – |
| Hindi | ठीक है। क्या कोई और मदद चाहिए? |   |
| Marathi | ठीक आहे. आणखी काही मदत हवी आहे का? |   |

### keysUnclear

| | Text | OK or correction |
|---|---|---|
| English | I did not understand those keys. Please tell me in words. | – |
| Hindi | मैं ये बटन समझ नहीं पाया। कृपया बोलकर बताइए। |   |
| Marathi | मला ही बटणे समजली नाहीत. कृपया बोलून सांगा. |   |

### problem

| | Text | OK or correction |
|---|---|---|
| English | Something went wrong. Please say that again. | – |
| Hindi | कुछ गड़बड़ हो गई। कृपया फिर से बोलिए। |   |
| Marathi | काहीतरी चूक झाली. कृपया पुन्हा बोला. |   |

## 4. WhatsApp

### help

| | Text | OK or correction |
|---|---|---|
| English | Samadhan helpline. Write or say what is wrong and where, and I will prepare your complaint.<br><br>STATUS: your complaints<br>STOP: pause WhatsApp updates<br>START: get updates here<br>ENGLISH / हिंदी / मराठी: change language | – |
| Hindi | समाधान हेल्पलाइन। क्या समस्या है और कहाँ है, यह लिखें या बोलें। मैं आपकी शिकायत तैयार करूँगा।<br><br>STATUS: आपकी शिकायतें<br>STOP: WhatsApp सूचनाएँ रोकें<br>START: यहाँ सूचनाएँ पाएँ<br>ENGLISH / हिंदी / मराठी: भाषा बदलें |   |
| Marathi | समाधान हेल्पलाइन. काय समस्या आहे आणि कुठे आहे ते लिहा किंवा बोला. मी तुमची तक्रार तयार करेन.<br><br>STATUS: तुमच्या तक्रारी<br>STOP: WhatsApp सूचना थांबवा<br>START: इथे सूचना मिळवा<br>ENGLISH / हिंदी / मराठी: भाषा बदला |   |

### review

| | Text | OK or correction |
|---|---|---|
| English | Please check your complaint:<br><br>{{summary}}<br><br>Reply 1 to send it, 2 to change something, or 3 to cancel it. | – |
| Hindi | कृपया अपनी शिकायत देख लें:<br><br>{{summary}}<br><br>भेजने के लिए 1, बदलने के लिए 2 या रद्द करने के लिए 3 लिखें। |   |
| Marathi | कृपया तुमची तक्रार तपासा:<br><br>{{summary}}<br><br>पाठवण्यासाठी 1, बदलण्यासाठी 2 किंवा रद्द करण्यासाठी 3 लिहा. |   |

### verify

| | Text | OK or correction |
|---|---|---|
| English | Your complaint is ready. Open this private link to verify your phone and send it. Do not share the link.<br>{{link}} | – |
| Hindi | आपकी शिकायत तैयार है। फ़ोन की पुष्टि करके इसे भेजने के लिए यह निजी लिंक खोलें। लिंक किसी को न दें।<br>{{link}} |   |
| Marathi | तुमची तक्रार तयार आहे. फोनची पडताळणी करून ती पाठवण्यासाठी ही खाजगी लिंक उघडा. लिंक कोणालाही देऊ नका.<br>{{link}} |   |

### privateReview

| | Text | OK or correction |
|---|---|---|
| English | This complaint is private. Please check and send it on the website.<br>{{link}} | – |
| Hindi | यह शिकायत निजी है। कृपया इसे वेबसाइट पर देखकर भेजें।<br>{{link}} |   |
| Marathi | ही तक्रार खाजगी आहे. कृपया ती वेबसाइटवर तपासून पाठवा.<br>{{link}} |   |

### submitted

| | Text | OK or correction |
|---|---|---|
| English | Complaint {{ref}} is registered. Reply STATUS any time. | – |
| Hindi | शिकायत {{ref}} दर्ज हो गई है। जानकारी के लिए कभी भी STATUS लिखें। |   |
| Marathi | तक्रार {{ref}} नोंदवली आहे. माहितीसाठी कधीही STATUS लिहा. |   |

### offerUpdates

| | Text | OK or correction |
|---|---|---|
| English | Reply START to get updates about it here. | – |
| Hindi | इसकी सूचनाएँ यहाँ पाने के लिए START लिखें। |   |
| Marathi | तिच्या सूचना इथे मिळवण्यासाठी START लिहा. |   |

### edit

| | Text | OK or correction |
|---|---|---|
| English | What should I change? | – |
| Hindi | क्या बदलना है? |   |
| Marathi | काय बदलायचे आहे? |   |

### cancelled

| | Text | OK or correction |
|---|---|---|
| English | The draft is cancelled. Nothing was sent. | – |
| Hindi | शिकायत का मसौदा रद्द कर दिया गया। कुछ भी भेजा नहीं गया। |   |
| Marathi | तक्रारीचा मसुदा रद्द केला आहे. काहीही पाठवले नाही. |   |

### changed

| | Text | OK or correction |
|---|---|---|
| English | The complaint changed since that summary. Here is the new one. | – |
| Hindi | उस सारांश के बाद शिकायत बदल गई है। नया सारांश यह है। |   |
| Marathi | त्या सारांशानंतर तक्रार बदलली आहे. नवीन सारांश हा आहे. |   |

### whichOne

| | Text | OK or correction |
|---|---|---|
| English | More than one message is waiting for your answer. Press and hold the one you mean, choose Reply, and send the number. | – |
| Hindi | एक से अधिक संदेश आपके उत्तर की प्रतीक्षा में हैं। जिस संदेश का उत्तर देना है उसे दबाकर रखें, Reply चुनें और अंक भेजें। |   |
| Marathi | एकापेक्षा जास्त संदेश तुमच्या उत्तराची वाट पाहत आहेत. ज्या संदेशाला उत्तर द्यायचे आहे तो दाबून धरा, Reply निवडा आणि अंक पाठवा. |   |

### accepted

| | Text | OK or correction |
|---|---|---|
| English | Thank you. Complaint {{ref}} is closed. | – |
| Hindi | धन्यवाद। शिकायत {{ref}} बंद कर दी गई है। |   |
| Marathi | धन्यवाद. तक्रार {{ref}} बंद केली आहे. |   |

### disputed

| | Text | OK or correction |
|---|---|---|
| English | Complaint {{ref}} is open again and went to a higher officer. You can write what is still wrong. | – |
| Hindi | शिकायत {{ref}} फिर से खोल दी गई है और वरिष्ठ अधिकारी को भेजी गई है। अब भी क्या समस्या है, यह लिख सकते हैं। |   |
| Marathi | तक्रार {{ref}} पुन्हा उघडली आहे आणि वरिष्ठ अधिकाऱ्याकडे पाठवली आहे. अजून काय समस्या आहे ते लिहू शकता. |   |

### alreadyDone

| | Text | OK or correction |
|---|---|---|
| English | This was already answered. | – |
| Hindi | इसका उत्तर पहले ही दिया जा चुका है। |   |
| Marathi | याचे उत्तर आधीच दिले आहे. |   |

### resolutionChoices

| | Text | OK or correction |
|---|---|---|
| English | Reply 1 if it is fixed, or 2 if the problem continues. | – |
| Hindi | काम हो गया हो तो 1, समस्या बनी हो तो 2 लिखें। |   |
| Marathi | काम झाले असेल तर 1, समस्या कायम असेल तर 2 लिहा. |   |

### statusItem

| | Text | OK or correction |
|---|---|---|
| English | {{ref}}: {{status}}. Target date: {{dueDate}} | – |
| Hindi | {{ref}}: {{status}}। लक्ष्य तिथि: {{dueDate}} |   |
| Marathi | {{ref}}: {{status}}. अपेक्षित तारीख: {{dueDate}} |   |

### statusNone

| | Text | OK or correction |
|---|---|---|
| English | You have no complaints here yet. | – |
| Hindi | यहाँ अभी आपकी कोई शिकायत नहीं है। |   |
| Marathi | इथे अजून तुमची एकही तक्रार नाही. |   |

### statusPrivate

| | Text | OK or correction |
|---|---|---|
| English | You also have a private complaint. Sign in to read it.<br>{{link}} | – |
| Hindi | आपकी एक निजी शिकायत भी है। पढ़ने के लिए साइन इन करें।<br>{{link}} |   |
| Marathi | तुमची एक खाजगी तक्रारही आहे. वाचण्यासाठी साइन इन करा.<br>{{link}} |   |

### statusVerify

| | Text | OK or correction |
|---|---|---|
| English | To see your complaints, sign in once on the website with this mobile number.<br>{{link}} | – |
| Hindi | अपनी शिकायतें देखने के लिए वेबसाइट पर इसी मोबाइल नंबर से एक बार साइन इन करें।<br>{{link}} |   |
| Marathi | तुमच्या तक्रारी पाहण्यासाठी वेबसाइटवर याच मोबाइल नंबरने एकदा साइन इन करा.<br>{{link}} |   |

### stopped

| | Text | OK or correction |
|---|---|---|
| English | WhatsApp updates are paused. Your complaints stay active. | – |
| Hindi | WhatsApp सूचनाएँ रोक दी गई हैं। आपकी शिकायतें चालू रहेंगी। |   |
| Marathi | WhatsApp सूचना थांबवल्या आहेत. तुमच्या तक्रारी सुरू राहतील. |   |

### started

| | Text | OK or correction |
|---|---|---|
| English | You will get updates about your complaints here. | – |
| Hindi | आपकी शिकायतों की सूचनाएँ यहाँ मिलेंगी। |   |
| Marathi | तुमच्या तक्रारींच्या सूचना इथे मिळतील. |   |

### language

| | Text | OK or correction |
|---|---|---|
| English | I will answer in English. | – |
| Hindi | मैं हिंदी में उत्तर दूँगा। |   |
| Marathi | मी मराठीत उत्तर देईन. |   |

### fileSaved

| | Text | OK or correction |
|---|---|---|
| English | The file is added to your complaint. You can send more, or tell me about the problem. | – |
| Hindi | फ़ाइल आपकी शिकायत में जोड़ दी गई है। आप और भेज सकते हैं, या समस्या बता सकते हैं। |   |
| Marathi | फाइल तुमच्या तक्रारीत जोडली आहे. आणखी पाठवू शकता किंवा समस्या सांगू शकता. |   |

### fileFailed

| | Text | OK or correction |
|---|---|---|
| English | That file could not be saved. Send a photo, PDF, voice note or short video of up to 15 MB. | – |
| Hindi | फ़ाइल सहेजी नहीं जा सकी। 15 MB तक की फ़ोटो, PDF, वॉइस नोट या छोटा वीडियो भेजें। |   |
| Marathi | फाइल जतन करता आली नाही. 15 MB पर्यंतचा फोटो, PDF, व्हॉइस नोट किंवा छोटा व्हिडिओ पाठवा. |   |

### voiceFailed

| | Text | OK or correction |
|---|---|---|
| English | I saved your voice note but could not understand it. Please write it, or record it again. | – |
| Hindi | वॉइस नोट सहेज लिया है, पर समझ नहीं पाया। कृपया लिखें या फिर से रिकॉर्ड करें। |   |
| Marathi | व्हॉइस नोट जतन केली, पण समजली नाही. कृपया लिहा किंवा पुन्हा रेकॉर्ड करा. |   |

### tooMany

| | Text | OK or correction |
|---|---|---|
| English | That is a lot of messages. Please wait a few minutes. | – |
| Hindi | बहुत सारे संदेश आ गए हैं। कृपया कुछ मिनट रुकें। |   |
| Marathi | खूप संदेश आले आहेत. कृपया काही मिनिटे थांबा. |   |

### problem

| | Text | OK or correction |
|---|---|---|
| English | Something went wrong. Please try again in a moment. | – |
| Hindi | कुछ गड़बड़ हो गई। कृपया थोड़ी देर में फिर प्रयास करें। |   |
| Marathi | काहीतरी चूक झाली. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा. |   |

### handoff

| | Text | OK or correction |
|---|---|---|
| English | Samadhan here. You asked to continue on WhatsApp. Write here to go on with your complaint. You can also send a photo. Reply STOP to pause updates. | – |
| Hindi | समाधान से संदेश। आपने WhatsApp पर आगे बढ़ने को कहा था। अपनी शिकायत जारी रखने के लिए यहाँ लिखें। फ़ोटो भी भेज सकते हैं। सूचनाएँ रोकने के लिए STOP लिखें। |   |
| Marathi | समाधानकडून संदेश. तुम्ही WhatsApp वर पुढे जाण्यास सांगितले होते. तक्रार पुढे नेण्यासाठी इथे लिहा. फोटोही पाठवू शकता. सूचना थांबवण्यासाठी STOP लिहा. |   |
