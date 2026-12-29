"use client";

import { phoneSchema } from "@hackfusion/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { requestCode, verifyCode } from "../actions";
import { CodeStep } from "./code-step";
import { PhoneStep } from "./phone-step";

export function SignInForm({ next }: { next: string }) {
  const { language } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [phone, setPhone] = useState("");
  const [challengeId, setChallengeId] = useState<string | null>(null);

  const send = (value: string) =>
    run(async () => {
      const number = phoneSchema.parse(value);
      const challenge = await requestCode(number, language);
      setPhone(number);
      setChallengeId(challenge.challengeId);
    });

  if (!challengeId) {
    return <PhoneStep onSend={send} pending={pending} error={error} />;
  }
  return (
    <CodeStep
      phone={phone}
      pending={pending}
      error={error}
      onResend={() => send(phone)}
      onOtherNumber={() => setChallengeId(null)}
      onVerify={(code) =>
        run(async () => {
          await verifyCode({ challengeId, phone, code, language });
          router.replace(next as "/");
          router.refresh();
        })
      }
    />
  );
}
