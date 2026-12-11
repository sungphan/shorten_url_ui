export function withAuthLock(action) {
  if (!navigator.locks) throw new Error("This browser cannot safely synchronize sign-in across tabs");
  return navigator.locks.request("tinyr-auth", action);
}
