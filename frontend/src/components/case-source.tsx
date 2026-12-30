import type { CommunicationChannel } from "@hackfusion/shared";
import {
  GlobeIcon,
  MailIcon,
  MessageCircleIcon,
  MessageSquareTextIcon,
  PhoneCallIcon,
} from "lucide-react";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

const ICONS = {
  WEB: GlobeIcon,
  PHONE_CALL: PhoneCallIcon,
  WHATSAPP: MessageCircleIcon,
  SMS: MessageSquareTextIcon,
  EMAIL: MailIcon,
};

/** The channel a complaint came in by. */
export async function CaseSource({
  source,
  className,
}: {
  source: CommunicationChannel;
  className?: string;
}) {
  const { text } = await getText();
  const Icon = ICONS[source];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", className)}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {text.cases.sources[source]}
    </span>
  );
}
