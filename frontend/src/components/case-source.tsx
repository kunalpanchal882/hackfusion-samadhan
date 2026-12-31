import type { CommunicationChannel } from "@hackfusion/shared";
import { ChannelIcon } from "@/components/channel-icon";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

/** The channel a complaint came in by. */
export async function CaseSource({
  source,
  className,
}: {
  source: CommunicationChannel;
  className?: string;
}) {
  const { text } = await getText();
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", className)}>
      <ChannelIcon channel={source} />
      {text.cases.sources[source]}
    </span>
  );
}
