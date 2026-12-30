import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

const PATH = '/api/v1/webhooks/vapi';
export const VAPI_SECRET = 'test-vapi-secret-with-32-characters';

interface AssistantRequest {
  assistant: {
    firstMessage: string;
    model: { url: string; headers: Record<string, string> };
    voice: {
      provider: string;
      server?: { url: string; headers: Record<string, string> };
      fallbackPlan?: { voices: { provider: string }[] };
    };
  };
}

/** Plays Vapi for one call: repeats the whole conversation in every request, as Vapi does. */
export class PhoneCall {
  readonly id = randomUUID();
  messages: { role: string; content: string }[] = [];
  headers: Record<string, string> = {};

  constructor(
    private readonly app: INestApplication,
    readonly phone: string | null,
  ) {}

  get details() {
    return {
      id: this.id,
      ...(this.phone && { customer: { number: this.phone } }),
    };
  }

  event(message: object, headers: Record<string, string>) {
    return request(this.app.getHttpServer())
      .post(PATH)
      .set(headers)
      .send({ message: { ...message, call: this.details } });
  }

  async start() {
    const response = await this.event(
      { type: 'assistant-request', phoneNumber: { number: '+12025550100' } },
      { authorization: `Bearer ${VAPI_SECRET}` },
    ).expect(200);
    const { assistant } = response.body as AssistantRequest;
    this.headers = assistant.model.headers;
    this.messages = [{ role: 'assistant', content: assistant.firstMessage }];
    return assistant;
  }

  status(status: string, endedReason?: string) {
    return this.event(
      { type: 'status-update', status, endedReason },
      this.headers,
    ).expect(200);
  }

  /** Sends the conversation as it is, which is also how Vapi repeats a request. */
  async send() {
    const response = await request(this.app.getHttpServer())
      .post(`${PATH}/llm/chat/completions`)
      .set(this.headers)
      .send({ model: 'x', messages: this.messages, call: this.details })
      .expect(200);
    return spoken(response.text);
  }

  /** Says something and hears the whole answer. */
  async say(text: string) {
    this.messages.push({ role: 'user', content: text });
    const answer = await this.send();
    if (answer) this.messages.push({ role: 'assistant', content: answer });
    return answer;
  }

  press(keys: string) {
    return this.say(`User's Keypad Entry: ${keys}`);
  }
}

const spoken = (stream: string) =>
  stream
    .split('\n\n')
    .map((line) => line.replace(/^data: /, ''))
    .filter((line) => line && line !== '[DONE]')
    .map((line) => {
      const { choices } = JSON.parse(line) as {
        choices: { delta: { content?: string } }[];
      };
      return choices[0].delta.content ?? '';
    })
    .join('')
    .trim();
