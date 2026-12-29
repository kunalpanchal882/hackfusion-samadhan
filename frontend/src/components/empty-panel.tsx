import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyPanel({
  Icon,
  title,
  text,
  children,
}: {
  Icon: LucideIcon;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-3 rounded-2xl bg-muted px-6 py-12 text-center">
      <Icon className="size-7" aria-hidden="true" />
      <h2 className="text-lg font-semibold">{title}</h2>
      {text && <p className="max-w-sm text-muted-foreground">{text}</p>}
      {children}
    </div>
  );
}
