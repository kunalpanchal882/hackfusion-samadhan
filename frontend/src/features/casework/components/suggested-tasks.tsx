"use client";

import type { AiReview } from "@hackfusion/shared";
import { useState } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { CheckboxRow } from "@/components/forms/checkbox-row";
import { useText } from "@/lib/i18n/text-provider";
import { addTasks } from "../actions";

/** The officer picks the ones that make sense before any of them is created. */
export function SuggestedTasks({
  caseId,
  primaryTaskId,
  tasks,
  canAdd,
}: {
  caseId: string;
  primaryTaskId: string | undefined;
  tasks: AiReview["suggestedTasks"];
  canAdd: boolean;
}) {
  const { text } = useText();
  const { ai, case: words } = text.staff;
  const [added, setAdded] = useState(false);
  const [left, setLeft] = useState<ReadonlySet<number>>(new Set());
  if (added) return null;
  const chosen = tasks.filter((_, index) => !left.has(index));

  function toggle(index: number) {
    const next = new Set(left);
    if (!next.delete(index)) next.add(index);
    setLeft(next);
  }

  return (
    <div className="grid justify-items-start gap-2">
      <h3 className="font-semibold">{ai.tasks}</h3>
      {tasks.map((task, index) => (
        <CheckboxRow
          key={task.title}
          label={task.title}
          note={[task.priority && words.priorities[task.priority], task.reason]
            .filter(Boolean)
            .join(" · ")}
          checked={!left.has(index)}
          disabled={!canAdd}
          onChange={() => toggle(index)}
        />
      ))}
      {canAdd && chosen.length > 0 && (
        <ActionButton
          label={ai.addAll}
          variant="outline"
          size="compact"
          action={async () => {
            await addTasks(caseId, {
              tasks: chosen.map(({ categoryId, title, waitsForMain, priority }) => ({
                categoryId,
                title,
                priority: priority ?? undefined,
                dependsOn: waitsForMain && primaryTaskId ? [primaryTaskId] : [],
              })),
            });
            setAdded(true);
          }}
        />
      )}
    </div>
  );
}
