import {
  createDraftSchema,
  draftFieldsSchema,
  giveAnswersSchema,
} from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import { type McpContext, Tool } from '@nestjs/mcp';
import { z } from 'zod';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { DraftsService } from '../../cases/services/drafts.service.js';
import { SubmissionService } from '../../cases/services/submission.service.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import { CITIZEN_SCOPE } from '../services/mcp-tokens.service.js';
import { actorOf } from './actor-of.js';

const caseId = z.object({ id: z.string().describe('ID from list_complaints') });
const newDraft = createDraftSchema.omit({ conversationId: true });
const draftChange = caseId.extend(draftFieldsSchema.shape);
const newAnswers = caseId.extend(giveAnswersSchema.shape);

/** For an agent that helps a citizen. It cannot submit: the citizen does that in the app. */
@Injectable()
export class CitizenTools {
  constructor(
    private readonly queries: CaseQueriesService,
    private readonly drafts: DraftsService,
    private readonly submission: SubmissionService,
    private readonly policy: PolicyService,
  ) {}

  @Tool({
    name: 'list_categories',
    description: 'All complaint categories with their IDs.',
    scopes: [CITIZEN_SCOPE],
    annotations: { readOnlyHint: true },
  })
  async listCategories() {
    const rules = await this.policy.activeRules();
    return rules.list().map(({ categoryId, category, subcategory }) => ({
      id: categoryId,
      category,
      subcategory,
    }));
  }

  @Tool({
    name: 'list_complaints',
    description: 'The citizen’s own complaints and drafts, newest first.',
    scopes: [CITIZEN_SCOPE],
    annotations: { readOnlyHint: true },
  })
  async listComplaints(_input: unknown, context: McpContext) {
    const page = await this.queries.list(actorOf(context), {
      filter: 'all',
      limit: 25,
    });
    return page.items;
  }

  @Tool({
    name: 'get_complaint',
    description:
      'One complaint with its status, target date, open questions and resolution.',
    inputSchema: caseId,
    scopes: [CITIZEN_SCOPE],
    annotations: { readOnlyHint: true },
  })
  getComplaint({ id }: z.output<typeof caseId>, context: McpContext) {
    return this.queries.get({ actor: actorOf(context) }, id);
  }

  @Tool({
    name: 'create_draft',
    description:
      'Start a complaint draft. Send a new UUID as clientSubmissionId and reuse it on a retry. The citizen must review and submit it in the app.',
    inputSchema: newDraft,
    scopes: [CITIZEN_SCOPE],
  })
  createDraft(input: z.output<typeof newDraft>, context: McpContext) {
    return this.drafts.create({ actor: actorOf(context) }, input);
  }

  @Tool({
    name: 'update_draft',
    description: 'Change a draft that was not submitted yet.',
    inputSchema: draftChange,
    scopes: [CITIZEN_SCOPE],
  })
  updateDraft(
    { id, ...fields }: z.output<typeof draftChange>,
    context: McpContext,
  ) {
    return this.drafts.update({ actor: actorOf(context) }, id, fields);
  }

  @Tool({
    name: 'answer_questions',
    description: 'Add requested details to a submitted complaint.',
    inputSchema: newAnswers,
    scopes: [CITIZEN_SCOPE],
  })
  answerQuestions(
    { id, answers }: z.output<typeof newAnswers>,
    context: McpContext,
  ) {
    return this.submission.giveAnswers(actorOf(context), id, answers);
  }
}
