import type { Language } from '@hackfusion/shared';

/** Used when the model is unavailable. The citizen's message is already saved. */
export const AGENT_FALLBACK: Record<Language, string> = {
  EN: 'I cannot reply right now, but your message is saved. Please try again in a moment, or fill in the complaint form yourself.',
  HI: 'मैं अभी उत्तर नहीं दे पा रहा हूँ, पर आपका संदेश सुरक्षित है। कृपया थोड़ी देर में फिर प्रयास करें, या शिकायत फ़ॉर्म स्वयं भरें।',
  MR: 'मी आत्ता उत्तर देऊ शकत नाही, पण तुमचा संदेश जतन केला आहे. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा, किंवा तक्रार फॉर्म स्वतः भरा.',
};
