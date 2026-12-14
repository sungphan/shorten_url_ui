import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { act, renderHook } from "@testing-library/react";
import { I18nProvider } from "./I18nProvider.jsx";
import { useI18n } from "./context.js";
import { messages } from "./messages.js";

function setup(lang, route = "/auth") {
  localStorage.setItem("lang", lang);
  return renderHook(() => useI18n(), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[route]}><I18nProvider>{children}</I18nProvider></MemoryRouter>,
  }).result;
}

describe("i18n", () => {
  it("has the same keys in every language", () => {
    expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
  });

  it("picks plural forms", () => {
    const { t } = setup("en").current;
    expect(t("clicks", { count: 1 })).toMatch(/1 click\b/);
    expect(t("clicks", { count: 3 })).toMatch(/3 clicks/);
  });

  it("translates known API errors and falls back for unknown ones", () => {
    const { apiError, t } = setup("vi").current;
    const err = (error) => ({ response: { data: { error } } });
    expect(apiError(err("invalid email or password"))).toBe("Email hoặc mật khẩu không đúng.");
    expect(apiError(err("some new backend message"))).toBe(t("errorGeneric"));
    expect(apiError({ code: "ECONNABORTED", request: {} })).toBe(t("errorTimeout"));
    expect(apiError({ request: {} })).toBe(t("errorNetwork"));
  });
});

it("keeps homepage language and links in sync with the URL over saved preferences", () => {
  const result = setup("en", "/");
  expect(result.current.lang).toBe("vi");
  act(() => result.current.setLang("en"));
  expect(result.current.home).toBe("/?lang=en");
  act(() => result.current.setLang("vi"));
  expect(result.current.home).toBe("/");
  expect(setup("vi", "/?lang=en").current.lang).toBe("en");
});
