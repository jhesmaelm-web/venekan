import { describe, it, expect } from "vitest";
import { planTrip } from "./transit";

describe("planTrip", () => {
  it("ruta directa sin transbordo en la misma línea", () => {
    const t = planTrip("petare", "chacaito")!;
    expect(t.transfers).toBe(0);
    expect(t.legs[0]!.line.code).toBe("101");
    expect(t.minutes).toBe(27);
  });

  it("Petare a El Silencio transborda en Chacaíto de la 101 a la 202", () => {
    const t = planTrip("petare", "silencio")!;
    expect(t.legs.map((l) => l.line.code)).toEqual(["101", "202"]);
    expect(t.legs[0]!.to).toBe("chacaito");
    expect(t.fare).toBe(75);
  });

  it("El Valle a Catia necesita dos transbordos", () => {
    const t = planTrip("elvalle", "catia")!;
    expect(t.transfers).toBe(2);
  });
});
