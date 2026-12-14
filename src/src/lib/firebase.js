import api from "../../api/axios";

let providersPromise;
let clientPromise;
let readyClient;
let signOutPromise;
let popupClient;

export function getGoogleConfig() {
  providersPromise ??= api.get("/auth/providers").then(({ data }) => data?.google ?? null).catch((err) => {
    providersPromise = undefined;
    throw err;
  });
  return providersPromise;
}

export async function prepareGoogleSignIn() {
  if (signOutPromise) await signOutPromise;
  clientPromise ??= Promise.all([getGoogleConfig(), import("firebase/app"), import("firebase/auth")]).then(async ([config, app, auth]) => {
    if (!config) throw new Error("Google sign-in is not enabled");
    const firebaseApp = app.getApps().find((item) => item.name === "tinyr") || app.initializeApp(config, "tinyr");
    const client = auth.getAuth(firebaseApp);
    await auth.setPersistence(client, auth.browserLocalPersistence);
    const popupApp = app.getApps().find((item) => item.name === "tinyr-popup") || app.initializeApp(config, "tinyr-popup");
    popupClient = auth.getAuth(popupApp);
    await auth.setPersistence(popupClient, auth.inMemoryPersistence);
    readyClient = { client, auth };
    return readyClient;
  }).catch((err) => {
    clientPromise = undefined;
    throw err;
  });
  return clientPromise;
}

export async function startGoogleSignIn() {
  if (!readyClient) throw new Error("Google sign-in is not ready");
  const { auth } = readyClient;
  const result = await auth.signInWithPopup(popupClient, new auth.GoogleAuthProvider());
  const credential = auth.GoogleAuthProvider.credentialFromResult(result);
  if (!credential) throw new Error("Missing Google credential");
  return { credential, token: await result.user.getIdToken() };
}

export async function finishGoogleSignIn(credential) {
  const { client, auth } = readyClient;
  await auth.signInWithCredential(client, credential);
}

export async function registerWithEmail(name, email, password, onSignedIn = () => {}) {
  const { client, auth } = await prepareGoogleSignIn();
  const { user } = await auth.createUserWithEmailAndPassword(client, email, password);
  let setupError;
  try {
    onSignedIn();
    await auth.updateProfile(user, { displayName: name });
    await auth.sendEmailVerification(user);
  } catch (cause) {
    setupError = Object.assign(new Error("Account created, verification not completed", { cause }), { code: "account-created-verification-failed" });
  }
  try {
    await auth.signOut(client);
  } catch (cause) {
    throw Object.assign(new Error("Account created, sign-out failed", { cause }), { code: "account-created-signout-failed", setupError });
  }
  if (setupError) throw setupError;
}

export async function signInWithEmail(email, password, onSignedIn = () => {}) {
  const { client, auth } = await prepareGoogleSignIn();
  const { user } = await auth.signInWithEmailAndPassword(client, email, password);
  onSignedIn();
  if (!user.emailVerified) {
    try { await auth.sendEmailVerification(user); }
    finally { await auth.signOut(client); }
    return null;
  }
  return user.getIdToken();
}

export async function refreshFirebaseToken(expectedUID) {
  const { client } = await prepareGoogleSignIn();
  await client.authStateReady();
  if (!client.currentUser || client.currentUser.uid !== expectedUID) return null;
  return client.currentUser.getIdToken(true);
}

export function signOutFirebase(isCurrent = () => true) {
  if (signOutPromise) return signOutPromise;
  signOutPromise = (async () => {
    if (readyClient) {
      await readyClient.client.authStateReady();
      if (!isCurrent()) return false;
      await readyClient.auth.signOut(readyClient.client);
      return true;
    }
    const [app, auth] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
    let firebaseApp = app.getApps().find((item) => item.name === "tinyr");
    let temporary = false;
    if (!firebaseApp) {
      // Firebase browserLocalPersistence keys identify sessions created before config caching.
      const keys = Object.keys(localStorage).filter((key) => key.startsWith("firebase:authUser:") && key.endsWith(":tinyr"));
      if (keys.length > 1) throw new Error("Multiple Firebase sessions found");
      if (!keys.length) return isCurrent();
      const apiKey = keys[0].slice("firebase:authUser:".length, -":tinyr".length);
      if (!apiKey || apiKey.includes(":")) throw new Error("Invalid Firebase session key");
      firebaseApp = app.initializeApp({ apiKey }, "tinyr");
      temporary = true;
    }
    try {
      const client = auth.getAuth(firebaseApp);
      await auth.setPersistence(client, auth.browserLocalPersistence);
      if (typeof client.authStateReady === "function") await client.authStateReady();
      if (!isCurrent()) return false;
      await auth.signOut(client);
      return true;
    } finally {
      if (temporary) await app.deleteApp(firebaseApp);
    }
  })().finally(() => { signOutPromise = undefined; });
  return signOutPromise;
}

export async function sendResetEmail(email) {
  const { client, auth } = await prepareGoogleSignIn();
  try {
    await auth.sendPasswordResetEmail(client, email);
  } catch (err) {
    if (err.code !== "auth/user-not-found") throw err;
  }
}
