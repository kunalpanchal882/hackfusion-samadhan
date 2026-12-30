/** Departments that agree on the order of their work. */
export const planEn = {
  title: "Order of work",
  statuses: {
    OPEN: "Waiting for every department until {time}. Work goes on in this order meanwhile.",
    AGREED: "The departments agree on this order.",
    DISPUTED: "The departments do not agree. A senior officer decides.",
    DECIDED: "Decided by {name}",
  },
  answers: {
    AGREED: "agrees",
    OBJECTED: "does not agree",
    WAITING: "has not answered",
  },
  agree: "Agree",
  object: "I do not agree",
  objectText: "A senior officer then decides. To talk first, write to the departments below.",
  change: "Change order",
  changeText: "The other departments are asked to agree again.",
  decide: "Decide order",
  decideText: "Your decision is final. The departments see your reason.",
  starts: "Starts",
  atOnce: "At once",
  after: "After: {tasks}",
  usual: "Usual for this category",
  start: "Write to the departments",
  discussion: "Discussion ({count})",
  earlier: "{count} earlier messages",
  write: "Write to the departments",
  send: "Send",
  hint: "The citizen does not see this. Do not write their name or number.",
  waiting: "Agree on the order",
  waitingText: "These cases need several departments. Check which work comes first.",
  answerBy: "Answer by {time}",
};

export type PlanText = typeof planEn;
