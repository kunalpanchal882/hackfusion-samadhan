import type { DeliveryItem } from "@hackfusion/shared";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { readCode } from "../read-code";
import { ActivityRow } from "./activity-row";
import { ResendMessage } from "./resend-message";

export async function FailedMessageList({ items }: { items: DeliveryItem[] }) {
  const { text, language } = await getText();
  return items.map(({ id, channel, topic, retryCount, lastError, createdAt }) => (
    <ActivityRow
      date={formatDate(createdAt, language, true)}
      key={id}
      title={`${text.profile.channel[channel]} · ${readCode(topic)}`}
      details={[
        fill(text.staff.admin.attempts, { count: String(retryCount) }),
        lastError,
      ]}
    >
      <ResendMessage id={id} />
    </ActivityRow>
  ));
}
