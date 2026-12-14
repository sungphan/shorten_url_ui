import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerWithEmail } from "../../lib/firebase.js";
import { useI18n } from "../../i18n/context.js";
import PasswordField from "./PasswordField.jsx";
import { withAuthLock } from "../../lib/authLock.js";
import { AuthContext } from "../../../context/AuthContext.js";

export default function SignupForm() {
  const { t, apiError } = useI18n();
  const { clearAppSession } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [takenEmail, setTakenEmail] = useState(""); // address that already has an account
  const [createdEmail, setCreatedEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const data = new FormData(event.currentTarget);
    const name = data.get("name").trim();
    const email = data.get("email").trim();
    if (!email.toLowerCase().endsWith("@gmail.com")) {
      setError(t("emailTemporarilyUnsupported"));
      return;
    }
    if (name.length < 2) {
      setError(t("nameTooShort"));
      return;
    }
    setError("");
    setTakenEmail("");
    setCreatedEmail("");
    setLoading(true);

    try {
      await withAuthLock(() => registerWithEmail(name, email, data.get("password"), clearAppSession));
      navigate("/verify", { replace: true, state: { email } });
    } catch (err) {
      if (err.code === "account-created-verification-failed") {
        setCreatedEmail(email);
      } else if (err.code === "account-created-signout-failed") {
        setError(t("accountCreatedSignoutFailed"));
      } else if (err.code === "auth/email-already-in-use") {
        // Don't say how the account was made (password or Google): point at
        // every way in instead.
        setTakenEmail(email);
      } else {
        setError(apiError(err, "signUpFailed"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <label htmlFor="signup-name">{t("fullName")}</label>
      <input id="signup-name" name="name" autoComplete="name" minLength={2} maxLength={100} readOnly={loading} required />
      <label htmlFor="signup-email">{t("email")}</label>
      <input id="signup-email" name="email" type="email" autoComplete="email" readOnly={loading} required />
      <PasswordField
        id="signup-password"
        name="password"
        label={t("password")}
        autoComplete="new-password"
        minLength={8}
        aria-describedby="password-hint"
        readOnly={loading}
        required
      />
      <p id="password-hint" className="-mt-1.5 text-xs font-normal text-ink-3">{t("passwordHint")}</p>
      {error && <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{error}</p>}
      {createdEmail && <div role="alert" className="rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-sm"><p>{t("accountCreatedVerificationFailed")}</p><Link to="/auth?mode=signin" state={{ email: createdEmail }} className="link">{t("signInInstead")}</Link></div>}
      {takenEmail && (
        <div role="alert" className="rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-sm font-normal text-ink-2">
          <p className="font-medium break-words text-ink">{t("emailHasAccount", { email: takenEmail })}</p>
          <ul className="mt-2 grid gap-1.5">
            <li>
              <Link to="/auth?mode=signin" state={{ email: takenEmail }} className="link">{t("signInInstead")}</Link>
            </li>
            <li>
              <Link to="/forgot-password" state={{ email: takenEmail }} className="link">{t("setPasswordInstead")}</Link>
            </li>
          </ul>
          <p className="mt-2 text-xs text-ink-3">{t("emailHasAccountGoogle")}</p>
        </div>
      )}
      <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
        {loading ? t("signingUp") : t("signUp")}
      </button>
    </form>
  );
}
