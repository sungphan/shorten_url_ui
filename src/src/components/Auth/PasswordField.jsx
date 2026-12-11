import { useState } from "react";
import { useI18n } from "../../i18n/context.js";
import { EyeIcon, EyeOffIcon } from "../icons.jsx";

// A password input with a show/hide toggle. Extra props go to the <input>.
export default function PasswordField({ id, label, ...inputProps }) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input id={id} type={visible ? "text" : "password"} maxLength={72} className="field pr-12" {...inputProps} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t("hidePassword") : t("showPassword")}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute inset-y-0 right-1 my-auto flex h-10 w-10 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </>
  );
}
