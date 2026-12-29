import type { ChatDataParts } from '@hackfusion/shared';

/** What the agent produces. Each channel turns these into its own format. */
export type AgentEvent =
  | { type: 'text'; delta: string }
  /** On a phone call the system must take over after this answer. */
  | { type: 'step'; step: 'verify-phone' | 'offer-whatsapp' }
  | {
      [Name in keyof ChatDataParts]: {
        type: 'data';
        name: Name;
        data: ChatDataParts[Name];
      };
    }[keyof ChatDataParts];

export type Emit = (event: AgentEvent) => void;
