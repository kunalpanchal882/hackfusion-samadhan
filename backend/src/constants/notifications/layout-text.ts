import type { Language } from '@hackfusion/shared';

/** Words around an update. Hindi and Marathi need a native speaker's review before public use. */
const EN = {
  sender: 'Samadhan',
  reference: 'Complaint number',
  status: 'Status',
  department: 'Department',
  dueDate: 'Target date',
  next: 'What happens next',
  openCase: 'Open my complaint',
  open: 'Open Samadhan',
  whyCitizen:
    'You get this because you asked for updates by email. You can stop them any time in your Samadhan profile.',
  whyStaff: 'You get this because of your work on Samadhan.',
};
export type LayoutText = typeof EN;

const HI: LayoutText = {
  sender: 'समाधान',
  reference: 'शिकायत क्रमांक',
  status: 'स्थिति',
  department: 'विभाग',
  dueDate: 'लक्ष्य तिथि',
  next: 'आगे क्या होगा',
  openCase: 'मेरी शिकायत देखें',
  open: 'समाधान खोलें',
  whyCitizen:
    'आपने ईमेल पर सूचनाएँ माँगी थीं, इसलिए यह संदेश मिला है। आप इन्हें समाधान प्रोफ़ाइल में कभी भी बंद कर सकते हैं।',
  whyStaff: 'समाधान पर आपके काम के कारण यह संदेश मिला है।',
};

const MR: LayoutText = {
  sender: 'समाधान',
  reference: 'तक्रार क्रमांक',
  status: 'स्थिती',
  department: 'विभाग',
  dueDate: 'अपेक्षित तारीख',
  next: 'पुढे काय होईल',
  openCase: 'माझी तक्रार पहा',
  open: 'समाधान उघडा',
  whyCitizen:
    'तुम्ही ईमेलवर सूचना मागितल्या होत्या, म्हणून हा संदेश मिळाला आहे. तुम्ही त्या समाधान प्रोफाइलमध्ये कधीही बंद करू शकता.',
  whyStaff: 'समाधानवरील तुमच्या कामामुळे हा संदेश मिळाला आहे.',
};

export const LAYOUT_TEXT: Record<Language, LayoutText> = { EN, HI, MR };
