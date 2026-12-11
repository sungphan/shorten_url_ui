import VerifyEmail from "../components/VerifyEmail";
import Preferences from "../components/Preferences.jsx";
import { useI18n } from "../i18n/context.js";
import { usePageTitle } from "../lib/usePageTitle.js";

export default function VerifyPage() {
  const { t } = useI18n();
  usePageTitle(t("verifyTitle"));
  return (
    <main className="flex min-h-dvh flex-col bg-page px-4 pt-3 pb-12">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-end">
        <Preferences />
      </header>
      <div className="flex flex-1 items-center justify-center py-8">
        <VerifyEmail />
      </div>
    </main>
  );
}
