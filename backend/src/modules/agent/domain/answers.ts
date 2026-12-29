import type { CaseDetail } from '@hackfusion/shared';

type Answer = CaseDetail['answers'][string];
interface Question {
  fieldId: string;
  type: 'TEXT' | 'INTEGER' | 'BOOLEAN' | 'ENUM';
}

/**
 * Models give every answer as text, which keeps the tool schema simple. This turns each one into
 * the type its question needs. A value that does not fit stays text, so the question stays open.
 */
export function parseAnswers(
  given: { questionId: string; answer: string }[],
  questions: Question[],
): Record<string, Answer> {
  const types = new Map(questions.map((q) => [q.fieldId, q.type]));
  return Object.fromEntries(
    given.flatMap(({ questionId, answer }) => {
      const type = types.get(questionId);
      return type ? [[questionId, parse(type, answer.trim())]] : [];
    }),
  );
}

function parse(type: Question['type'], text: string): Answer {
  if (type === 'INTEGER' && /^\d+$/.test(text)) return Number(text);
  if (type === 'BOOLEAN' && /^(yes|true)$/i.test(text)) return true;
  if (type === 'BOOLEAN' && /^(no|false)$/i.test(text)) return false;
  return text;
}
