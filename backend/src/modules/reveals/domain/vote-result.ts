import { MIN_REVEAL_VOTES } from '../../../constants/reveals.js';

export interface VoteCount {
  approvals: number;
  rejections: number;
  /** Supervisors who may still vote. */
  waiting: number;
  /** The time to vote is over. */
  ended: boolean;
}

/** A name is shown only with enough votes and more for it than against. A tie keeps it hidden. */
export function voteResult({
  approvals,
  rejections,
  waiting,
  ended,
}: VoteCount): 'OPEN' | 'APPROVED' | 'REJECTED' {
  const open = ended ? 0 : waiting;
  const enough = approvals + rejections >= MIN_REVEAL_VOTES;
  // Decided early once the votes still missing cannot change the result.
  if (enough && approvals > rejections + open) return 'APPROVED';
  const canPass =
    approvals + open > rejections &&
    approvals + rejections + open >= MIN_REVEAL_VOTES;
  return open === 0 || !canPass ? 'REJECTED' : 'OPEN';
}
