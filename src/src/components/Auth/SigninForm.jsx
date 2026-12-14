import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import auth from "../../../api/auth";
import { signInWithEmail } from "../../lib/firebase.js";
import { AuthContext } from "../../../context/AuthContext.js";
import { useI18n } from "../../i18n/context.js";
import PasswordField from "./PasswordField.jsx";
import { withAuthLock } from "../../lib/authLock.js";

export default function SigninForm() {
  const { authenticate, clearAppSession } = useContext(AuthContext);
  const { home, t, apiError } = useI18n();
  const navigate = useNavigate();
  const prefill = useLocation().state?.email ?? ""; // from "already has an account"
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const data = new FormData(event.currentTarget);
    setError("");
    setLoading(true);

    try {
      const email = data.get("email").trim();
      if (!email.toLowerCase().endsWith("@gmail.com")) {
        setError(t("emailTemporarilyUnsupported"));
        return;
      }
      const firebaseToken = await withAuthLock(async () => {
        const firebaseToken = await signInWithEmail(email, data.get("password"), clearAppSession);
        if (firebaseToken) {
          const { data: { token, user } } = await auth.oauthLogin(firebaseToken);
          authenticate(token, user);
        }
        return firebaseToken;
      });
      if (!firebaseToken) {
        navigate("/verify", { replace: true, state: { email } });
        return;
      }
      navigate(home, { replace: true });
    } catch (err) {
      setError(apiError(err, "signInFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <label htmlFor="signin-email">{t("email")}</label>
      <input id="signin-email" name="email" type="email" autoComplete="username" defaultValue={prefill} readOnly={loading} required />
      <PasswordField id="signin-password" name="password" label={t("password")} autoComplete="current-password" readOnly={loading} required />
      <Link to="/forgot-password" className="link -mt-1 justify-self-end text-sm">
        {t("forgotPasswordLink")}
      </Link>
      {error && <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
        {loading ? t("signingIn") : t("signIn")}
      </button>
    </form>
  );
}
