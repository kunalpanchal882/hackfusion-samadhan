export interface Turn {
  role: 'user' | 'assistant';
  text: string;
}

/** Joins caption fragments into turns. A turn ends when the other side starts or when taken. */
export class TranscriptBuffer {
  private open: Turn | null = null;

  /** Returns the turn that just ended, if any. */
  add(role: Turn['role'], delta: string): Turn | null {
    const ended = this.open && this.open.role !== role ? this.take() : null;
    this.open = { role, text: (this.open?.text ?? '') + delta };
    return ended;
  }

  /** Ends the current turn, for example when the call closes. */
  take(): Turn | null {
    const turn = this.open;
    this.open = null;
    const text = turn?.text.trim();
    return turn && text ? { role: turn.role, text } : null;
  }
}

/** Splits at sentence ends, so each part can be spoken on its own. */
export function splitForSpeech(text: string, maxLength: number): string[] {
  const parts: string[] = [];
  let current = '';
  for (const sentence of text.match(/[^.!?।]+[.!?।]*\s*/g) ?? []) {
    if (current && current.length + sentence.length > maxLength) {
      parts.push(current.trim());
      current = '';
    }
    current += sentence;
  }
  if (current.trim()) parts.push(current.trim());
  return parts.flatMap(
    (part) => part.match(new RegExp(`.{1,${maxLength}}`, 'gsu')) ?? [],
  );
}
