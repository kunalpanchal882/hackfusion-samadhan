import QRCode from "react-qr-code";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { getWhatsApp } from "../queries";
import { KeepFresh } from "./keep-fresh";
import { WhatsAppControls } from "./whatsapp-controls";

/** Links the helpline's WhatsApp number. Hidden when the server does not use a real account. */
export async function WhatsAppAccount() {
  const [{ text }, { state, qr, phone, problem }] = await Promise.all([
    getText(),
    getWhatsApp(),
  ]);
  if (state === "off" || state === "mock") return null;
  const { whatsapp } = text.staff.admin;
  const waiting = state === "scan" || state === "connecting";
  return (
    <section className="grid gap-5 rounded-2xl bg-card shadow-soft p-5 md:p-6">
      <div>
        <h2 className="text-xl font-medium">{whatsapp.title}</h2>
        <p className="mt-1 text-muted-foreground">{whatsapp.about}</p>
      </div>
      <p role="status" className="text-lg font-semibold">
        {state === "connected"
          ? fill(whatsapp.connected, { phone: phone ?? "" })
          : whatsapp.states[state]}
      </p>
      {problem && (
        <p className="rounded-lg bg-warning-tint px-4 py-3 text-sm text-warning">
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
            className="rounded-2xl border-16 border-white"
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
