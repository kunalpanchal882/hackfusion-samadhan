import type { CommunicationChannel } from "@hackfusion/shared";
import { GlobeIcon, MailIcon, MessageSquareTextIcon, PhoneCallIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const icons = {
  WEB: GlobeIcon,
  PHONE_CALL: PhoneCallIcon,
  SMS: MessageSquareTextIcon,
  EMAIL: MailIcon,
};

export function ChannelIcon({ channel, className }: { channel: CommunicationChannel; className?: string }) {
  const style = cn("size-5 shrink-0 text-primary", channel === "WHATSAPP" && "text-success", className);
  if (channel === "WHATSAPP") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={style} fill="currentColor">
        <path d="M3.5 17a10 10 0 1 1 3.6 3.7L2 22Z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M8 6.6q.9-.3 1.3.5l1.1 2.5q.2.5-.3 1l-.8 1q1.3 2.3 3.9 3.3l1.2-1.5q.3-.4.9-.1l2.4 1.1q.6.3.3 1.2c-.5 1.9-2.5 2.6-4.6 1.8C10 16.2 7 13.3 6.4 10.6 6 9 6.7 7.1 8 6.6Z" />
      </svg>
    );
  }
  const Icon = icons[channel];
  return <Icon className={style} aria-hidden="true" />;
}
