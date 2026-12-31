import type { CaseDetail } from "@hackfusion/shared";
import { MapPinIcon } from "lucide-react";
import Image from "next/image";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import illustration from "./location-illustration.webp";

export async function CaseLocation({ item }: { item: Pick<CaseDetail, "locality" | "taluka"> }) {
  const { text, language } = await getText();
  const taluka = item.taluka && policyText(item.taluka, language);
  return (
    <div className="flex w-fit min-w-0 max-w-full items-center gap-2.5 rounded-xl bg-brand-tint/50 px-3 py-1.5">
      <Image src={illustration} alt="" width={64} height={64} unoptimized className="size-12 shrink-0 sm:size-14" />
      <div className="min-w-0 wrap-anywhere">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <MapPinIcon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          {text.cases.location}
        </p>
        <p className="mt-0.5 font-semibold">{item.locality || taluka || text.staff.map.noPlace}</p>
        {taluka && (
          <p className="text-xs text-muted-foreground">
            {text.staff.case.taluka}{item.locality ? " · " + taluka : ""}
          </p>
        )}
      </div>
    </div>
  );
}
