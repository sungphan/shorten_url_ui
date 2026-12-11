import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { sendResetEmail } from "../lib/firebase.js";
import Preferences from "../components/Preferences.jsx";
import { ArrowLeftIcon } from "../components/icons.jsx";
import { useI18n } from "../i18n/context.js";
import { usePageTitle } from "../lib/usePageTitle.js";

export default function ForgotPassword() {
  const { t } = useI18n();
  const [email, setEmail] = useState(useLocation().state?.email ?? "");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  usePageTitle(t("forgotTitle"));
  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    if (!email.trim().toLowerCase().endsWith("@gmail.com")) {
      setError(t("emailTemporarilyUnsupported"));
      return;
    }
    setLoading(true); setError("");
    try { await sendResetEmail(email.trim()); setSent(true); }
    catch { setError(t("resetFailed")); }
    finally { setLoading(false); }
  }
  return (
    <main className="flex min-h-dvh flex-col bg-page px-4 pt-3 pb-12">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
        <Link to="/auth?mode=signin" className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-2"><ArrowLeftIcon className="h-4 w-4" />{t("backToSignIn")}</Link>
        <Preferences />
      </header>
      <div className="flex flex-1 items-center justify-center py-8">
        <section className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-lg ring-1 ring-line sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">{t("forgotTitle")}</h1>
          {sent ? <p role="status" className="mt-2 text-sm break-words text-success">{t("resetLinkSent", { email })}</p> : <>
            <p className="mt-2 text-sm text-ink-3">{t("resetLinkIntro")}</p>
            <form onSubmit={submit} className="auth-form mt-5 max-w-none">
              <label htmlFor="reset-email">{t("email")}</label>
              <input id="reset-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={loading} required />
              {error && <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{error}</p>}
              <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">{loading ? t("sending") : t("sendResetLink")}</button>
            </form>
          </>}
        </section>
      </div>
    </main>
  );
}
