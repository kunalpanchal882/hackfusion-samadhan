"use client";

import { useRouter } from "next/navigation";
import { FormError } from "@/components/forms/form-error";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { setThreshold } from "../actions";

const STEPS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];

export function ThresholdSelect({
  id,
  name,
  threshold,
}: {
  id: string;
  /** The category, for the label. */
  name: string;
  threshold: number | null;
}) {
  const { admin } = useText().text.staff;
  const router = useRouter();
  const { run, pending, error } = useAction();
  const saved = threshold === null ? null : Math.round(threshold * 100);
  // An odd value set through the API stays visible.
  const steps = saved === null || STEPS.includes(saved) ? STEPS : [saved, ...STEPS];
  return (
    <>
      <NativeSelect
        aria-label={`${admin.threshold}: ${name}`}
        className="w-full"
        disabled={pending}
        value={saved ?? ""}
        onChange={({ target }) =>
          run(async () => {
            await setThreshold(id, target.value ? Number(target.value) / 100 : null);
            router.refresh();
          })
        }
      >
        <NativeSelectOption value="">{admin.always}</NativeSelectOption>
        {steps.map((step) => (
          <NativeSelectOption key={step} value={step}>
            {step}%
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <FormError error={error} />
    </>
  );
}
