import type { CaseSummary } from "@hackfusion/shared";
import Image from "next/image";
import { API_BASE } from "@/lib/api/client";
import { CategoryIcon } from "./category-icon";

/** The picture that leads a card. Without a photo, a drawing of the kind of problem. */
export function CasePhoto({
  item,
}: {
  item: Pick<CaseSummary, "photoId" | "category">;
}) {
  if (item.photoId) {
    return (
      <Image
        // The API checks the session on every request, so the image server cannot cache it.
        unoptimized
        fill
        alt=""
        src={`${API_BASE}/attachments/${item.photoId}/content`}
        className="object-cover transition-transform duration-500 ease-standard group-hover:scale-105"
      />
    );
  }
  return (
    <CategoryIcon
      group={item.category?.category}
      className="size-14 text-muted-foreground transition-transform duration-500 ease-enter group-hover:scale-110"
    />
  );
}
