import type { AssessmentText } from "./assessment-en";

export const assessmentHi: AssessmentText = {
  feeling: "भावना",
  feelings: { CALM: "शांत", WORRIED: "चिंतित", UPSET: "परेशान", ANGRY: "नाराज़" },
  decision: "व्यक्ति क्यों तय करेगा",
  answered: "स्वचालित उत्तर क्यों दिया गया",
  rules: {
    "The settled cases do not answer this request":
      "पुराने मामलों से इसका उत्तर नहीं मिलता",
    "The case is protected":
      "यह गोपनीय मामला है",
    "The policy does not allow automatic answers here":
      "नीति यहाँ स्वचालित उत्तर की अनुमति नहीं देती",
    "The category is not in the active policy":
      "यह श्रेणी मौजूदा नीति में नहीं है",
    "A local rule requires review":
      "स्थानीय नियम के अनुसार जाँच ज़रूरी है",
    "The policy requires evidence from an officer":
      "नीति के अनुसार अधिकारी का प्रमाण ज़रूरी है",
    "No assessment is available":
      "AI की जाँच उपलब्ध नहीं है",
    "The text looks sensitive":
      "शिकायत संवेदनशील लगती है",
    "The text contains instructions to the system":
      "शिकायत में सिस्टम के लिए निर्देश हैं",
    "The category may be wrong":
      "श्रेणी गलत हो सकती है",
    "Someone must visit the place":
      "किसी को वहाँ जाकर देखना होगा",
    "Another department may be needed":
      "दूसरे विभाग की ज़रूरत हो सकती है",
    "No confidence limit is set":
      "भरोसे की सीमा तय नहीं है",
    "A similar recent report needs a check":
      "हाल की मिलती-जुलती शिकायत की जाँच बाकी है",
    "Too few similar settled cases":
      "ऐसे सुलझे हुए मामले बहुत कम हैं",
    "Routine request with enough settled examples":
      "सामान्य अनुरोध, और ऐसे कई मामले सुलझ चुके हैं",
  },
  unverified: "नंबर की पुष्टि नहीं हुई",
  noName: "नाम नहीं दिया",
};
