import { describe, expect, it } from "vitest";
import { isDemoCodeValid, isReturningPassenger } from "./passenger-demo";

describe("verificación de ejemplo", () => {
  it("muestra la bienvenida solo antes de completar la primera visita", () => {
    expect(isReturningPassenger(null)).toBe(false);
    expect(isReturningPassenger("yes")).toBe(true);
    expect(isReturningPassenger("no")).toBe(false);
  });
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