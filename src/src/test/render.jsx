import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../i18n/I18nProvider.jsx";

/** Renders inside the providers every page needs, in the given language. */
export function renderWithApp(ui, { lang = "en", route = "/" } = {}) {
  localStorage.setItem("lang", lang);
  return render(
    <MemoryRouter initialEntries={[route === "/" && lang === "en" ? "/?lang=en" : route]}>
      <I18nProvider>{ui}</I18nProvider>
    </MemoryRouter>,
  );
}
