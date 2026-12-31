/** Where a part of the case is on the page. The same case can be open beside a list. */
export const caseSection = (id: string, part: string, beside: boolean) =>
  `${beside ? "preview" : "case"}-${id}-${part}`;
