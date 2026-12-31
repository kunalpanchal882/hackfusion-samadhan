"use client";

import type { VariantProps } from "class-variance-authority";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Button, type buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { FormError } from "./form-error";

/** For actions that stand beside a more important one. */
export const QUIET_BUTTON = { variant: "secondary", size: "compact" } as const;

interface ActionFormProps {
  submitLabel: string;
  onSubmit: (form: FormData) => Promise<unknown>;
  onDone: () => void;
  children?: ReactNode;
}

/** Mounted only while the dialog is open, so an old error or text never comes back. */
function ActionForm({ submitLabel, onSubmit, onDone, children }: ActionFormProps) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(async () => {
          await onSubmit(form);
          onDone();
          router.refresh();
        });
      }}
    >
      {children}
      <FormError error={error} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {submitLabel}
      </Button>
    </form>
  );
}

/** A button that asks for the details of one action, sends it and reloads the page data. */
export function ActionDialog({
  label,
  icon,
  title = label,
  triggerLabel,
  description,
  button,
  submitLabel = label,
  onSubmit,
  children,
}: Omit<ActionFormProps, "onDone" | "submitLabel"> & {
  label: string;
  icon?: ReactNode;
  title?: string;
  triggerLabel?: string;
  description?: string;
  button?: VariantProps<typeof buttonVariants> & { className?: string };
  submitLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger aria-label={triggerLabel} render={<Button {...button} />}>
        {icon}
        {label}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader className="pr-10">
          <DialogTitle className="text-2xl font-semibold">{title}</DialogTitle>
          {description && (
            <DialogDescription className="text-base">{description}</DialogDescription>
          )}
        </DialogHeader>
        <ActionForm
          submitLabel={submitLabel}
          onSubmit={onSubmit}
          onDone={() => setOpen(false)}
        >
          {children}
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
