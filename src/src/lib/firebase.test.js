import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ get: vi.fn(), initializeApp: vi.fn(), getApps: vi.fn(), deleteApp: vi.fn(), getAuth: vi.fn(), setPersistence: vi.fn(), signInWithPopup: vi.fn(), signInWithCredential: vi.fn(), signOut: vi.fn(), createUserWithEmailAndPassword: vi.fn(), updateProfile: vi.fn(), sendEmailVerification: vi.fn(), signInWithEmailAndPassword: vi.fn(), sendPasswordResetEmail: vi.fn() }));
vi.mock("../../api/axios", () => ({ default: { get: mocks.get } }));
vi.mock("firebase/app", () => ({ initializeApp: mocks.initializeApp, getApps: mocks.getApps, deleteApp: mocks.deleteApp }));
vi.mock("firebase/auth", () => ({ getAuth: mocks.getAuth, setPersistence: mocks.setPersistence, browserLocalPersistence: {}, inMemoryPersistence: {}, signInWithPopup: mocks.signInWithPopup, signInWithCredential: mocks.signInWithCredential, signOut: mocks.signOut, createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword, updateProfile: mocks.updateProfile, sendEmailVerification: mocks.sendEmailVerification, signInWithEmailAndPassword: mocks.signInWithEmailAndPassword, sendPasswordResetEmail: mocks.sendPasswordResetEmail, GoogleAuthProvider: class { static credentialFromResult() { return "credential"; } } }));
beforeEach(() => { vi.resetModules(); vi.resetAllMocks(); });
it("fetches provider settings again after a failed request", async () => {
 const { getGoogleConfig } = await import("./firebase.js");
 const google = { projectId: "test" };
 mocks.get.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ data: { google } });
 await expect(getGoogleConfig()).rejects.toThrow("offline");
 await expect(getGoogleConfig()).resolves.toEqual(google);
 expect(mocks.get).toHaveBeenCalledTimes(2);
});

it("returns the Firebase ID token and retains its session", async () => {
 mocks.get.mockResolvedValue({ data: { google: { apiKey:"public", authDomain:"example.firebaseapp.com", projectId:"example" } } });
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({}); mocks.getAuth.mockReturnValue({});
 mocks.setPersistence.mockResolvedValue(); mocks.signOut.mockResolvedValue();
 mocks.signInWithPopup.mockResolvedValue({ user: { getIdToken: vi.fn().mockResolvedValue("firebase-id-token") } });
 const { prepareGoogleSignIn, startGoogleSignIn } = await import("./firebase.js");
 await prepareGoogleSignIn();
 const result = startGoogleSignIn();
 expect(mocks.signInWithPopup).toHaveBeenCalledOnce();
 await expect(result).resolves.toEqual({ token: "firebase-id-token", credential: "credential" });
 expect(mocks.signOut).not.toHaveBeenCalled();
});

it("sends verification for a new account and signs out", async () => {
 mocks.get.mockResolvedValue({ data: { google: { projectId: "example" } } });
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({}); mocks.getAuth.mockReturnValue({});
 mocks.createUserWithEmailAndPassword.mockResolvedValue({ user: { email: "a@example.com" } });
 const { registerWithEmail } = await import("./firebase.js");
 await registerWithEmail("An", "a@example.com", "password123");
 expect(mocks.sendEmailVerification).toHaveBeenCalledOnce();
 expect(mocks.signOut).toHaveBeenCalledOnce();
});

it.each([
 ["sendEmailVerification", "account-created-verification-failed"],
 ["signOut", "account-created-signout-failed"],
 ["both", "account-created-signout-failed"],
])("reports the failed signup step: %s", async (step, code) => {
 mocks.get.mockResolvedValue({ data: { google: { projectId: "example" } } });
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({}); mocks.getAuth.mockReturnValue({});
 mocks.createUserWithEmailAndPassword.mockResolvedValue({ user: {} });
 if (step !== "signOut") mocks.sendEmailVerification.mockRejectedValue(new Error("network"));
 if (step !== "sendEmailVerification") mocks.signOut.mockRejectedValue(new Error("storage"));
 const { registerWithEmail } = await import("./firebase.js");
 await expect(registerWithEmail("An", "a@gmail.com", "password123")).rejects.toMatchObject(
   step === "both" ? { code, setupError: { code: "account-created-verification-failed" } } : { code }
 );
 expect(mocks.signOut).toHaveBeenCalledOnce();
});

