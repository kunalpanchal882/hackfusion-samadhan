"use client";

import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { SelectField } from "@/components/forms/select-field";
import { useText } from "@/lib/i18n/text-provider";
import { setThreshold } from "../actions";

const STEPS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];

/** Shows how sure the AI must be. A change opens a dialog with its own save button. */
export function ChangeThreshold({
  id,
  name,
  threshold,
}: {
  id: string;
  /** The category, for the title. */
  name: string;
  threshold: number | null;
}) {
  const { text } = useText();
  const { admin } = text.staff;
  const saved = threshold === null ? null : Math.round(threshold * 100);
  // An odd value set through the API stays visible.
  const steps = saved === null || STEPS.includes(saved) ? STEPS : [saved, ...STEPS];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="min-w-12 font-medium tabular-nums">
        {saved === null ? admin.always : `${saved}%`}
      </span>
      <ActionDialog
        label={admin.change}
        title={name}
        description={admin.thresholdText}
        submitLabel={text.common.save}
        button={QUIET_BUTTON}
        onSubmit={(form) => {
          const value = form.get("threshold");
          return setThreshold(id, value ? Number(value) / 100 : null);
        }}
      >
        <SelectField
          label={admin.threshold}
          name="threshold"
          empty={admin.always}
          defaultValue={String(saved ?? "")}
          options={steps.map((step) => ({ value: String(step), label: `${step}%` }))}
        />
      </ActionDialog>
    </div>
  );
}
