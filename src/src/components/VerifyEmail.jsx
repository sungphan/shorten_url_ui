import { Link, useLocation } from "react-router-dom";
import { useI18n } from "../i18n/context.js";

export default function VerifyEmail() {
  const { t } = useI18n();
  const email = useLocation().state?.email;
  return (
    <section className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-lg ring-1 ring-line sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink">{t("verifyTitle")}</h1>
      <p className="mt-2 text-sm break-words text-ink-3">{email ? t("verifyLinkSent", { email }) : t("verifyLinkInstructions")}</p>
      <Link className="link mt-5 inline-block text-sm font-medium" to="/auth?mode=signin">{t("backToSignIn")}</Link>
    </section>
  );
}
