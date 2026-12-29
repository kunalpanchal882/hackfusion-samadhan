import { OpenTelemetry } from '@ai-sdk/otel';
import { LangfuseSpanProcessor } from '@langfuse/otel';
import { type Span, SpanStatusCode, trace } from '@opentelemetry/api';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { registerTelemetry } from 'ai';
import { redact } from '../../common/redact.js';
import type { Env } from '../../config/env.js';

/** Sends agent traces to Langfuse when keys are set. Call once, before the app starts. */
export function startTracing(env: Env) {
  if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY) return;
  startWith(
    langfuse({
      publicKey: env.LANGFUSE_PUBLIC_KEY,
      secretKey: env.LANGFUSE_SECRET_KEY,
      baseUrl: env.LANGFUSE_BASE_URL,
      environment: env.NODE_ENV,
    }),
  );
}

type LangfuseOptions = NonNullable<
  ConstructorParameters<typeof LangfuseSpanProcessor>[0]
>;

/** Exported so that a test can check what would leave this server. */
export const langfuse = (options: LangfuseOptions) =>
  new LangfuseSpanProcessor({
    ...options,
    shouldExportSpan: () => true,
    // Every model call already leaves out its text. This catches anything a library adds.
    mask: ({ data }: { data: unknown }) =>
      typeof data === 'string' ? redact(data) : data,
  });

export function startWith(processor: LangfuseSpanProcessor): NodeSDK {
  const sdk = new NodeSDK({
    instrumentations: [],
    spanProcessors: [processor],
  });
  sdk.start();
  registerTelemetry(new OpenTelemetry());
  return sdk;
}

/** Groups the model calls of one run. Without tracing this only runs the work. */
export function traceRun<T>(
  name: string,
  runId: string,
  work: (traceId: string | null) => Promise<T>,
): Promise<T> {
  return trace
    .getTracer('samadhan')
    .startActiveSpan(
      name,
      { attributes: { 'samadhan.run_id': runId } },
      async (span: Span) => {
        try {
          return await work(
            span.isRecording() ? span.spanContext().traceId : null,
          );
        } catch (error) {
          // The name only. Messages can repeat what a citizen wrote.
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: (error as Error).name,
          });
          throw error;
        } finally {
          span.end();
        }
      },
    );
}
