import { useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Tabs } from "@base-ui/react/tabs";
import SignupForm from "../components/Auth/SignupForm";
import SigninForm from "../components/Auth/SigninForm";
import GoogleButton from "../components/Auth/GoogleButton.jsx";
import Preferences from "../components/Preferences.jsx";
import { ArrowLeftIcon } from "../components/icons.jsx";
import { assets } from "../assets/assets.js";
import { useI18n } from "../i18n/context.js";
import { gsap, useGSAP, withMotion } from "../lib/motion.js";
import { usePageTitle } from "../lib/usePageTitle.js";

export default function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { home, t } = useI18n();
  const mode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const isSignup = mode === "signup";
  const cardRef = useRef(null);
  usePageTitle(isSignup ? t("signUp") : t("signIn"));

  useGSAP(
    () =>
      withMotion(() => {
        gsap.from(cardRef.current, {
          opacity: 0,
          y: 14,
          duration: 0.45,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }, cardRef),
    { scope: cardRef },
  );

  return (
    <main className="flex min-h-dvh flex-col bg-page px-4 pt-3 pb-12">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
        <Link
          to={home}
          className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">{t("backToApp")}</span>
        </Link>
        <Preferences />
      </header>

      <div className="flex flex-1 items-center justify-center py-8">
        <section ref={cardRef} className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-lg ring-1 ring-line sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <Link to={home} className="mb-4 transition-opacity hover:opacity-80">
              <img
                src={assets.logo}
                width="64"
                height="36"
                alt={t("homeLink")}
                className="h-9 w-auto opacity-85 invert dark:opacity-100 dark:invert-0"
              />
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{isSignup ? t("signUp") : t("signIn")}</h1>
          </div>

          <Tabs.Root
            value={mode}
            onValueChange={(next) => next && setSearchParams({ mode: next }, { replace: true })}
            className="mb-6"
          >
            <Tabs.List className="relative grid grid-cols-2 rounded-full border border-line bg-surface-2/70 p-1">
              <Tabs.Indicator className="absolute top-1 left-0 h-[calc(100%-0.5rem)] w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full bg-surface shadow-xs ring-1 ring-black/5 transition-[transform,width] duration-200 ease-out dark:ring-white/10" />
              <Tabs.Tab
                value="signin"
                className="relative z-10 rounded-full py-2 text-sm font-medium text-ink-3 transition-colors hover:text-ink data-selected:text-ink"
              >
                {t("signIn")}
              </Tabs.Tab>
              <Tabs.Tab
                value="signup"
                className="relative z-10 rounded-full py-2 text-sm font-medium text-ink-3 transition-colors hover:text-ink data-selected:text-ink"
              >
                {t("signUp")}
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.Root>

          <GoogleButton />
          {isSignup ? <SignupForm /> : <SigninForm />}
        </section>
      </div>
    </main>
  );
}
