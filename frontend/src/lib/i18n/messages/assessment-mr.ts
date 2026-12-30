import type { AssessmentText } from "./assessment-en";

export const assessmentMr: AssessmentText = {
  feeling: "भावना",
  feelings: { CALM: "शांत", WORRIED: "चिंतित", UPSET: "त्रस्त", ANGRY: "संतप्त" },
  decision: "व्यक्ती का ठरवेल",
  answered: "स्वयंचलित उत्तर का दिले",
  rules: {
    "The settled cases do not answer this request":
      "जुन्या प्रकरणांतून याचे उत्तर मिळत नाही",
    "The case is protected":
      "हे खाजगी प्रकरण आहे",
    "The policy does not allow automatic answers here":
      "धोरण इथे स्वयंचलित उत्तराला परवानगी देत नाही",
    "The category is not in the active policy":
      "ही श्रेणी सध्याच्या धोरणात नाही",
    "A local rule requires review":
      "स्थानिक नियमानुसार तपासणी आवश्यक आहे",
    "The policy requires evidence from an officer":
      "धोरणानुसार अधिकाऱ्याचा पुरावा आवश्यक आहे",
    "No assessment is available":
      "AI ची तपासणी उपलब्ध नाही",
    "The text looks sensitive":
      "तक्रार संवेदनशील वाटते",
    "The text contains instructions to the system":
      "तक्रारीत सिस्टमसाठी सूचना आहेत",
    "The category may be wrong":
      "श्रेणी चुकीची असू शकते",
    "Someone must visit the place":
      "कोणीतरी तिथे जाऊन पाहायला हवे",
    "Another department may be needed":
      "दुसऱ्या विभागाची गरज असू शकते",
    "No confidence limit is set":
      "खात्रीची मर्यादा ठरलेली नाही",
    "A similar recent report needs a check":
      "अलीकडच्या सारख्या तक्रारीची तपासणी बाकी आहे",
    "Too few similar settled cases":
      "अशी सोडवलेली प्रकरणे फार कमी आहेत",
    "Routine request with enough settled examples":
      "नेहमीची विनंती, आणि अशी अनेक प्रकरणे सुटली आहेत",
  },
  unverified: "नंबरची पडताळणी झालेली नाही",
  noName: "नाव दिले नाही",
};
