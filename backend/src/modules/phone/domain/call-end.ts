const NORMAL = ['customer-ended-call', 'assistant-ended-call'];

export function endStatus(
  reason: string | null | undefined,
): 'COMPLETED' | 'FAILED' | 'DISCONNECTED' {
  if (!reason || NORMAL.some((normal) => reason.startsWith(normal))) {
    return 'COMPLETED';
  }
  return reason.includes('error') ? 'FAILED' : 'DISCONNECTED';
}
