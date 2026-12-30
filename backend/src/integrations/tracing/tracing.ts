import { OpenTelemetry } from '@ai-sdk/otel';
import { LangfuseSpanProcessor } from '@langfuse/otel';
import {
  createObservationAttributes,
  propagateAttributes,
  setActiveTraceAsPublic,
} from '@langfuse/tracing';
import { SpanStatusCode, trace } from '@opentelemetry/api';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { registerTelemetry } from 'ai';
import { redact } from '../../common/redact.js';
import type { Env } from '../../config/env.js';

/** Anyone with the link may open a trace. For judges, see `LANGFUSE_PUBLIC_TRACES`. */
let publicTraces = false;

/** Sends agent traces to Langfuse when keys are set. Call once, before the app starts. */
export function startTracing(env: Env) {
  if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY) return;
  publicTraces = env.LANGFUSE_PUBLIC_TRACES;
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
    serviceName: 'samadhan-backend',
    // Otherwise every span carries the user name, folders and host name of this computer.
    autoDetectResources: false,
    instrumentations: [],
    spanProcessors: [processor],
  });
  sdk.start();
  registerTelemetry(new OpenTelemetry());
  return sdk;
}

/** Tells a reader why the model calls look empty. */
const PRIVACY_NOTE =
  'What citizens wrote and what models answered is left out on purpose.';

export interface TracedStep {
  name: string;
  type: 'agent' | 'chain' | 'guardrail' | 'retriever' | 'span' | 'tool';
  /** Facts only: IDs, categories, scores and rules. Never what a citizen wrote. */
  input?: unknown;
}

export interface TracedRun extends TracedStep {
  /** Puts everything about one complaint on one page. */
  sessionId?: string;
  tags?: string[];
}

/** One step of a run, with what it was given and what came out. */
export function traceStep<T>(
  { name, type, input }: TracedStep,
  work: () => Promise<T>,
  show: (result: T) => unknown,
): Promise<T> {
  return trace.getTracer('samadhan').startActiveSpan(name, async (span) => {
    const record = (attributes: { input?: unknown; output?: unknown }) =>
      span.setAttributes(createObservationAttributes(type, attributes));
    record({ input });
    try {
      const result = await work();
      record({ output: show(result) });
      return result;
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
  });
}

/**
 * Groups the steps and model calls of one run. What `work` returns is shown as the result of the
 * run. Without tracing this only runs the work.
 */
export function traceRun<T>(
  { sessionId, tags, ...step }: TracedRun,
  runId: string,
  work: (traceId: string | null) => Promise<T>,
): Promise<T> {
  return propagateAttributes(
    {
      traceName: step.name,
      sessionId,
      tags,
      metadata: { runId, privacy: PRIVACY_NOTE },
    },
    () =>
      traceStep(
        step,
        () => {
          const span = trace.getActiveSpan();
          if (!span?.isRecording()) return work(null);
          if (publicTraces) setActiveTraceAsPublic();
          return work(span.spanContext().traceId);
        },
        (result) => result,
      ),
  );
}
