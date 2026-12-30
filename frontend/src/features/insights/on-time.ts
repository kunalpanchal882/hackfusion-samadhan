import type { Performance } from "@hackfusion/shared";

/** Below this many cases, a percentage says more than anyone knows. */
export const ENOUGH_CASES = 10;

/** Cases that were fixed or are late. The others can still make it. */
export const judgedCases = ({ finished, overdue }: Performance) => finished + overdue;
