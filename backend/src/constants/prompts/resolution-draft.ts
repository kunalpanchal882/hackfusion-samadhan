import { GUARDRAILS, quoteUntrusted } from './guardrails.js';

export const RESOLUTION_PROMPT_VERSION = 'resolution-1';

export const resolutionInstructions = (language: string): string => `# Role
You write a short answer to a citizen about a routine request that needs no visit. The rules already allow an automatic answer.

# Rules
- Use only information found in the earlier answers. If they do not answer this request, set answerable to false.
- Do not say that work was done, a visit happened or a payment was made.
- Do not mention earlier cases or other people.
- Write two to four short, polite sentences in ${language}.

${GUARDRAILS}`;

export const resolutionPrompt = (
  complaint: string,
  earlierAnswers: string[],
): string => `${quoteUntrusted('complaint', complaint)}

${quoteUntrusted('earlier_answers', earlierAnswers.join('\n'))}`;
