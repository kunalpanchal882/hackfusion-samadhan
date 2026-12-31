"use client";

import { BellRingIcon } from "lucide-react";
import type { ChannelPreference } from "@hackfusion/shared";
import { useState } from "react";
import { ChannelIcon } from "@/components/channel-icon";
import { FormError } from "@/components/forms/form-error";
import { Switch } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { cn } from "@/lib/utils";
import { useText } from "@/lib/i18n/text-provider";
import { setChannel } from "../actions";
import { EmailForm } from "./email-form";

export function ChannelSettings({
  saved,
  title,
  hint,
  panel = false,
}: {
  saved: ChannelPreference[];
  /** Other words for the same choice, such as right after sending a complaint. */
  title?: string;
  hint?: string;
  panel?: boolean;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const [channels, setChannels] = useState(saved);
  return (
    <section className={cn("grid min-w-0 gap-3", panel && "rounded-2xl bg-card p-4 shadow-soft sm:p-5")} aria-labelledby="channels-title">
      <div>
        <h2 id="channels-title" className="flex items-center gap-2 text-lg font-semibold">
          <BellRingIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {title ?? text.profile.channels}
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">{hint ?? text.profile.channelsHint}</p>
      </div>
      <ul className={cn("divide-y", panel ? "border-t" : "rounded-2xl bg-card px-5 shadow-soft")}>
        {channels.map(({ channel, enabled, available, destination }) => (
          <li key={channel} className="py-3">
            <label className="flex min-h-11 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted">
                <ChannelIcon channel={channel} />
              </span>
              <span className="min-w-0 flex-1 wrap-anywhere">
                <span className="block font-medium">{text.profile.channel[channel]}</span>
                <span className="text-sm text-muted-foreground">
                  {available ? destination : text.profile.unavailable}
                </span>
              </span>
              <Switch
                checked={enabled && destination !== null}
                disabled={pending || !available || destination === null}
                onCheckedChange={(checked) =>
                  run(async () => setChannels(await setChannel(channel, checked)))
                }
              />
            </label>
            {channel === "EMAIL" && available && <EmailForm />}
          </li>
        ))}
      </ul>
      <FormError error={error} />
    </section>
  );
}
