import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Collapsible } from "@base-ui/react/collapsible";
import { Toast } from "@base-ui/react/toast";
import url from "../../api/url";
import { AuthContext } from "../../context/AuthContext.js";
import { normalizeWebUrl } from "../normalizeWebUrl.js";
import { useI18n } from "../i18n/context.js";
import { fromLocalInput, toLocalInput } from "../lib/datetime.js";
import { gsap, useGSAP, withMotion } from "../lib/motion.js";
import QrPanel from "./QrPanel.jsx";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronRightIcon,
  ClockIcon,
  CopyIcon,
  ExternalLinkIcon,
  LinkIcon,
  PlusIcon,
  SlidersIcon,
} from "./icons.jsx";

export default function Hero({ notice }) {
  const { isLogined, logout } = useContext(AuthContext);
  const { t, apiError, formatDateTime } = useI18n();
  const toast = Toast.useToastManager();
  const [result, setResult] = useState(null);
  const [longUrl, setLongUrl] = useState("");
  const [alias, setAlias] = useState("");
  const [expiry, setExpiry] = useState("");
  const [error, setError] = useState("");
  const [sessionIssue, setSessionIssue] = useState(null);
  const [clearingSession, setClearingSession] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const copyTimerRef = useRef(null);
  const focusRef = useRef(null);
  const shouldFocus = useRef(false);
  const heroRef = useRef(null);
  const cardRef = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  useEffect(() => {
    if (shouldFocus.current) {
      focusRef.current?.focus();
      shouldFocus.current = false;
    }
  }, [result]);

  // Initial hero entrance: restrained, GPU-only stagger that respects reduced motion.
  useGSAP(
    () =>
      withMotion(() => {
        gsap.from("[data-hero-enter]", {
          opacity: 0,
          y: 16,
          duration: 0.55,
          ease: "power3.out",
          stagger: 0.08,
          clearProps: "transform,opacity",
        });
      }, heroRef),
    { scope: heroRef },
  );

  // When the card switches between the form and the result, its new content
  // fades up instead of popping in.
  useGSAP(
    () => {
      if (firstRender.current) {
        firstRender.current = false;
        return;
      }
      return withMotion(() => {
        // opacity, not autoAlpha: the new heading or input takes focus right
        // away, and a visibility:hidden element can't be focused.
        gsap.from(gsap.utils.toArray(cardRef.current.children), {
          opacity: 0,
          y: 10,
          duration: 0.35,
          ease: "power2.out",
          stagger: 0.05,
          clearProps: "all",
        });
      }, cardRef);
    },
    { scope: cardRef, dependencies: [result] },
  );

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    setSessionIssue(null);
    const original = normalizeWebUrl(longUrl);
    if (!original) {
      setError(t("urlInvalid"));
      return;
    }

    const expiresAt = fromLocalInput(expiry);
    if (expiry && !expiresAt) {
      setError(t("invalidLocalExpiry"));
      return;
    }
    setError("");
    const requestedToken = localStorage.getItem("jwt_token");
    setLoading(true);
    try {
      const { data } = await url.getShortcode(original, {
        alias: isLogined ? alias.trim() : "",
        expiresAt,
      });
      const returnedUrl = data?.url;
      const short = normalizeWebUrl(
        typeof returnedUrl === "string" && /^(?:localhost|127\.0\.0\.1)(?=[:/]|$)/i.test(returnedUrl)
          ? `http://${returnedUrl}`
          : returnedUrl,
      );
      if (!short) {
        setError(t("badServerLink"));
        return;
      }
      shouldFocus.current = true;
      setResult({ short, original, expiresAt: data?.expires_at ?? null });
    } catch (err) {
      const expired = err.code === "ERR_SESSION_EXPIRED" || (err.response?.status === 401 && err.config?.headers?.Authorization);
      const sameSession = localStorage.getItem("jwt_token") === requestedToken;
      setSessionIssue(expired && sameSession ? { token: requestedToken } : null);
      setError(expired && sameSession ? t("sessionExpiredGuest") : apiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function continueAsGuest() {
    if (clearingSession || !sessionIssue) return;
    if (isLogined || localStorage.getItem("jwt_token") !== sessionIssue.token) {
      setSessionIssue(null);
      setError("");
      return;
    }
    setClearingSession(true);
    try {
      await logout(sessionIssue.token);
      setSessionIssue(null);
      setError("");
    } catch {
      setError(t("signOutFailed"));
    } finally {
      setClearingSession(false);
    }
  }

  async function copyLink(link, titleKey, key) {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedKey(key);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
      toast.add({ title: t(titleKey), description: link });
    } catch {
      toast.add({ title: t("copyFailed"), description: t("copyFailedHint"), type: "error" });
    }
  }

  function reset() {
    shouldFocus.current = true;
    setCopiedKey(null);
    setResult(null);
    setLongUrl("");
    setAlias("");
    setExpiry("");
  }

  const origin = typeof window !== "undefined" ? window.location.host : "";
  const showSessionIssue = sessionIssue && !isLogined && localStorage.getItem("jwt_token") === sessionIssue.token;

  return (
    <main
      id="main"
      ref={heroRef}
      className="hero-bg flex min-h-dvh flex-col items-center justify-center bg-gray-900 bg-cover bg-center px-4 pt-24 pb-8"
    >
      <div className="mb-7 max-w-xl text-center">
        <h1 data-hero-enter className="text-3xl font-bold tracking-tight text-white drop-shadow-sm md:text-5xl">{t("homeTitle")}</h1>
        <p data-hero-enter className="mt-2.5 text-sm font-medium text-white/85 drop-shadow-xs sm:text-base">{t("appTagline")}</p>
      </div>

      <section ref={cardRef} data-hero-enter className="w-full max-w-xl rounded-2xl bg-surface p-6 text-ink shadow-xl ring-1 ring-black/8 dark:ring-white/10 sm:p-8">
        {notice && (
          <p role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-medium text-success">
            <CheckIcon className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </p>
        )}
        {result ? (
          <>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-success">
                <CheckIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 tabIndex={-1} ref={focusRef} className="text-lg font-semibold tracking-tight sm:text-xl">
                  {t("yourShortLink")}
                </h2>
                {result.expiresAt && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-3">
                    <ClockIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>{t("expiresOn", { date: formatDateTime(result.expiresAt) })}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-brand/20 bg-brand/[0.04] p-4 dark:border-link/25 dark:bg-link/[0.07]">
              <div className="flex items-center justify-between gap-3">
                <a
                  href={result.short}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 flex-1 text-base font-semibold break-all text-link transition-colors hover:text-link-hover hover:underline sm:text-lg"
                >
                  {result.short}
                </a>
                <a
                  href={result.short}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={result.short}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-surface hover:text-link"
                >
                  <ExternalLinkIcon className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-2.5 flex items-baseline gap-1.5 border-t border-line/80 pt-2.5 text-xs text-ink-3">
                <span className="shrink-0 font-medium text-ink-2">{t("originalUrl")}</span>
                <a
                  href={result.original}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={result.original}
                  className="min-w-0 flex-1 truncate transition-colors hover:text-ink hover:underline"
                >
                  {result.original}
                </a>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => copyLink(result.short, "shortLinkCopied", "short")}
                className="btn-primary gap-2 px-4 py-2.5 text-sm"
              >
                {copiedKey === "short" ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
                <span>{copiedKey === "short" ? t("copied") : t("copyShortLink")}</span>
              </button>
              <button
                type="button"
                onClick={() => copyLink(result.original, "originalLinkCopied", "original")}
                className="btn-secondary gap-2 px-4 py-2.5 text-sm"
              >
                {copiedKey === "original" ? <CheckIcon className="h-4 w-4 text-success" /> : <CopyIcon className="h-4 w-4 text-ink-3" />}
                <span>{copiedKey === "original" ? t("copied") : t("copyOriginalLink")}</span>
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-line bg-surface-2/60 p-4">
              <QrPanel value={result.short} layout="horizontal" heading={t("qrCode")} hint={t("qrHint")} />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <button
                type="button"
                onClick={reset}
                className="-ml-2.5 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
              >
                <PlusIcon className="h-4 w-4" />
                <span>{t("shortenAnother")}</span>
              </button>
              {isLogined ? (
                <Link
                  to="/links"
                  className="-mr-2.5 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-link transition-colors hover:bg-brand/10 hover:text-link-hover"
                >
                  <span>{t("viewInMyLinks")}</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              ) : (
                <p className="text-xs text-ink-3">
                  {t("guestSavePrompt")}{" "}
                  <Link to="/auth?mode=signin" className="link font-medium">{t("signIn")}</Link>
                </p>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <label htmlFor="url-form" className="block text-sm font-semibold text-ink-2">{t("urlLabel")}</label>
            <div className="relative mt-2">
              <LinkIcon className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-ink-3" />
              <input
                id="url-form"
                ref={focusRef}
                className="field py-3.5 pl-11"
                type="text"
                inputMode="url"
                autoComplete="url"
                autoCapitalize="none"
                spellCheck={false}
                value={longUrl}
                onChange={(event) => {
                  setLongUrl(event.target.value);
                  setError("");
                }}
                placeholder={t("urlPlaceholder")}
                readOnly={loading}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "shorten-error" : undefined}
                required
              />
            </div>

            <Collapsible.Root className="mt-4 overflow-hidden rounded-xl border border-line bg-surface-2/40 transition-colors data-open:bg-surface-2/60">
              <Collapsible.Trigger className="group flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-ink-2 transition-colors hover:text-ink">
                <span className="inline-flex items-center gap-2">
                  <SlidersIcon className="h-4 w-4 text-ink-3" />
                  <span>{t("moreOptions")}</span>
                </span>
                <ChevronRightIcon className="h-4 w-4 text-ink-3 transition-transform duration-200 ease-out group-data-panel-open:rotate-90" />
              </Collapsible.Trigger>
              <Collapsible.Panel className="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out data-starting-style:h-0 data-starting-style:opacity-0 data-ending-style:h-0 data-ending-style:opacity-0">
                <div className="mx-4 grid gap-4 border-t border-line/80 pt-4 pb-4">
                  <div>
                    <label htmlFor="alias" className="block text-sm font-medium text-ink-2">{t("aliasLabel")}</label>
                    <div className="mt-1.5 flex items-stretch overflow-hidden rounded-xl border border-field bg-surface shadow-2xs transition-colors focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15">
                      {origin && (
                        <span className="hidden items-center border-r border-line bg-surface-2 px-3 text-sm text-ink-3 select-none sm:flex" aria-hidden="true">
                          {origin}/
                        </span>
                      )}
                      <input
                        id="alias"
                        className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-base text-ink placeholder:text-ink-3/65 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                        value={alias}
                        onChange={(e) => {
                          setAlias(e.target.value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32));
                          setError("");
                        }}
                        placeholder="summer-sale"
                        autoCapitalize="none"
                        spellCheck={false}
                        minLength={3}
                        maxLength={32}
                        pattern="[A-Za-z0-9_\-]{3,32}"
                        disabled={!isLogined || loading}
                        aria-describedby="alias-hint"
                      />
                    </div>
                    <p id="alias-hint" className="mt-1.5 text-xs break-all text-ink-3">
                      {isLogined ? (
                        t("aliasHint", { example: `${origin}/${alias || "summer-sale"}` })
                      ) : (
                        <Link to="/auth?mode=signin" className="link">{t("aliasSignIn")}</Link>
                      )}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="expiry" className="block text-sm font-medium text-ink-2">{t("expiryLabel")}</label>
                    <input
                      id="expiry"
                      type="datetime-local"
                      className="field mt-1.5 py-2.5"
                      value={expiry}
                      min={toLocalInput(new Date(Date.now() + 60_000))}
                      onChange={(e) => {
                        setExpiry(e.target.value);
                        setError("");
                      }}
                      readOnly={loading}
                      aria-describedby="expiry-hint"
                    />
                    <p id="expiry-hint" className="mt-1.5 text-xs text-ink-3">{t("expiryHint")}</p>
                  </div>
                </div>
              </Collapsible.Panel>
            </Collapsible.Root>

            {error && (!sessionIssue || showSessionIssue) && (
              <p id="shorten-error" role="alert" className="mt-3.5 flex items-center gap-2 rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
                <AlertCircleIcon className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}
            {showSessionIssue && (
              <button type="button" onClick={continueAsGuest} disabled={clearingSession} className="link mt-3 text-sm">
                {clearingSession ? t("signingOut") : t("continueAsGuest")}
              </button>
            )}
            <button type="submit" disabled={loading} className="btn-primary mt-5 w-full gap-2 py-3.5 text-base">
              <span>{loading ? t("shortening") : t("getShortLink")}</span>
              {!loading && <ArrowRightIcon className="h-4 w-4" />}
            </button>
            <span role="status" className="sr-only">{loading ? t("shorteningStatus") : ""}</span>
          </form>
        )}
      </section>
      {!result && !isLogined && (
        <details className="mt-5 w-full max-w-xl text-sm text-white">
          <summary className="cursor-pointer text-center">{t("guestQuestion")}</summary>
          <p className="mt-2 text-center leading-relaxed">{t("guestAnswer")}</p>
        </details>
      )}
    </main>
  );
}
