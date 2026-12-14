import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useContext } from "react";
import { AuthContext } from "./AuthContext.js";

const mocks = vi.hoisted(() => ({ post: vi.fn(), refreshFirebaseToken: vi.fn(), signOutFirebase: vi.fn(), use: vi.fn(), eject: vi.fn() }));
vi.mock("../api/axios", () => ({ default: { post: mocks.post, interceptors: { response: { use: mocks.use, eject: mocks.eject } } }, isSessionEndpoint: () => true }));
vi.mock("../src/lib/firebase.js", () => ({ refreshFirebaseToken: mocks.refreshFirebaseToken, signOutFirebase: mocks.signOutFirebase }));
import { AuthProvider } from "./AuthContext.jsx";

function jwt(claims) { return `x.${btoa(JSON.stringify(claims))}.x`; }
function Probe() { const { isLogined } = useContext(AuthContext); return <span>{isLogined ? "signed in" : "signed out"}</span>; }
beforeEach(() => { vi.useFakeTimers(); vi.resetAllMocks(); localStorage.clear(); mocks.signOutFirebase.mockResolvedValue(true); });
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

it("refreshes the app session with the same Firebase user", async () => {
 const now = Math.floor(Date.now() / 1000);
 const firebase = jwt({ sub: "user-1" });
 const previous = jwt({ firebase_token: firebase, exp: now + 301, is_verified: true });
 const next = jwt({ firebase_token: firebase, exp: now + 3600, is_verified: true });
 localStorage.setItem("jwt_token", previous);
 mocks.refreshFirebaseToken.mockResolvedValue("new-firebase-token");
 mocks.post.mockResolvedValue({ data: { token: next, user: { email: "a@example.com" } } });
 render(<AuthProvider><Probe /></AuthProvider>);
 await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
 expect(mocks.refreshFirebaseToken).toHaveBeenCalledWith("user-1");
 expect(mocks.post).toHaveBeenCalledWith("/auth/oauth", { access_token: "new-firebase-token" });
 expect(localStorage.getItem("jwt_token")).toBe(next);
 expect(screen.getByText("signed in")).toBeInTheDocument();
});

it("marks the session expired when refresh is unavailable", async () => {
 const now = Math.floor(Date.now() / 1000);
 localStorage.setItem("jwt_token", jwt({ firebase_token: jwt({ sub: "user-1" }), exp: now + 1, is_verified: true }));
 mocks.refreshFirebaseToken.mockRejectedValue(new Error("offline"));
 render(<AuthProvider><Probe /></AuthProvider>);
 await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
 expect(screen.getByText("signed out")).toBeInTheDocument();
});

it("keeps the app session if Firebase logout fails", async () => {
 const now = Math.floor(Date.now() / 1000);
 localStorage.setItem("jwt_token", jwt({ firebase_token: jwt({ sub: "user-1" }), exp: now + 3600, is_verified: true }));
 mocks.signOutFirebase.mockRejectedValue(new Error("offline"));
 function LogoutProbe() { const { logout } = useContext(AuthContext); return <button onClick={() => void logout().catch(() => {})}>logout</button>; }
 render(<AuthProvider><Probe /><LogoutProbe /></AuthProvider>);
 await act(async () => { screen.getByText("logout").click(); });
 expect(screen.getByText("signed in")).toBeInTheDocument();
 expect(localStorage.getItem("jwt_token")).toBeTruthy();
});

it("does not sign out a different session for an old guest action", async () => {
 const now = Math.floor(Date.now() / 1000);
 const current = jwt({ firebase_token: jwt({ sub: "new-user" }), exp: now + 3600, is_verified: true });
 localStorage.setItem("jwt_token", current);
 let result;
 function LogoutProbe() { const { logout } = useContext(AuthContext); return <button onClick={() => void logout("old-token").then((value) => { result = value; })}>guest</button>; }
 render(<AuthProvider><LogoutProbe /></AuthProvider>);
 await act(async () => { screen.getByText("guest").click(); });
 expect(result).toBe(false);
 expect(mocks.signOutFirebase).not.toHaveBeenCalled();
 expect(localStorage.getItem("jwt_token")).toBe(current);
});

it("does not clear a newer session if logout finishes late", async () => {
 const now = Math.floor(Date.now() / 1000);
 const old = jwt({ firebase_token: jwt({ sub: "old" }), exp: now + 3600, is_verified: true });
 const fresh = jwt({ firebase_token: jwt({ sub: "new" }), exp: now + 3600, is_verified: true });
 localStorage.setItem("jwt_token", old);
 let finish;
 mocks.signOutFirebase.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
 function LogoutProbe() { const { logout } = useContext(AuthContext); return <button onClick={() => void logout()}>logout</button>; }
 render(<AuthProvider><LogoutProbe /></AuthProvider>);
 await act(async () => { screen.getByText("logout").click(); });
 localStorage.setItem("jwt_token", fresh);
 await act(async () => { finish(true); });
 expect(localStorage.getItem("jwt_token")).toBe(fresh);
});

it("marks a rejected session expired even if Firebase logout fails", async () => {
 const now = Math.floor(Date.now() / 1000);
 const token = jwt({ firebase_token: jwt({ sub: "user-1" }), exp: now + 3600, is_verified: true });
 localStorage.setItem("jwt_token", token);
 mocks.signOutFirebase.mockRejectedValue(new Error("offline"));
 render(<AuthProvider><Probe /></AuthProvider>);
 const onError = mocks.use.mock.calls[0][1];
 await act(async () => {
   try { onError({ response: { status: 401 }, config: { url: "/shorten", headers: { Authorization: `Bearer ${token}` } } }); } catch { /* interceptor forwards the error */ }
 });
 expect(screen.getByText("signed out")).toBeInTheDocument();
 expect(localStorage.getItem("jwt_token")).toBe(token);
 await act(async () => { window.dispatchEvent(new StorageEvent("storage", { key: "user", oldValue: null, newValue: '{"name":"New"}' })); });
 expect(screen.getByText("signed out")).toBeInTheDocument();
});

it("waits for connectivity and backs off after failed refreshes", async () => {
 const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
 try {
  const exp = Math.floor(Date.now() / 1000) + 1;
  localStorage.setItem("jwt_token", jwt({ firebase_token: jwt({ sub: "user-1" }), exp, is_verified: true }));
  mocks.refreshFirebaseToken.mockRejectedValue(new Error("unavailable"));
  render(<AuthProvider><Probe /></AuthProvider>);
  await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
  expect(mocks.refreshFirebaseToken).not.toHaveBeenCalled();
  online.mockReturnValue(true);
  await act(async () => { window.dispatchEvent(new Event("online")); });
  await act(async () => { await vi.advanceTimersByTimeAsync(89999); });
  expect(mocks.refreshFirebaseToken).toHaveBeenCalledTimes(2);
  await act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(mocks.refreshFirebaseToken).toHaveBeenCalledTimes(3);
 } finally { online.mockRestore(); }
});
