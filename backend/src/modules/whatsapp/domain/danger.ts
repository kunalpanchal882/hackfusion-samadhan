/**
 * Words that show danger to a person, in English, Hindi, Marathi and Hinglish. A wrong match only
 * means that the assistant answers before the number is checked. Nothing is sent because of it.
 */
const DANGER = [
  /\b(knife|gun|pistol|weapon|acid attack|threat\w*|kill(ed|ing)?|murder\w*|rap(e|ed|ist)|molest\w*|harass\w*|stalk\w*|kidnap\w*|abduct\w*|assault\w*|beating|eve.?teasing|help me|in danger|urgent)\b/i,
  /\b(dhamk\w*|dhamak\w*|chaku|chaaku|maar (raha|rahe|dal|dega)|jaan se|chhed\w*|balatkar|apharan|khatre? (me|mein)|bachao|vachva)\b/i,
  /धमकी|धमका|चाकू|चाकु|सुरा घेऊन|बंदूक|पिस्तौल|पिस्तूल|मार रहा|मार रहे|मार डाल|मारपीट|मारहाण|मारून टाक|जान से|जिवे|छेड़|छेडछाड|छेड काढ|बलात्कार|अपहरण|पीछा कर|पाठलाग|खतरे में|धोक्यात|बचाओ|वाचवा/,
];

export const soundsDangerous = (text: string): boolean => {
  const plain = text.normalize('NFC');
  return DANGER.some((words) => words.test(plain));
};
