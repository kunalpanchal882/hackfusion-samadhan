import { randomUUID } from 'node:crypto';
import type { CaseDetail } from '@hackfusion/shared';
import { HttpException, Injectable } from '@nestjs/common';
import { tool, type ToolSet } from 'ai';
import { z } from 'zod';
import type { ReplyStyle } from '../../../constants/prompts/intake.js';
import { traceStep } from '../../../integrations/tracing/tracing.js';
import type { Viewer } from '../../cases/decorators/viewer.js';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { DraftsService } from '../../cases/services/drafts.service.js';
import { SubmissionService } from '../../cases/services/submission.service.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import { parseAnswers } from '../domain/answers.js';
import type { Emit } from '../domain/events.js';
import { describe, nextStep, questionsOf } from '../domain/draft-state.js';
import { draftView } from '../domain/trace-views.js';

export interface IntakeContext {
  viewer: Viewer;
  conversationId: string;
  language: 'EN' | 'HI' | 'MR';
  /** Answers stay in this language, whatever the citizen's words look like. */
  onlyLanguage?: 'EN' | 'HI' | 'MR';
  emit: Emit;
  /** Where the answer goes. It decides the wording and what may be shown. */
  style: ReplyStyle;
}

const answersInput = z
  .array(
    z.object({
      questionId: z.string().describe('The id of an open question'),
      answer: z
        .string()
        .describe('Yes or no, a whole number, or one listed choice, as asked'),
    }),
  )
  .describe('Answers to open questions. Empty if there are none');

/**
 * The only things the intake agent can do. Every tool calls the same service as the web app, with
 * the citizen's own identity, so the model gains no extra rights. There is no submit tool.
 */
@Injectable()
export class IntakeToolsService {
  constructor(
    private readonly drafts: DraftsService,
    private readonly queries: CaseQueriesService,
    private readonly submission: SubmissionService,
    private readonly policy: PolicyService,
  ) {}

  create(ctx: IntakeContext): ToolSet {
    return {
      ...(ctx.style === 'phone' && { offer_whatsapp: offerWhatsApp(ctx) }),
      save_details: tool({
        description:
          'Save what the citizen told you about the problem. Use null for anything they did not say or change. Returns what is still missing.',
        inputSchema: z.object({
          description: z
            .string()
            .nullable()
            .describe(
              'The problem in the citizen’s words, without personal data',
            ),
          categoryId: z.string().nullable().describe('An ID from Categories'),
          taluka: z.string().nullable().describe('One name from Talukas'),
          locality: z
            .string()
            .nullable()
            .describe('Village, ward or area where the problem is'),
          affectedPopulation: z
            .number()
            .int()
            .nullable()
            .describe('Number of people affected, only if they said it'),
          answers: answersInput,
        }),
        execute: (input) =>
          this.attempt(async () => {
            ctx.emit({
              type: 'data',
              name: 'activity',
              data: { label: 'saving' },
            });
            return describe(await this.save(ctx, input));
          }),
      }),
      show_review: tool({
        description:
          'Show the citizen a summary with a submit button. Use it when nothing is missing, or when the case is very urgent. Does not submit.',
        inputSchema: z.object({}),
        execute: () => this.attempt(() => this.review(ctx)),
      }),
      check_my_complaints: tool({
        description:
          'Look up the signed-in citizen’s own submitted complaints: status, department, target date and questions still open.',
        inputSchema: z.object({}),
        execute: () => this.attempt(() => this.myComplaints(ctx)),
      }),
      answer_open_questions: tool({
        description:
          'Add requested details to a complaint that is already submitted. Call check_my_complaints first.',
        inputSchema: z.object({
          reference: z.string().describe('Such as SAM-2026-000123'),
          answers: answersInput,
        }),
        execute: (input) =>
          this.attempt(async () => {
            const { actor } = ctx.viewer;
            if (!actor) return { problem: 'The citizen must sign in first' };
            const item = await this.findOwn(ctx, input.reference);
            if (!item) return { problem: 'No complaint with this reference' };
            const updated = await this.submission.giveAnswers(
              actor,
              item.id,
              parseAnswers(input.answers, item.openQuestions),
            );
            return { saved: true, openQuestions: questionsOf(updated) };
          }),
      }),
    };
  }

  private save(ctx: IntakeContext, input: SaveInput): Promise<CaseDetail> {
    return traceStep(
      {
        name: 'Intake Agent asks Policy Agent: what is still needed?',
        type: 'agent',
        input: { from: 'Intake Agent', saves: namesOf(input) },
      },
      () => this.saveDraft(ctx, input),
      (saved) => ({ from: 'Policy Agent', ...draftView(saved) }),
    );
  }

  private review(ctx: IntakeContext) {
    return traceStep(
      {
        name: 'Policy Agent: ready for the citizen to confirm?',
        type: 'guardrail',
      },
      () => this.showReview(ctx),
      (result) =>
        'problem' in result
          ? { ready: false, why: result.problem }
          : { ready: true, next: result.next },
    );
  }

