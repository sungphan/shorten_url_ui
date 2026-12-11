import { Toast } from "@base-ui/react/toast";
import { useI18n } from "../i18n/context.js";
import { AlertCircleIcon, CheckIcon, CloseIcon } from "./icons.jsx";

function ToastList() {
  const { toasts } = Toast.useToastManager();
  const { t } = useI18n();
  return toasts.map((toast) => {
    const isError = toast.type === "error";
    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        className={`pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3.5 text-sm shadow-xl ring-1 transition-[opacity,translate] duration-200 ease-out data-starting-style:translate-y-2 data-starting-style:opacity-0 data-ending-style:opacity-0 ${
          isError
            ? "bg-danger-soft text-danger ring-danger-line"
            : "bg-slate-900 text-white ring-white/10 dark:bg-surface-2 dark:text-ink dark:ring-line"
        }`}
      >
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
            isError ? "bg-danger/15 text-danger" : "bg-emerald-500/20 text-emerald-400"
          }`}
        >
          {isError ? <AlertCircleIcon className="h-3.5 w-3.5" /> : <CheckIcon className="h-3.5 w-3.5" />}
        </span>
        <Toast.Content className="min-w-0 flex-1">
          <Toast.Title className="font-medium break-words" />
          <Toast.Description className="mt-0.5 truncate text-xs opacity-80" />
        </Toast.Content>
        <Toast.Close
          aria-label={t("dismiss")}
          className="-mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-70 transition-opacity hover:opacity-100"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </Toast.Close>
      </Toast.Root>
    );
  });
}

// Wraps the app so any component can call Toast.useToastManager().add(...).
export default function Toaster({ children }) {
  return (
    <Toast.Provider timeout={4000} limit={3}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col items-stretch gap-2 sm:left-auto sm:w-96">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
