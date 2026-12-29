import { InMemorySpanExporter } from '@opentelemetry/sdk-trace';
import { generateText, isStepCount, tool, ToolLoopAgent } from 'ai';
import { z } from 'zod';
import {
  scriptedModel,
  structuredModel,
} from '../../../test/scripted-model.js';
import { langfuse, startWith, traceRun } from './tracing.js';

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
    await traceRun('intake', 'run-1', async (id) => {
      traceId = id;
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
    const recorded = JSON.stringify(
      spans.map(({ name, attributes, events, status }) => ({
        name,
        attributes,
        events,
        status,
      })),
    );
    expect(recorded).toContain('run-1');
    expect(recorded).not.toMatch(/secret|Suresh/);
  });

  it('names a failure without its message', async () => {
    exporter.reset();
    await expect(
      traceRun('triage', 'run-2', () =>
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
