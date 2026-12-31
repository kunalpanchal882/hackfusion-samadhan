import type { IntegrationStatus } from "@hackfusion/shared";
import { AudioLinesIcon, BotIcon, FilesIcon, WorkflowIcon } from "lucide-react";
import { ChannelIcon } from "@/components/channel-icon";

const tools = {
  Assistant: BotIcon,
  "Live voice": AudioLinesIcon,
  "Similar case search": FilesIcon,
  Tracing: WorkflowIcon,
};

export function ServiceIcon({ name }: Pick<IntegrationStatus, "name">) {
  switch (name) {
    case "WhatsApp": return <ChannelIcon channel="WHATSAPP" />;
    case "Phone calls": return <ChannelIcon channel="PHONE_CALL" />;
    case "Email": return <ChannelIcon channel="EMAIL" />;
    case "SMS": return <ChannelIcon channel="SMS" />;
    default: {
      const Icon = tools[name];
      return <Icon className="size-5 text-primary" aria-hidden="true" />;
    }
  }
}
