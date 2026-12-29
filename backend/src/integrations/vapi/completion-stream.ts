import type { ServerResponse } from 'node:http';

/** Writes text in the streaming format of OpenAI chat completions, which Vapi speaks as it comes. */
export class CompletionStream {
  private readonly created = Math.floor(Date.now() / 1000);

  constructor(
    private readonly response: ServerResponse,
    private readonly id: string,
  ) {
    response.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    });
    response.flushHeaders();
  }

  /** Does nothing once Vapi hung up, which it does when the caller goes on speaking. */
  say(content: string) {
    this.write({ role: 'assistant', content }, null);
  }

  end() {
    this.write({}, 'stop');
    if (!this.response.writableEnded) this.response.end('data: [DONE]\n\n');
  }

  private write(delta: object, finishReason: 'stop' | null) {
    if (this.response.writableEnded || this.response.destroyed) return;
    const chunk = {
      id: this.id,
      object: 'chat.completion.chunk',
      created: this.created,
      model: 'samadhan-intake',
      choices: [{ index: 0, delta, finish_reason: finishReason }],
    };
    this.response.write(`data: ${JSON.stringify(chunk)}\n\n`);
  }
}