  private async saveDraft(
    ctx: IntakeContext,
    { answers, ...input }: SaveInput,
  ): Promise<CaseDetail> {
    const fields = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== null),
    );
    const current = await this.queries.findDraft(
      ctx.viewer,
      ctx.conversationId,
    );
    // The category decides the questions, so save it before reading the answers.
    let draft = current
      ? await this.drafts.update(ctx.viewer, current.id, fields)
      : await this.drafts.create(ctx.viewer, {
          ...fields,
          clientSubmissionId: randomUUID(),
          conversationId: ctx.conversationId,
          language: ctx.language,
        });
    if (answers.length > 0 && draft.category) {
      const questions =
        (await this.policy.activeRules()).find(draft.category.id, draft.taluka)
          ?.questions ?? [];
      draft = await this.drafts.update(ctx.viewer, draft.id, {
        answers: parseAnswers(answers, questions),
      });
    }
    ctx.emit({ type: 'data', name: 'draft', data: draft });
    return draft;
  }

  private async showReview(ctx: IntakeContext) {
    ctx.emit({
      type: 'data',
      name: 'activity',
      data: { label: 'preparing-review' },
    });
    const draft = await this.queries.findDraft(ctx.viewer, ctx.conversationId);
    if (!draft) return { problem: 'Nothing is saved yet' };
    const state = describe(draft);
    // Danger to people is sent first. The phone is checked afterwards.
    const mayConfirm = ctx.viewer.actor !== undefined || draft.veryUrgent;
    if (!state.readyForReview) return { problem: 'Details missing', ...state };
    ctx.emit({
      type: 'data',
      name: 'review',
      data: {
        grievanceId: draft.id,
        draftVersion: draft.draftVersion,
        signInRequired: !mayConfirm,
      },
    });
    return {
      shown: true,
      next: nextStep(ctx.style, ctx.viewer.actor !== undefined, mayConfirm),
    };
  }

  private async myComplaints(ctx: IntakeContext) {
    const { actor } = ctx.viewer;
    if (!actor) {
      if (ctx.style !== 'phone') {
        return { problem: 'The citizen must sign in first' };
      }
      ctx.emit({ type: 'step', step: 'verify-phone' });
      return {
        problem:
          'Their phone is not checked yet. A private step for that starts after your message. Only say it is coming',
      };
    }
    ctx.emit({ type: 'data', name: 'activity', data: { label: 'checking' } });
    const { items } = await this.queries.list(actor, {
      filter: 'all',
      limit: 10,
    });
    const submitted = items.filter((item) => item.reference).slice(0, 5);
    const details = await Promise.all(
      submitted.map(({ id }) => this.queries.get(ctx.viewer, id)),
    );
    // Someone else may see a WhatsApp chat or hear a browser call. A caller has just typed a code.
    const isPrivate = ctx.style === 'chat' || ctx.style === 'phone';
    const shown = details.filter(
      (item) => isPrivate || !item.identityProtected,
    );
    return {
      ...(shown.length < details.length && {
        note: 'Some complaints are private. They can be read after signing in on the website',
      }),
      complaints: shown.map((item) => ({
        reference: item.reference,
        problem: item.category?.subcategory,
        status: item.status,
        department: item.department?.name,
        targetDate: item.dueAt?.slice(0, 10),
        openQuestions: questionsOf(item),
      })),
    };
  }

  private async findOwn(ctx: IntakeContext, reference: string) {
    const { items } = await this.queries.list(ctx.viewer.actor!, {
      filter: 'all',
      limit: 100,
    });
    const found = items.find((item) => item.reference === reference.trim());
    return found ? this.queries.get(ctx.viewer, found.id) : null;
  }

  /** Returns a rejected value to the model as text, so it can correct itself or ask again. */
  private async attempt<T>(work: () => Promise<T>) {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() < 500) {
        return { problem: error.message };
      }
      throw error;
    }
  }
}

interface SaveInput {
  description: string | null;
  categoryId: string | null;
  taluka: string | null;
  locality: string | null;
  affectedPopulation: number | null;
  answers: { questionId: string; answer: string }[];
}

/** For the trace: which details were given, not what they say. */
const namesOf = ({ answers, ...fields }: SaveInput) => [
  ...Object.entries(fields).flatMap(([name, value]) =>
    value === null ? [] : name,
  ),
  ...(answers.length > 0 ? [`${answers.length} answer(s)`] : []),
];

/** Consent is asked by the system, with a key, and not by the model. */
const offerWhatsApp = (ctx: IntakeContext) =>
  tool({
    description:
      'Offer to go on with this complaint on WhatsApp, for example to send a photo.',
    inputSchema: z.object({}),
    execute: () => {
      ctx.emit({ type: 'step', step: 'offer-whatsapp' });
      return {
        next: 'The system asks for their permission after your message. Only say it is coming',
      };
    },
  });
