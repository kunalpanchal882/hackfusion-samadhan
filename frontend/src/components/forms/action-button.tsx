"use client";

import type { VariantProps } from "class-variance-authority";
import { useRouter } from "next/navigation";
import { Button, type buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { FormError } from "./form-error";

/** Does one thing without asking for details, then reloads the page data. */
export function ActionButton({
  label,
  action,
  ...style
}: VariantProps<typeof buttonVariants> & {
  label: string;
  action: () => Promise<unknown>;
  className?: string;
}) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <>
      <Button
        {...style}
        disabled={pending}
        onClick={() =>
          run(async () => {
            await action();
            router.refresh();
          })
        }
      >
        {pending && <Spinner />}
        {label}
      </Button>
      <FormError error={error} />
    </>
  );
}
