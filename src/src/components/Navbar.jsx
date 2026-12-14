import { useContext, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { assets } from "../assets/assets.js";
import { AuthContext } from "../../context/AuthContext.js";
import { useI18n } from "../i18n/context.js";
import AvatarMenu from "./AvatarMenu.jsx";
import Preferences from "./Preferences.jsx";
import { LinkIcon } from "./icons.jsx";

export default function Navbar({ solid = false }) {
  const { isLogined } = useContext(AuthContext);
  const { home, t } = useI18n();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(() => window.scrollY > 10);
  const isSolid = solid || scrolled;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      aria-label="Main"
      className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 px-4 py-3 transition-all duration-200 md:px-16 lg:px-24 xl:px-32 ${
        isSolid ? "border-b border-line/80 bg-surface/85 shadow-2xs backdrop-blur-md" : ""
      }`}
    >
      <Link to={home} className="shrink-0 rounded-lg transition-opacity hover:opacity-80">
        <img
          src={assets.logo}
          width="64"
          height="36"
          alt={t("homeLink")}
          className={`h-9 w-auto transition-[filter,opacity] ${isSolid ? "opacity-85 invert dark:opacity-100 dark:invert-0" : "drop-shadow-xs"}`}
        />
      </Link>
      <div className="flex items-center gap-2">
        {isLogined && pathname !== "/links" && (
          <Link
            to="/links"
            className={`hidden h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors sm:inline-flex ${
              isSolid
                ? "text-ink-2 hover:bg-surface-2 hover:text-ink"
                : "bg-white/10 text-white ring-1 ring-white/15 backdrop-blur-sm hover:bg-white/20"
            }`}
          >
            <LinkIcon className="h-4 w-4" />
            <span>{t("myLinks")}</span>
          </Link>
        )}
        <Preferences onDark={!isSolid} />
        {isLogined ? (
          <AvatarMenu />
        ) : (
          <Link
            to="/auth?mode=signin"
            className={`rounded-full px-5 py-2.5 text-sm font-medium transition-all active:scale-[0.98] ${
              isSolid
                ? "bg-brand text-white shadow-sm shadow-brand/25 hover:bg-brand-hover"
                : "bg-surface text-ink shadow-sm ring-1 ring-black/5 hover:bg-surface-2"
            }`}
          >
            {t("signIn")}
          </Link>
        )}
      </div>
    </nav>
  );
}
