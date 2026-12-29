import { getText } from "@/lib/i18n/server";

export async function HowItWorks() {
  const { text } = await getText();
  return (
    <section>
      <h2 className="text-xl font-medium">{text.home.howTitle}</h2>
      <ol className="mt-4 grid gap-3">
        {text.home.steps.map(({ title, text: description }, index) => (
          <li key={title} className="flex gap-3 rounded-2xl bg-card p-4 shadow-soft">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-tint font-medium text-primary"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="pt-1 font-medium">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
