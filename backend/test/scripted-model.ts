import { MockLanguageModelV4 } from 'ai/test';

type Stream = Awaited<ReturnType<MockLanguageModelV4['doStream']>>['stream'];
type Part = Stream extends ReadableStream<infer P> ? P : never;

export type ScriptStep =
  | { say: string[]; until?: Promise<void> }
  | { call: string; input: object }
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
