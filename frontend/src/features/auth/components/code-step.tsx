"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { RequestError } from "@/lib/api/request-error";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

const SLOTS = [0, 1, 2, 3, 4, 5];

export function CodeStep({
  phone,
  pending,
  error,
  onVerify,
  onResend,
  onOtherNumber,
}: {
  phone: string;
  pending: boolean;
  error: unknown;
  onVerify: (code: string) => void;
  onResend: () => void;
  onOtherNumber: () => void;
}) {
  const { text } = useText();
  const wrongCode = error instanceof RequestError && error.status === 401;
  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        onVerify(String(new FormData(event.currentTarget).get("code")));
      }}
    >
      <div>
        <h1 className="text-3xl font-medium">{text.signIn.codeTitle}</h1>
        <p className="mt-2 text-muted-foreground">
          {fill(text.signIn.codeSent, { phone })}
        </p>
      </div>
      <InputOTP
        name="code"
        maxLength={SLOTS.length}
        pattern={REGEXP_ONLY_DIGITS}
        autoComplete="one-time-code"
        aria-label={text.signIn.code}
        aria-invalid={wrongCode}
        autoFocus
        required
        minLength={SLOTS.length}
        onComplete={onVerify}
      >
        <InputOTPGroup>
          {SLOTS.map((index) => (
            <InputOTPSlot key={index} index={index} />
          ))}
        </InputOTPGroup>
      </InputOTP>
      {wrongCode ? (
        <FieldError>{text.signIn.codeWrong}</FieldError>
      ) : (
        <FormError error={error} />
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {text.signIn.verify}
      </Button>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" onClick={onResend} disabled={pending}>
          {text.signIn.resend}
        </Button>
        <Button type="button" variant="ghost" onClick={onOtherNumber}>
          {text.signIn.otherNumber}
        </Button>
      </div>
    </form>
  );
}
