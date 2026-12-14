import { useContext, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.js";
import Hero from "../components/Hero";
import Navbar from "../components/Navbar";
import { useI18n } from "../i18n/context.js";
import { usePageTitle } from "../lib/usePageTitle.js";

const origin = new URL(document.querySelector('link[rel="canonical"]')?.href ?? window.location.href).origin;

export default function Home() {
  const { state } = useLocation();
  const { isLogined, accountId } = useContext(AuthContext);
  const { t, lang, home } = useI18n();
  usePageTitle(t("homeSeo"), { exact: true });

  useEffect(() => {
    const head = document.head;
    const tags = [];
    function setTag(tag, attrs, text) {
      const node = document.createElement(tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      if (text) node.textContent = text;
      head.append(node);
      tags.push(node);
    }

    head.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[property="og:url"], link[rel="canonical"], link[hreflang], script[data-home-schema]').forEach(node => node.remove());
    const url = new URL(home, origin).href;
    setTag("meta", { name: "description", content: t("homeDescription") });
    setTag("meta", { property: "og:description", content: t("homeDescription") });
    setTag("meta", { property: "og:title", content: t("homeSeo") });
    setTag("meta", { property: "og:url", content: url });
    setTag("link", { rel: "canonical", href: url });
    setTag("link", { rel: "alternate", hreflang: "vi", href: origin + "/" });
    setTag("link", { rel: "alternate", hreflang: "en", href: origin + "/?lang=en" });
    setTag("script", { type: "application/ld+json", "data-home-schema": "" }, JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebSite", name: "TinyR", url: origin + "/" },
        { "@type": "WebApplication", name: "TinyR", url, inLanguage: lang, applicationCategory: "UtilitiesApplication", operatingSystem: "Web" },
      ],
    }));
    return () => tags.forEach(node => node.remove());
  }, [home, lang, t]);

  let notice = "";
  if (isLogined && state?.emailVerified) notice = t("emailVerified");
  if (isLogined && state?.passwordReset) notice = t("resetDone");

  return (
    <>
      <Navbar />
      <Hero key={accountId} notice={notice} />
    </>
  );
}
