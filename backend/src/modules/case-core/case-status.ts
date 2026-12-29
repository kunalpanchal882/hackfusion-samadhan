export const FINISHED_CASE = ['RESOLVED', 'CLOSED', 'CANCELLED'] as const;

export const OPEN_TASK = ['PENDING', 'IN_PROGRESS'] as const;

export const isFinished = (status: string) =>
  (FINISHED_CASE as readonly string[]).includes(status);
