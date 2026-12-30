import { MockEmbeddingModelV4, MockLanguageModelV4 } from 'ai/test';

type Stream = Awaited<ReturnType<MockLanguageModelV4['doStream']>>['stream'];
type Part = Stream extends ReadableStream<infer P> ? P : never;

export type ScriptStep =
  | { say: string[]; until?: Promise<void> }
  | { call: string; input: object; before?: string }
  | { fail: true; after?: string };

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 5, text: 5, reasoning: 0 },
};

/** A model that follows a script: one entry per model call. */
export function scriptedModel(...script: ScriptStep[]) {
  let position = 0;
  return new MockLanguageModelV4({
    modelId: 'scripted',
    doStream: () => {
      const step = script[position++];
      if (!step) throw new Error('The script has no more steps');
      return Promise.resolve({
        stream: new ReadableStream<Part>({
          async start(controller) {
            const finish = (unified: 'stop' | 'tool-calls') =>
              controller.enqueue({
                type: 'finish',
                finishReason: { unified, raw: undefined },
                usage,
              });
            if ('call' in step) {
              if (step.before) {
                controller.enqueue({ type: 'text-start', id: '0' });
                controller.enqueue({
                  type: 'text-delta',
                  id: '0',
                  delta: step.before,
                });
                controller.enqueue({ type: 'text-end', id: '0' });
              }
              controller.enqueue({
                type: 'tool-call',
                toolCallId: `call-${position}`,
                toolName: step.call,
                input: JSON.stringify(step.input),
              });
              finish('tool-calls');
            } else {
              const words = 'say' in step ? step.say : [step.after ?? ''];
              controller.enqueue({ type: 'text-start', id: '1' });
              for (const [index, delta] of words.entries()) {
                if (index > 0 && 'until' in step) await step.until;
                if (delta) {
                  controller.enqueue({ type: 'text-delta', id: '1', delta });
                }
              }
              if ('fail' in step) {
                controller.enqueue({
                  type: 'error',
                  error: new Error('secret provider detail'),
                });
              } else {
                controller.enqueue({ type: 'text-end', id: '1' });
              }
              finish('stop');
            }
            controller.close();
          },
        }),
      });
    },
  });
}

/** Answers each structured request with the next value. Throws an entry that is an error. */
export function structuredModel(...answers: (object | Error)[]) {
  let position = 0;
  return new MockLanguageModelV4({
    modelId: 'scripted',
    doGenerate: () => {
      const answer = answers[position++];
      if (!answer) throw new Error('The script has no more answers');
      if (answer instanceof Error) throw answer;
      return Promise.resolve({
        content: [{ type: 'text', text: JSON.stringify(answer) }],
        finishReason: { unified: 'stop', raw: undefined },
        usage,
        warnings: [],
      });
    },
  });
}

const TOPICS = ['water', 'road', 'certificate'];

/** Texts about the same topic get nearly the same vector. */
export const vectorFor = (text: string): number[] => {
  const vector = new Array<number>(1536).fill(0);
  const topic = TOPICS.findIndex((word) => text.toLowerCase().includes(word));
  vector[topic + 1] = 1;
  vector[100 + (text.length % 50)] = 0.2;
  return vector;
};

export const topicEmbedding = () =>
  new MockEmbeddingModelV4({
    doEmbed: ({ values }) =>
      Promise.resolve({ embeddings: values.map(vectorFor), warnings: [] }),
  });
