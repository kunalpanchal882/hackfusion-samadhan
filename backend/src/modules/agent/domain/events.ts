import type { ChatDataParts } from '@hackfusion/shared';

/** What the agent produces. Each channel turns these into its own format. */
export type AgentEvent =
  | { type: 'text'; delta: string }
  | {
      [Name in keyof ChatDataParts]: {
        type: 'data';
        name: Name;
        data: ChatDataParts[Name];
      };
    }[keyof ChatDataParts];

export type Emit = (event: AgentEvent) => void;
