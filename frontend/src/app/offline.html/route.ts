import { LANGUAGE_COOKIE, LANGUAGES } from "@/lib/i18n/language";
import { BAR_COLORS, SAVED_THEME_IS_DARK } from "@/lib/theme";

/**
 * The page that the service worker keeps for when there is no connection. It carries its own styles
 * and all three languages, because nothing else can be loaded then. It holds no personal data.
 */
export function GET() {
  return new Response(PAGE, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

const messages = Object.entries(LANGUAGES)
  .map(
    ([code, { tag, text }]) => `
    <section lang="${tag}" data-language="${code}"${code === "EN" ? "" : " hidden"}>
      <h1>${text.install.offlineTitle}</h1>
      <p>${text.install.offlineText}</p>
      <button type="button">${text.common.retry}</button>
    </section>`,
  )
  .join("");

const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Samadhan</title>
<style>
  :root { --page: ${BAR_COLORS.light}; --text: #1d2433; --quiet: #434d63; --button: #2c5fc0; --on-button: #fff }
  .dark { --page: ${BAR_COLORS.dark}; --text: #e8edf7; --quiet: #b4c0d6; --button: #84adf9; --on-button: #0e1728; color-scheme: dark }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; background: var(--page); color: var(--text); font: 1rem/1.5 system-ui, sans-serif }
  main { max-width: 22rem; padding: 1.5rem; text-align: center }
  h1 { margin: 1rem 0 .5rem; font-size: 1.5rem; line-height: 1.25 }
  p { margin: 0 0 1.5rem; color: var(--quiet) }
  button { min-height: 3rem; padding: 0 1.75rem; border: 0; border-radius: 9rem; background: var(--button); color: var(--on-button); font: inherit; font-weight: 600 }
</style>
</head>
<body>
<main>${messages}
</main>
<script>
  if (${SAVED_THEME_IS_DARK}) document.documentElement.classList.add("dark");
  const saved = document.cookie.match(/(?:^|; )${LANGUAGE_COOKIE}=(\\w+)/)?.[1] ?? navigator.language.slice(0, 2).toUpperCase();
  const sections = [...document.querySelectorAll("section")];
  const shown = sections.find((section) => section.dataset.language === saved) ?? sections[0];
  for (const section of sections) section.hidden = section !== shown;
  document.documentElement.lang = shown.lang;
  for (const button of document.querySelectorAll("button")) button.onclick = () => location.reload();
  addEventListener("online", () => location.reload());
</script>
</body>
</html>`;
