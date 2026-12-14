// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import config from "./vite.config.js";

afterEach(() => vi.unstubAllEnvs());

it.each([
  "", "/api/v1", "http://api.test/api/v1", "https://api.test/api/v2",
  "https://bad host/api/v1", "https://api.test:abc/api/v1", "https://api.test:65536/api/v1",
  "https://api.test?preview/api/v1", "https://api.test#x/api/v1", "https://user:pass@api.test/api/v1",
  "https://api.test/other/api/v1",
])("rejects invalid standalone API base %s", (value) => {
  vi.stubEnv("VITE_API_BASE_URL", value);
  expect(() => config({ mode: "standalone", command: "build" })).toThrow(/VITE_API_BASE_URL/);
});

it.each(["https://api.test/api/v1", "https://api.test:8443/api/v1/"])("accepts %s", (value) => {
  vi.stubEnv("VITE_API_BASE_URL", value);
  expect(() => config({ mode: "standalone", command: "build" })).not.toThrow();
});
