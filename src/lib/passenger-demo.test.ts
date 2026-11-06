import { describe, expect, it } from "vitest";
import { isDemoCodeValid } from "./passenger-demo";

describe("verificación de ejemplo", () => {
  it("acepta cualquier código de seis dígitos", () => {
    expect(isDemoCodeValid("000000")).toBe(true);
    expect(isDemoCodeValid("987654")).toBe(true);
  });
  it("rechaza códigos incompletos o no numéricos", () => {
    expect(isDemoCodeValid("12345")).toBe(false);
    expect(isDemoCodeValid("1234567")).toBe(false);
    expect(isDemoCodeValid("abcdef")).toBe(false);
  });
});