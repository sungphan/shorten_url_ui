export function readClaims(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

export function isVerifiedSession(token) {
  const claims = readClaims(token);
  return claims?.is_verified === true && claims.exp * 1000 > Date.now();
}

export function readSessionUser() {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    return user && typeof user === "object" ? user : null;
  } catch {
    return null;
  }
}

export function readSessionToken() {
  const token = localStorage.getItem("jwt_token");
  return isVerifiedSession(token) ? token : null;
}
