import { getText } from "@/lib/i18n/server";

export async function HowItWorks() {
  const { text } = await getText();
  return (
    <section>
      <h2 className="text-xl font-semibold">{text.home.howTitle}</h2>
      <ol className="mt-4 grid gap-6 border-t pt-8 md:grid-cols-3 md:gap-10">
        {text.home.steps.map(({ title, text: description }, index) => (
          <li key={title} >
            <span
              className="flex size-9 items-center justify-center rounded-full bg-secondary text-sm font-semibold"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1 text-muted-foreground">{description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
