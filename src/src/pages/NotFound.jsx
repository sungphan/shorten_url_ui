import { Link } from "react-router-dom";
import { ArrowRightIcon } from "../components/icons.jsx";
import { useI18n } from "../i18n/context.js";
import { usePageTitle } from "../lib/usePageTitle.js";

export default function NotFound() {
  const { home, t } = useI18n();
  usePageTitle(t("notFoundTitle"));
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-page px-4 py-8 text-center">
      <div className="w-full max-w-md rounded-2xl bg-surface p-8 shadow-lg ring-1 ring-line">
        <span className="inline-flex rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold tracking-wider text-brand dark:bg-link/15 dark:text-link">
          404
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{t("notFoundTitle")}</h1>
        <p className="mt-2 text-sm text-ink-3">{t("notFoundBody")}</p>
        <Link to={home} className="btn-primary mt-6 gap-2 px-6 py-2.5 text-sm">
          <span>{t("shortenAUrl")}</span>
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    </main>
  );
}
