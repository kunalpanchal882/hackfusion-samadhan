/** Votes on showing a hidden name. */
export const revealEn = {
  title: "The name is hidden",
  text: "Supervisors of other departments can vote to show it. Only a senior officer then sees it.",
  ask: "Ask for a vote",
  askText: "Supervisors who do not work on this case vote for 48 hours. At least 3 must vote.",
  reason: "Why is the name needed? Do not write any name or phone number.",
  openUntil: "Vote open until {date}",
  counts: "{yes} for, {no} against",
  results: {
    APPROVED: "Vote passed",
    REJECTED: "Vote ended. The name stays hidden.",
  },
  show: "Show name",
  recorded: "Every look is recorded.",
  noName: "This person did not give a name",
  votes: "Your vote is needed",
  votesText: "Should the senior officer see the name of the person who complained?",
  yes: "Show the name",
  no: "Keep it hidden",
};

export type RevealText = typeof revealEn;
