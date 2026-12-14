import { useContext } from "react";
import { useLocation } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.js";
import Hero from "../components/Hero";
import Navbar from "../components/Navbar";
import { useI18n } from "../i18n/context.js";
import { usePageTitle } from "../lib/usePageTitle.js";

export default function Home() {
  const { state } = useLocation();
  const { isLogined, accountId } = useContext(AuthContext);
  const { t } = useI18n();
  usePageTitle(`TinyR · ${t("appTagline")}`, { exact: true });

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
