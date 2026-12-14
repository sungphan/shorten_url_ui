import { useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Toast } from "@base-ui/react/toast";
import { Menu } from "@base-ui/react/menu";
import { AuthContext } from "../../context/AuthContext.js";
import { assets } from "../assets/assets.js";
import { useI18n } from "../i18n/context.js";
import { LinkIcon, LogOutIcon } from "./icons.jsx";

function initials(user) {
  const source = (user?.name || user?.email || "").trim();
  if (!source) return "";
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

const itemClass =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-ink outline-none select-none transition-colors data-highlighted:bg-surface-2";

export default function AvatarMenu() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const toast = Toast.useToastManager();
  const { home, t } = useI18n();

  async function handleSignOut() {
    try {
      await logout();
      navigate(home, { replace: true });
    } catch {
      toast.add({ title: t("signOutFailed"), type: "error" });
    }
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={user?.name ? t("accountMenuFor", { name: user.name }) : t("accountMenu")}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white shadow-sm ring-2 ring-white/90 transition-all hover:bg-brand-hover active:scale-95 data-popup-open:bg-brand-hover dark:ring-surface"
      >
        {initials(user) || <img src={assets.userIcon} alt="" className="h-5 w-5 invert" />}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50 outline-none">
          <Menu.Popup className="w-64 origin-(--transform-origin) rounded-2xl border border-line bg-surface p-2 shadow-xl outline-none transition-[opacity,scale] duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
            {(user?.name || user?.email) && (
              <div className="mb-1.5 border-b border-line px-3 pt-1.5 pb-3">
                {user?.name && <p className="truncate font-semibold text-ink">{user.name}</p>}
                {user?.email && <p className="mt-0.5 truncate text-xs text-ink-3">{user.email}</p>}
              </div>
            )}
            <Menu.LinkItem closeOnClick render={<Link to="/links" />} className={itemClass}>
              <LinkIcon className="h-4 w-4 text-ink-3" />
              <span>{t("myLinks")}</span>
            </Menu.LinkItem>
            <Menu.Item onClick={handleSignOut} className={`${itemClass} text-danger data-highlighted:bg-danger-soft`}>
              <LogOutIcon className="h-4 w-4" />
              <span>{t("signOut")}</span>
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
