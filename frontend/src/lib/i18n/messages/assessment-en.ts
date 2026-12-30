/** What the assistant noticed about a complaint, and why a person decides. */
export const assessmentEn = {
  feeling: "Mood",
  feelings: { CALM: "Calm", WORRIED: "Worried", UPSET: "Upset", ANGRY: "Angry" } as Record<string, string>,
  decision: "Why a person decides",
  answered: "Why it was answered automatically",
  /** Rules of the policy gate, by the words the API uses. English needs no translation. */
  rules: {} as Record<string, string>,
  unverified: "Number not checked",
  noName: "Name not given",
};

export type AssessmentText = typeof assessmentEn;
