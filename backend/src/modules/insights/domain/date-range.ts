/** Whole calendar days in India. Both ends are included. */
export const dayRange = ({ from, to }: { from?: string; to?: string }) => ({
  ...(from && { gte: new Date(`${from}T00:00:00+05:30`) }),
  ...(to && { lte: new Date(`${to}T23:59:59.999+05:30`) }),
});
