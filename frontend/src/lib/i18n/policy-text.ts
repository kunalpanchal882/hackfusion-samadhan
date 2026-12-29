import type { Language } from "@hackfusion/shared";
import { POLICY_NAMES } from "./policy-names";

/** A category, question, answer option or taluka in the reader's language. */
export function policyText(name: string, language: Language): string {
  if (language === "EN") return name.charAt(0).toUpperCase() + name.slice(1);
  return (Object.hasOwn(POLICY_NAMES, name) && POLICY_NAMES[name][language]) || name;
}
