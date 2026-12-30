/** Danger to people, sent by someone who is not signed in. */
export const urgentEn = {
  call: "If someone is in danger now, call 112 first.",
  phoneHint: "So the department can call you back. You do not need a code.",
  send: "Send now as very urgent",
  sent: "Registered as very urgent. The department is told now.",
  number: "Your complaint number is {ref}.",
  follow: "Sign in to follow it",
  followHint: "Use the same number. Your complaint is already registered.",
};

export type UrgentText = typeof urgentEn;
