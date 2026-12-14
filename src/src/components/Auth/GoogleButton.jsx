import { useContext, useEffect, useState } from "react";
import { useI18n } from "../../i18n/context.js";
import { finishGoogleSignIn, getGoogleConfig, prepareGoogleSignIn, startGoogleSignIn } from "../../lib/firebase.js";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../../context/AuthContext.js";
import api from "../../../api/auth.js";
import { withAuthLock } from "../../lib/authLock.js";

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

// "Continue with Google" plus an "or" divider. Renders nothing when the backend
// has no Firebase project configured.
export default function GoogleButton() {
  const { home, t } = useI18n();
  const { authenticate, clearAppSession } = useContext(AuthContext);
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [configError, setConfigError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setConfigError(false);
    setReady(false);
    getGoogleConfig().then(async (cfg) => {
      if (!alive || !cfg) return;
      setEnabled(true);
      await prepareGoogleSignIn();
      if (alive) setReady(true);
    }).catch(() => { if (alive) setConfigError(true); });
    return () => {
      alive = false;
    };
  }, [attempt]);

  if (configError) return <div role="alert"><p>{t("googleConfigFailed")}</p><button type="button" className="link" onClick={() => setAttempt((value) => value + 1)}>{t("tryAgain")}</button></div>;
  if (!enabled) return null;

  async function handleClick() {
    setBusy(true);
    setError("");
    const generation = localStorage.getItem("auth_generation");
    try {
      const { credential, token } = await startGoogleSignIn();
      await withAuthLock(async () => {
        if (localStorage.getItem("auth_generation") !== generation) throw new Error("Session changed");
        const { data } = await api.oauthLogin(token);
        try { await finishGoogleSignIn(credential); authenticate(data.token, data.user); }
        catch (err) { clearAppSession(); throw err; }
      });
      navigate(home, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error === "google email requires separate verification" ? t("googleEmailNeedsVerification") : t("googleFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full">
      <button type="button" onClick={handleClick} disabled={busy || !ready} className="btn-secondary flex w-full items-center justify-center gap-3 py-3 text-sm">
        <GoogleMark />
        {busy ? t("googleSigningIn") : t("continueWithGoogle")}
      </button>
      {error && <p role="alert" className="mt-2.5 rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2 text-sm text-danger">{error}</p>}
      <div className="my-5 flex items-center gap-3 text-xs font-medium tracking-wider uppercase text-ink-3" role="separator">
        <span className="h-px flex-1 bg-line" />
        {t("orDivider")}
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
