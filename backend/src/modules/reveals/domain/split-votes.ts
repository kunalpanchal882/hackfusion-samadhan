/** The first voters in the list approve, the rest reject. */
export function splitVotes(voters: number, approvePercent: number) {
  const approvals = Math.round((voters * approvePercent) / 100);
  return { approvals, rejections: voters - approvals };
}
