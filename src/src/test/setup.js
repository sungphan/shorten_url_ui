import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

Object.defineProperty(navigator, "locks", { configurable: true, value: { request: (_name, action) => Promise.resolve().then(action) } });

afterEach(() => {
  cleanup();
  localStorage.clear();
});
