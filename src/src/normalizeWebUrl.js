export function normalizeWebUrl(value) {
  if (typeof value !== "string") return null;

  const input = value.trim();
  if (!input || input.startsWith("/") || /[\s\\]/.test(input)) return null;

  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(input);
  const hasPort = /^(?:localhost|[a-z\d-]+(?:\.[a-z\d-]+)+):\d+(?:[/?#]|$)/i.test(input);
  if (hasScheme && !hasPort && !/^https?:\/\/[^/]/i.test(input)) return null;

  try {
    const parsed = new URL(hasScheme && !hasPort ? input : `https://${input}`);
    return parsed.username || parsed.password ? null : parsed.href;
  } catch {
    return null;
  }
}
