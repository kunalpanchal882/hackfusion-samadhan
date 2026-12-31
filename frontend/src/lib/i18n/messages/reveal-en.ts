/** Votes on showing a hidden name. */
export const revealEn = {
  privacy: "Citizen privacy",
  request: "Request a privacy vote",
  review: "Review privacy vote",
  allow: "Vote to allow access",
  keep: "Vote to keep the name private",
  effect: "Your vote helps decide whether a senior officer may view the name.",
  requestReason: "Why access was requested",
  voteReason: "Reason for your vote",
  submit: "Submit vote",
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
