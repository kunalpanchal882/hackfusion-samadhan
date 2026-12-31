import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CivicIllustration, type IllustrationKind } from "./illustrations/civic-illustration";

export function EmptyPanel({
  Icon,
  illustration,
  title,
  text,
  children,
}: {
  Icon: LucideIcon;
  illustration?: IllustrationKind;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-3 rounded-2xl bg-muted px-6 py-9 text-center">
      {illustration ? (
        <CivicIllustration kind={illustration} />
      ) : (
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-tint text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <h2 className="text-lg font-semibold">{title}</h2>
      {text && <p className="max-w-sm text-muted-foreground">{text}</p>}
      {children}
    </div>
  );
}
