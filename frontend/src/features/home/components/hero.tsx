import { SearchIcon } from "lucide-react";
import Form from "next/form";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

/** One question, answered in a search pill: what, where, and a round button. */
export async function Hero({ talukas }: { talukas: string[] }) {
  const { text, language } = await getText();
  const segment =
    "flex min-w-0 flex-col justify-center rounded-full px-7 py-2.5 text-left transition-colors duration-200 hover:bg-secondary has-focus-visible:bg-background has-focus-visible:shadow-raised";
  return (
    <section className="mx-auto w-full max-w-3xl pt-4 text-center md:pt-10">
      <h1 className="text-3xl font-bold text-balance">{text.home.title}</h1>
      <p className="mx-auto mt-2 max-w-xl text-pretty text-muted-foreground">
        {text.home.subtitle}
      </p>
      <Form
        action="/report"
        className="mt-8 grid items-stretch rounded-3xl border bg-background shadow-raised md:h-16 md:grid-cols-[1fr_auto_auto] md:rounded-full"
      >
        <label className={segment}>
          <span className="text-xs font-semibold">{text.home.what}</span>
          <input
            name="about"
            maxLength={500}
            placeholder={text.home.prompt}
            className="w-full truncate bg-transparent outline-none placeholder:text-muted-foreground max-md:min-h-9 md:text-sm"
          />
        </label>
        <label className={`${segment} max-md:border-t max-md:rounded-none md:w-52`}>
          <span className="text-xs font-semibold">{text.home.where}</span>
          <select
            name="taluka"
            defaultValue=""
            className="-ml-1 w-full cursor-pointer bg-transparent outline-none max-md:min-h-9 md:text-sm"
          >
            <option value="">{text.home.anyTaluka}</option>
            {talukas.map((taluka) => (
              <option key={taluka} value={taluka}>
                {policyText(taluka, language)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="m-2 flex h-12 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white transition-[background-color,transform] duration-200 ease-standard hover:bg-primary active:scale-95 max-md:bg-primary md:w-12"
        >
          <SearchIcon className="size-5" strokeWidth={2.5} aria-hidden="true" />
          <span className="md:sr-only">{text.home.start}</span>
        </button>
      </Form>
    </section>
  );
}