it("never returns a token for an unverified email", async () => {
 mocks.get.mockResolvedValue({ data: { google: { projectId: "example" } } });
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({}); mocks.getAuth.mockReturnValue({});
 const getIdToken = vi.fn();
 mocks.signInWithEmailAndPassword.mockResolvedValue({ user: { emailVerified: false, getIdToken } });
 const { signInWithEmail } = await import("./firebase.js");
 await expect(signInWithEmail("a@example.com", "password123")).resolves.toBeNull();
 expect(getIdToken).not.toHaveBeenCalled();
 expect(mocks.sendEmailVerification).toHaveBeenCalledOnce();
});

it("returns a verified user's ID token", async () => {
 mocks.get.mockResolvedValue({ data: { google: { projectId: "example" } } });
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({}); mocks.getAuth.mockReturnValue({});
 mocks.signInWithEmailAndPassword.mockResolvedValue({ user: { emailVerified: true, getIdToken: vi.fn().mockResolvedValue("verified-token") } });
 const { signInWithEmail } = await import("./firebase.js");
 await expect(signInWithEmail("a@example.com", "password123")).resolves.toBe("verified-token");
 expect(mocks.signOut).not.toHaveBeenCalled();
});

it("clears the old app session only after Firebase changes the user", async () => {
 mocks.get.mockResolvedValue({ data: { google: { projectId: "example" } } });
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({}); mocks.getAuth.mockReturnValue({});
 const clear = vi.fn();
 mocks.signInWithEmailAndPassword.mockRejectedValueOnce(new Error("wrong password"));
 const { signInWithEmail } = await import("./firebase.js");
 await expect(signInWithEmail("a@example.com", "bad", clear)).rejects.toThrow("wrong password");
 expect(clear).not.toHaveBeenCalled();
 mocks.signInWithEmailAndPassword.mockResolvedValueOnce({ user: { emailVerified: true, getIdToken: vi.fn().mockResolvedValue("token") } });
 await signInWithEmail("a@example.com", "correct", clear);
 expect(clear).toHaveBeenCalledOnce();
});

it("requests a reset without revealing a missing account", async () => {
 mocks.get.mockResolvedValue({ data: { google: { projectId: "example" } } });
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({}); mocks.getAuth.mockReturnValue({});
 mocks.sendPasswordResetEmail.mockRejectedValue({ code: "auth/user-not-found" });
 const { sendResetEmail } = await import("./firebase.js");
 await expect(sendResetEmail("a@example.com")).resolves.toBeUndefined();
});


it("refreshes only the Firebase user bound to the app session", async () => {
 mocks.get.mockResolvedValue({ data: { google: { projectId: "example" } } });
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({});
 const getIdToken = vi.fn().mockResolvedValue("fresh-token");
 mocks.getAuth.mockReturnValue({ authStateReady: vi.fn().mockResolvedValue(), currentUser: { uid: "alice", getIdToken } });
 const { refreshFirebaseToken } = await import("./firebase.js");
 await expect(refreshFirebaseToken("bob")).resolves.toBeNull();
 expect(getIdToken).not.toHaveBeenCalled();
 await expect(refreshFirebaseToken("alice")).resolves.toBe("fresh-token");
 expect(getIdToken).toHaveBeenCalledWith(true);
});

it("signs out a persisted Firebase session when the backend no longer provides config", async () => {
 mocks.get.mockResolvedValue({ data: { google: null } });
 mocks.getApps.mockReturnValue([]);
 mocks.initializeApp.mockReturnValue({});
 mocks.getAuth.mockReturnValue({});
 mocks.signOut.mockResolvedValue();
 localStorage.setItem("firebase:authUser:legacy-api-key:tinyr", "{}");
 const { signOutFirebase } = await import("./firebase.js");
 await expect(signOutFirebase()).resolves.toBe(true);
 expect(mocks.initializeApp).toHaveBeenCalledWith({ apiKey: "legacy-api-key" }, "tinyr");
 expect(mocks.signOut).toHaveBeenCalledOnce();
});

it("does not sign out when the session changed during Firebase initialization", async () => {
 mocks.getApps.mockReturnValue([]); mocks.initializeApp.mockReturnValue({});
 mocks.getAuth.mockReturnValue({ authStateReady: vi.fn().mockResolvedValue() });
 localStorage.setItem("firebase:authUser:legacy-api-key:tinyr", "{}");
 const { signOutFirebase } = await import("./firebase.js");
 await expect(signOutFirebase(() => false)).resolves.toBe(false);
 expect(mocks.signOut).not.toHaveBeenCalled();
});
