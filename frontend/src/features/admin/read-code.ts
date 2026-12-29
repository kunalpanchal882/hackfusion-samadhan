/** Turns a code such as `TASK_STARTED` into "Task started". Codes exist in English only. */
export function readCode(code: string): string {
  const words = code.replace(/[_.-]+/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
