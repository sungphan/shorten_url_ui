import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import VerifyPage from "./pages/VerifyPage.jsx";
import NotFound from "./pages/NotFound.jsx";
import { AuthProvider } from "../context/AuthContext.jsx";
import { useI18n } from "./i18n/context.js";

// Pages most visitors never open load on demand.
const MyLinks = lazy(() => import("./pages/MyLinks.jsx"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.jsx"));

function App() {
  const { t } = useI18n();
  return (
    <AuthProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-surface px-4 py-2 text-ink shadow focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t("skipToContent")}
      </a>
      <div className="min-h-screen">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/links" element={<MyLinks />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
    </AuthProvider>
  );
}

export default App;
