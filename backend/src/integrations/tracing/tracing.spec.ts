import { InMemorySpanExporter } from '@opentelemetry/sdk-trace';
import { generateText, isStepCount, tool, ToolLoopAgent } from 'ai';
import { z } from 'zod';
import {
  scriptedModel,
  structuredModel,
} from '../../../test/scripted-model.js';
import { langfuse, startWith, traceRun, traceStep } from './tracing.js';

const run = {
  name: 'Complaint decision',
  type: 'chain',
  sessionId: 'conversation-1',
} as const;
const quiet = { recordInputs: false, recordOutputs: false };

describe('traces', () => {
  // The real processor. Only the network step is replaced.
  const exporter = new InMemorySpanExporter();
  const processor = langfuse({
    publicKey: 'pk-test',
    secretKey: 'sk-test',
    exporter: exporter as never,
    exportMode: 'immediate',
  });
  const sdk = startWith(processor);
  afterAll(() => sdk.shutdown());

  it('record the run and its model calls, but none of the text', async () => {
    let traceId: string | null = null;
    await traceRun(run, 'run-1', async (id) => {
      traceId = id;
      await traceStep(
        { name: 'gate', type: 'guardrail', input: { limit: 0.85 } },
        () => Promise.resolve('secret result'),
        () => ({ why: 'Someone must visit the place', call: '9876543210' }),
      );
      await generateText({
        model: structuredModel({ secretAnswer: 1 }),
        instructions: 'secret instructions',
        prompt: 'secret complaint by Suresh',
        telemetry: quiet,
      });
      const agent = new ToolLoopAgent({
        model: scriptedModel(
          { call: 'save', input: { text: 'secret tool input' } },
          { say: ['secret reply'] },
        ),
        tools: {
          save: tool({
            inputSchema: z.object({ text: z.string() }),
            execute: () => 'secret tool result',
          }),
        },
        stopWhen: isStepCount(3),
        telemetry: quiet,
      });
      const result = await agent.stream({ prompt: 'secret question' });
      await result.consumeStream();
    });
    await processor.forceFlush();
    const spans = exporter.getFinishedSpans();
    expect(spans.length).toBeGreaterThan(3);
    expect(new Set(spans.map((span) => span.spanContext().traceId))).toEqual(
      new Set([traceId]),
    );
    expect(JSON.stringify(spans[0].resource.attributes)).not.toMatch(
      /process\.|host\./,
    );
    const recorded = JSON.stringify(
      spans.map(({ name, attributes, events, status }) => ({
        name,
        attributes,
        events,
        status,
      })),
    );
    expect(recorded).toContain('run-1');
    // The reason is readable, and a phone number is removed even if a step shows one.
    expect(recorded).toContain('Someone must visit the place');
    expect(recorded).not.toContain('9876543210');
    // Every span belongs to the conversation, also those of the model library.
    for (const { attributes } of spans) {
      expect(attributes['session.id']).toBe('conversation-1');
    }
    expect(recorded).not.toMatch(/secret|Suresh/);
  });

  it('names a failure without its message', async () => {
    exporter.reset();
    await expect(
      traceRun(run, 'run-2', () =>
        Promise.reject(new TypeError('secret detail')),
      ),
    ).rejects.toThrow();
    await processor.forceFlush();
    const [span] = exporter.getFinishedSpans();
    expect(span.status.message).toBe('TypeError');
    expect(JSON.stringify([span.events, span.attributes])).not.toContain(
      'secret',
    );
  });
});
