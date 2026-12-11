import { expect, it, vi } from "vitest";
import { withAuthLock } from "./authLock.js";

it("keeps logout waiting until sign-in and the app token exchange finish", async () => {
 let tail = Promise.resolve();
 const request = vi.fn((_name, action) => {
   const next = tail.then(action);
   tail = next.catch(() => {});
   return next;
 });
 const original = navigator.locks;
 Object.defineProperty(navigator, "locks", { configurable: true, value: { request } });
 try {
   let finish;
   const steps = [];
   const login = withAuthLock(async () => { steps.push("firebase login"); await new Promise((resolve) => { finish = resolve; }); steps.push("app token"); });
   const logout = withAuthLock(() => { steps.push("logout"); });
   await Promise.resolve();
   expect(steps).toEqual(["firebase login"]);
   finish();
   await Promise.all([login, logout]);
   expect(steps).toEqual(["firebase login", "app token", "logout"]);
   expect(request).toHaveBeenCalledTimes(2);
 } finally { Object.defineProperty(navigator, "locks", { configurable: true, value: original }); }
});
