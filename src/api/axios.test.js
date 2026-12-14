import { afterEach, expect, it, vi } from "vitest";
import api from "./axios.js";

afterEach(() => { localStorage.clear(); });

it("bounds API requests to one minute", () => {
  expect(api.defaults.timeout).toBe(60000);
});

it("does not send a guest request while a session is expired", async () => {
  const adapter = vi.fn();
  localStorage.setItem("jwt_token", "expired-token");
  await expect(api.post("/shorten", { url: "https://example.com" }, { adapter })).rejects.toMatchObject({ code: "ERR_SESSION_EXPIRED" });
  expect(adapter).not.toHaveBeenCalled();
});
