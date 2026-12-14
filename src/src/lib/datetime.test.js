import { describe, expect, it } from "vitest";
import { fromLocalInput, toLocalInput } from "./datetime.js";

describe("datetime-local helpers", () => {
  it("round-trips a local time through ISO", () => {
    const local = "2026-12-24T18:30";
    expect(toLocalInput(fromLocalInput(local))).toBe(local);
  });

  it("returns empty values for bad input", () => {
    expect(fromLocalInput("")).toBeNull();
    expect(fromLocalInput("not a date")).toBeNull();
    expect(fromLocalInput("2027-02-29T10:00")).toBeNull();
    expect(toLocalInput("nope")).toBe("");
  });
});
