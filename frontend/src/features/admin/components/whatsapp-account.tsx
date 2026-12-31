import QRCode from "react-qr-code";
import { fill } from "@/lib/i18n/language";
import { ChannelIcon } from "@/components/channel-icon";
import { getText } from "@/lib/i18n/server";
import { getWhatsApp } from "../queries";
import { KeepFresh } from "./keep-fresh";
import { WhatsAppControls } from "./whatsapp-controls";

/** Links the helpline's WhatsApp number. Hidden when the server does not use a real account. */
export async function WhatsAppAccount() {
  const [{ text }, { state, qr, phone, problem }] = await Promise.all([getText(), getWhatsApp()]);
  if (state === "off" || state === "mock") return null;
  const { whatsapp } = text.staff.admin;
  const waiting = state === "scan" || state === "connecting";
  return (
    <section id="whatsapp-setup" className="grid min-w-0 scroll-mt-4 gap-3 rounded-2xl bg-card p-4 shadow-soft sm:p-5">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ChannelIcon channel="WHATSAPP" />
          {whatsapp.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{whatsapp.about}</p>
      </div>
      {(!problem || state === "connected") && (
        <p role="status" className="text-lg font-semibold">
          {state === "connected" ? fill(whatsapp.connected, { phone: phone ?? "" }) : whatsapp.states[state]}
        </p>
      )}
      {problem && (
        <p role="status" className="rounded-lg bg-warning-tint px-4 py-3 text-sm text-warning">
          {whatsapp.problems[problem]}
        </p>
      )}
      {qr && (
        <div className="flex flex-wrap items-center gap-6">
          {/* Cameras need a dark code with a light edge, also on a dark page. */}
          <QRCode
            value={qr}
            size={224}
            title={whatsapp.states.scan}
            className="h-auto max-w-full shrink-0 rounded-2xl border-12 border-white"
          />
          <ol className="grid max-w-prose list-decimal gap-2 pl-5">
            {whatsapp.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <WhatsAppControls linked={state !== "unlinked"} />
      </div>
      {waiting && <KeepFresh seconds={3} />}
    </section>
  );
}
