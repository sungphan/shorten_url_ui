import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.js";
import { renderWithApp } from "../test/render.jsx";
import { useI18n } from "../i18n/context.js";
import Home from "./Home.jsx";

vi.mock("../components/Navbar", () => ({ default: () => null }));
vi.mock("../components/Hero", () => ({ default: () => null }));

function Flow() {
  const { setLang } = useI18n();
  const navigate = useNavigate();
  return <>
    <Link to="/">Home</Link>
    <Link to="/auth">Auth</Link>
    <button onClick={() => setLang("en")}>English</button>
    <button onClick={() => navigate(-1)}>Back</button>
    <Routes><Route path="/" element={<Home />} /><Route path="/auth" element={null} /></Routes>
  </>;
}

it("creates and removes home metadata across client navigation and Back", async () => {
  const user = userEvent.setup();
  renderWithApp(<AuthContext.Provider value={{}}><Flow /></AuthContext.Provider>, { route: "/auth" });
  const check = (lang) => {
    const tags = document.head.querySelectorAll('link[rel="canonical"]');
    expect(tags).toHaveLength(lang ? 1 : 0);
    expect(document.head.querySelectorAll('link[hreflang]')).toHaveLength(lang ? 2 : 0);
    const scripts = document.head.querySelectorAll('script[data-home-schema]');
    expect(scripts).toHaveLength(lang ? 1 : 0);
    if (!lang) return;
    const url = location.origin + (lang === "vi" ? "/" : "/?lang=en");
    expect(tags[0].href).toBe(url);
    expect(JSON.parse(scripts[0].textContent)["@graph"][1]).toMatchObject({ url, inLanguage: lang });
    expect(document.head.querySelector('meta[property="og:url"]').content).toBe(url);
  };
  for (const [button, lang] of [["Home", "vi"], ["English", "en"], ["Auth", null], ["Back", "en"]]) {
    await user.click(screen.getByText(button));
    check(lang);
  }
});
