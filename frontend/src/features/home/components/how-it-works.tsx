import { getText } from "@/lib/i18n/server";

export async function HowItWorks() {
  const { text } = await getText();
  return (
    <section>
      <h2 className="text-xl font-semibold">{text.home.howTitle}</h2>
      <ol className="mt-4 grid gap-5 rounded-2xl border bg-card p-5 md:grid-cols-3 md:gap-8 md:p-6">
        {text.home.steps.map(({ title, text: description }, index) => (
          <li key={title} className="flex gap-4">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-tint font-semibold text-primary"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="pt-1.5 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
