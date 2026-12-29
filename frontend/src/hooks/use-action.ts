import { useState, useTransition } from "react";

/** Runs a write from a button or form. Keeps the error, and blocks a second click. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<unknown>(null);

  function run(work: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      try {
        await work();
      } catch (failure) {
        startTransition(() => setError(failure));
      }
    });
  }
  return { run, pending, error };
}
