import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { I18nProvider } from "./I18nProvider.jsx";
import { useI18n } from "./context.js";
import { messages } from "./messages.js";

function setup(lang) {
  localStorage.setItem("lang", lang);
  return renderHook(() => useI18n(), { wrapper: I18nProvider }).result.current;
}

describe("i18n", () => {
  it("has the same keys in every language", () => {
    expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
  });

  it("picks plural forms", () => {
    const { t } = setup("en");
    expect(t("clicks", { count: 1 })).toMatch(/1 click\b/);
    expect(t("clicks", { count: 3 })).toMatch(/3 clicks/);
  });

  it("translates known API errors and falls back for unknown ones", () => {
    const { apiError, t } = setup("vi");
    const err = (error) => ({ response: { data: { error } } });
    expect(apiError(err("invalid email or password"))).toBe("Email hoặc mật khẩu không đúng.");
    expect(apiError(err("some new backend message"))).toBe(t("errorGeneric"));
    expect(apiError({ request: {} })).toBe(t("errorNetwork"));
  });
});
