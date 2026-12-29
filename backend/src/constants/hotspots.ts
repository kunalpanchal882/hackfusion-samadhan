/**
 * In the sample history, 79 places had a physical problem in the last two years. 20 of them had
 * three or more reports, but only 7 had three separate occurrences by these limits.
 */
export const MIN_OCCURRENCES = 3;
/** A new occurrence starts this long after the last one was repaired. Sooner is the same one. */
export const QUIET_DAYS = 30;
export const LOOK_BACK_DAYS = 730;

export interface ProblemGroup {
  key: string;
  /** Names from the category column. They stay the same across policy versions. */
  categories: string[];
  possibleCause: string;
  inspection: string;
}

/** Only problems of a physical place. Repeated certificate delays need no site inspection. */
export const PROBLEM_GROUPS: ProblemGroup[] = [
  {
    key: 'underground',
    categories: [
      'Water Supply',
      'Roads and Infrastructure',
      'Drainage and Flooding',
    ],
    possibleCause:
      'Repeated leaks, blocked drains and road damage in one place can come from a damaged pipe or poor drainage below the surface.',
    inspection:
      'Inspect the water pipe, drain and road base together before the next repair.',
  },
  {
    key: 'electricity',
    categories: ['Street Lighting and Electricity'],
    possibleCause:
      'Repeated failures in one place can come from an ageing cable, joint or control box instead of single lamps.',
    inspection: 'Test the cable and control box that supply this place.',
  },
  {
    key: 'waste',
    categories: ['Sanitation and Waste'],
    possibleCause:
      'Repeated reports can come from a missing collection point or a route that skips this place.',
    inspection: 'Check the collection route and the nearest collection point.',
  },
];
