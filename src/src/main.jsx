import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { Tooltip } from "@base-ui/react/tooltip";
import Toaster from "./components/Toaster.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { I18nProvider } from "./i18n/I18nProvider.jsx";
import { ThemeProvider } from "./theme/ThemeProvider.jsx";

createRoot(document.getElementById("root")).render(
  <I18nProvider>
    <ThemeProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <Toaster>
            <Tooltip.Provider delay={300}>
              <App />
            </Tooltip.Provider>
          </Toaster>
        </BrowserRouter>
      </ErrorBoundary>
    </ThemeProvider>
  </I18nProvider>,
);
