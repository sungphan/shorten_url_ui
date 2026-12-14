import { useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiErrorsVi, messages } from "./messages.js";
import { I18nContext } from "./context.js";

const STORAGE_KEY = "lang";

function initialLanguage() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && messages[saved]) return saved;
  return navigator.language?.toLowerCase().startsWith("vi") ? "vi" : "en";
}

function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

export function I18nProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [preferred, setLangState] = useState(initialLanguage);
  const onHome = location.pathname === "/";
  const english = new URLSearchParams(location.search).get("lang") === "en";
  const lang = onHome ? (english ? "en" : "vi") : preferred;
  const home = lang === "en" ? "/?lang=en" : "/";

  if (preferred !== lang) setLangState(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    if (!messages[next]) return;
    localStorage.setItem(STORAGE_KEY, next);
    if (onHome) {
      const params = new URLSearchParams(location.search);
      if (next === "en") params.set("lang", next);
      else params.delete("lang");
      navigate({ search: params.toString(), hash: location.hash }, { replace: true, state: location.state });
    } else setLangState(next);
  }, [location, navigate, onHome]);

  const value = useMemo(() => {
    const dict = messages[lang];
    const locale = lang === "vi" ? "vi-VN" : "en-US";
    const plural = new Intl.PluralRules(locale);
    const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
    const dateTimeFmt = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
    const numberFmt = new Intl.NumberFormat(locale);

    function t(key, vars = {}) {
      let template = dict[key];
      if (template === undefined && "count" in vars) {
        template = dict[`${key}_${plural.select(vars.count)}`] ?? dict[`${key}_other`];
      }
      if (template === undefined) template = messages.en[key] ?? key;
      const shown = "count" in vars ? { ...vars, count: numberFmt.format(vars.count) } : vars;
      return fill(template, shown);
    }

    const safe = (fmt) => (value) => {
      const date = value instanceof Date ? value : new Date(value);
      return Number.isNaN(date.getTime()) ? "" : fmt.format(date);
    };

    // Turns an axios error into a message in the current language.
    function apiError(err, fallbackKey = "errorGeneric") {
      if (err?.code === "ECONNABORTED" || err?.code === "ETIMEDOUT") return t("errorTimeout");
      if (err?.response === undefined && err?.request) return t("errorNetwork");
      const message = err?.response?.data?.error;
      if (typeof message !== "string" || !message) return t(fallbackKey);
      if (lang === "vi") return apiErrorsVi[message] ?? t(fallbackKey);
      return message.charAt(0).toUpperCase() + message.slice(1) + (/[.!?]$/.test(message) ? "" : ".");
    }

    return {
      lang,
      home,
      setLang,
      t,
      apiError,
      formatDate: safe(dateFmt),
      formatDateTime: safe(dateTimeFmt),
      formatNumber: (n) => numberFmt.format(n),
    };
  }, [lang, home, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
