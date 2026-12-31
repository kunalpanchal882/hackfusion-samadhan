import Image from "next/image";
import { cn } from "@/lib/utils";
import complaints from "./complaints.webp";
import privacy from "./privacy.webp";
import updates from "./updates.webp";
import work from "./work.webp";

const illustrations = { complaints, privacy, updates, work };
export type IllustrationKind = keyof typeof illustrations;

export function CivicIllustration({ kind, className }: { kind: IllustrationKind; className?: string }) {
  return (
    <Image
      src={illustrations[kind]}
      width={80}
      height={80}
      alt=""
      unoptimized
      className={cn("size-20 shrink-0 object-contain", className)}
    />
  );
}
