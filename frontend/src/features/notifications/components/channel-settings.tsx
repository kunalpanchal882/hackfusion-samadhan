"use client";

import type { ChannelPreference } from "@hackfusion/shared";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Switch } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { setChannel } from "../actions";
import { EmailForm } from "./email-form";

export function ChannelSettings({
  saved,
  title,
  hint,
}: {
  saved: ChannelPreference[];
  /** Other words for the same choice, such as right after sending a complaint. */
  title?: string;
  hint?: string;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const [channels, setChannels] = useState(saved);
  return (
    <section className="grid gap-4" aria-labelledby="channels-title">
      <div>
        <h2 id="channels-title" className="text-xl font-medium">
          {title ?? text.profile.channels}
        </h2>
        <p className="mt-1 text-muted-foreground">{hint ?? text.profile.channelsHint}</p>
      </div>
      <ul className="divide-y rounded-2xl bg-card shadow-soft px-5">
        {channels.map(({ channel, enabled, available, destination }) => (
          <li key={channel} className="py-3">
            <label className="flex min-h-11 items-center justify-between gap-4">
              <span>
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
