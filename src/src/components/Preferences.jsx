import { Menu } from "@base-ui/react/menu";
import { useI18n } from "../i18n/context.js";
import { languages } from "../i18n/messages.js";
import { useTheme } from "../theme/context.js";
import { CheckIcon, GlobeIcon, MoonIcon, SunIcon } from "./icons.jsx";

const itemClass =
  "flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink outline-none select-none transition-colors data-highlighted:bg-surface-2";
const labelClass = "px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider uppercase text-ink-3";

// Language and light/dark theme, available whether or not you are signed in.
export default function Preferences({ onDark = false }) {
  const { t, lang, setLang } = useI18n();
  const { theme, resolved, setTheme } = useTheme();
  const ThemeIcon = resolved === "dark" ? MoonIcon : SunIcon;

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={t("preferences")}
        className={`flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors ${
          onDark
            ? "bg-white/10 text-white ring-1 ring-white/15 backdrop-blur-sm hover:bg-white/20 data-popup-open:bg-white/20"
            : "text-ink-2 hover:bg-surface-2 hover:text-ink data-popup-open:bg-surface-2"
        }`}
      >
        <GlobeIcon className="h-4 w-4" />
        <span>{lang.toUpperCase()}</span>
        <span className="mx-0.5 h-3.5 w-px bg-current opacity-25" aria-hidden="true" />
        <ThemeIcon className="h-4 w-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50 outline-none">
          <Menu.Popup className="w-56 origin-(--transform-origin) rounded-2xl border border-line bg-surface p-2 shadow-xl outline-none transition-[opacity,scale] duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
            <Menu.RadioGroup value={lang} onValueChange={setLang}>
              <Menu.GroupLabel className={labelClass}>{t("language")}</Menu.GroupLabel>
              {languages.map((l) => (
                <Menu.RadioItem key={l.code} value={l.code} closeOnClick className={itemClass}>
                  <span className="w-4">
                    <Menu.RadioItemIndicator>
                      <CheckIcon className="h-4 w-4" />
                    </Menu.RadioItemIndicator>
                  </span>
                  <span lang={l.code}>{l.label}</span>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
            <Menu.Separator className="my-2 h-px bg-line" />
            <Menu.RadioGroup value={theme} onValueChange={setTheme}>
              <Menu.GroupLabel className={labelClass}>{t("theme")}</Menu.GroupLabel>
              {[
                ["system", t("themeSystem")],
                ["light", t("themeLight")],
                ["dark", t("themeDark")],
              ].map(([value, label]) => (
                <Menu.RadioItem key={value} value={value} closeOnClick className={itemClass}>
                  <span className="w-4">
                    <Menu.RadioItemIndicator>
                      <CheckIcon className="h-4 w-4" />
                    </Menu.RadioItemIndicator>
                  </span>
                  {label}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
