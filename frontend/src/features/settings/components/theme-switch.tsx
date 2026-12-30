"use client";

import { MonitorSmartphoneIcon, MoonIcon, SunIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useText } from "@/lib/i18n/text-provider";
import { isTheme, onThemeChange, savedTheme, saveTheme, THEMES } from "@/lib/theme";

const ICONS = { light: SunIcon, dark: MoonIcon, device: MonitorSmartphoneIcon };

/** Light, dark or the device's own setting. `labelled` also shows the choice in words. */
export function ThemeSwitch({ labelled = false }: { labelled?: boolean }) {
  const { text } = useText();
  // The server cannot know the choice, so it draws "same as device" first.
  const theme = useSyncExternalStore(onThemeChange, savedTheme, () => "device" as const);
  const Icon = ICONS[theme];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        title={text.app.theme}
        className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition-colors duration-200 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Icon className="size-4" aria-hidden="true" />
        <span className="sr-only">{text.app.theme}</span>
        <span className={labelled ? undefined : "max-xl:sr-only"}>{text.app.themes[theme]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={labelled ? "start" : "end"}>
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(next: unknown) => {
            if (isTheme(next)) saveTheme(next);
          }}
        >
          {THEMES.map((value) => {
            const ItemIcon = ICONS[value];
            return (
              <DropdownMenuRadioItem key={value} value={value} closeOnClick className="min-h-11 gap-3 pl-4">
                <ItemIcon aria-hidden="true" />
                {text.app.themes[value]}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
