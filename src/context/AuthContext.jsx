import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import api, { isSessionEndpoint } from "../api/axios";
import { AuthContext } from "./AuthContext.js";
import { refreshFirebaseToken, signOutFirebase } from "../src/lib/firebase.js";
import { isVerifiedSession, readClaims, readSessionToken, readSessionUser } from "./session.js";
import { withAuthLock } from "../src/lib/authLock.js";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const saved = localStorage.getItem("jwt_token");
    const claims = saved && readClaims(saved);
    return claims?.is_verified === true && Number.isFinite(claims.exp) ? saved : null;
  });
  const [user, setUser] = useState(readSessionUser);
  const [sessionExpired, setSessionExpired] = useState(false);

  const logout = useCallback(async (expectedToken = localStorage.getItem("jwt_token")) => {
    const isCurrent = () => localStorage.getItem("jwt_token") === expectedToken;
    return withAuthLock(async () => {
      if (!isCurrent() || !(await signOutFirebase(isCurrent)) || !isCurrent()) return false;
      localStorage.setItem("auth_generation", crypto.randomUUID());
      localStorage.removeItem("jwt_token");
      localStorage.removeItem("user");
      setToken(null);
      setUser(null);
      return true;
    });
  }, []);

  useEffect(() => {
    const syncSession = (event) => {
      if (event.key === "jwt_token" || event.key === null) {
        const next = readSessionToken();
        setToken(next);
        if (event.key === null || event.oldValue !== event.newValue) setSessionExpired(false);
        setUser(readSessionUser());
      } else if (event.key === "user") {
        setUser(readSessionUser());
      }
    };
    window.addEventListener("storage", syncSession);
    return () => window.removeEventListener("storage", syncSession);
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    let timer;
    let retryDelay = 30000;
    const refresh = async () => {
      if (!navigator.onLine) {
        window.addEventListener("online", refresh, { once: true });
        return;
      }
      const previous = localStorage.getItem("jwt_token");
      if (previous !== token) return;
      const firebaseToken = readClaims(token)?.firebase_token;
      const uid = typeof firebaseToken === "string" ? readClaims(firebaseToken)?.sub : null;
      if (!uid) { void logout(token).catch(() => {}); return; }
      try {
        await withAuthLock(async () => {
          if (cancelled || localStorage.getItem("jwt_token") !== token) return;
          const fresh = await refreshFirebaseToken(uid);
          if (!fresh) { if (!cancelled && localStorage.getItem("jwt_token") === token) void logout(token).catch(() => {}); return; }
          const { data } = await api.post("/auth/oauth", { access_token: fresh });
          if (!cancelled && localStorage.getItem("jwt_token") === token) authenticate(data.token, data.user);
        });
      } catch (err) {
        if (cancelled || localStorage.getItem("jwt_token") !== token) return;
        if (err.response?.status === 401 || err.code === "auth/user-disabled" || err.code === "auth/user-token-expired") { setSessionExpired(true); void logout(token).catch(() => {}); }
        else {
          timer = setTimeout(refresh, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 5 * 60 * 1000);
        }
      }
    };
    const expiresIn = readClaims(token).exp * 1000 - Date.now();
    const expiryTimer = setTimeout(() => setSessionExpired(true), Math.max(0, expiresIn));
    timer = setTimeout(refresh, Math.max(0, expiresIn - 5 * 60 * 1000));
    return () => { cancelled = true; window.removeEventListener("online", refresh); clearTimeout(timer); clearTimeout(expiryTimer); };
  }, [token, logout]);

  // Layout effect: it runs before the passive effects of child pages, so the
  // interceptor is in place for the requests they send on mount.
  useLayoutEffect(() => {
    const interceptor = api.interceptors.response.use(undefined, (error) => {
      const currentToken = localStorage.getItem("jwt_token");
      if (
        error.response?.status === 401 &&
        isSessionEndpoint(error.config?.url) &&
        currentToken &&
        error.config?.headers?.Authorization === `Bearer ${currentToken}`
      ) {
        setSessionExpired(true);
        void logout(currentToken).catch(() => {});
      }
      throw error;
    });
    return () => api.interceptors.response.eject(interceptor);
  }, [logout]);

  function authenticate(nextToken, nextUser) {
    if (!isVerifiedSession(nextToken)) {
      throw new Error("Missing verified session token");
    }
    // Only what the menu shows; never the whole server object.
    const profile = nextUser ? { name: nextUser.name || "", email: nextUser.email || "" } : null;
    localStorage.setItem("auth_generation", crypto.randomUUID());
    localStorage.setItem("jwt_token", nextToken);
    if (profile) localStorage.setItem("user", JSON.stringify(profile));
    else localStorage.removeItem("user");
    setToken(nextToken);
    setSessionExpired(false);
    setUser(profile);
  }

  function clearAppSession() {
    localStorage.setItem("auth_generation", crypto.randomUUID());
    localStorage.removeItem("jwt_token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
    setSessionExpired(false);
  }


  return (
    <AuthContext.Provider value={{ isLogined: !sessionExpired && isVerifiedSession(token), accountId: readClaims(token)?.user_id ?? null, user, logout, authenticate, clearAppSession }}>
      {children}
    </AuthContext.Provider>
  );
}
