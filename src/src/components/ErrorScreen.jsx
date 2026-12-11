import { AlertCircleIcon } from "./icons.jsx";
import { useI18n } from "../i18n/context.js";

export default function ErrorScreen() {
  const { t } = useI18n();
  return (
    <main role="alert" className="flex min-h-dvh flex-col items-center justify-center bg-page px-4 text-center text-ink">
      <div className="w-full max-w-md rounded-2xl bg-surface p-8 shadow-lg ring-1 ring-line">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertCircleIcon className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">{t("errorPageTitle")}</h1>
        <p className="mt-2 text-sm text-ink-3">{t("errorPageBody")}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn-primary mt-6 px-6 py-2.5 text-sm"
        >
          {t("reload")}
        </button>
      </div>
    </main>
  );
}
