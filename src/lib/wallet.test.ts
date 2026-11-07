import { describe, expect, it } from "vitest";
import { chargeFares, topUpWallet } from "./wallet";

describe("cobro a bordo", () => {
  it("cobra varios pasajes en una transacción", () => {
    expect(chargeFares({ balance: 150, emergencyUsed: 0 }, 40, 3)).toEqual({ balance: 30, emergencyUsed: 0 });
  });
  it("permite dos pasajes en negativo y rechaza el tercero", () => {
    const charged = chargeFares({ balance: 0, emergencyUsed: 0 }, 40, 2);
    expect(charged).toEqual({ balance: -80, emergencyUsed: 2 });
    if (!charged) throw new Error("Crédito no aprobado");
    expect(chargeFares(charged, 35, 1)).toBeNull();
  });
  it("cuenta solo la parte del pasaje sin saldo", () => {
    expect(chargeFares({ balance: 20, emergencyUsed: 0 }, 40, 2)).toEqual({ balance: -60, emergencyUsed: 1.5 });
  });
  it("una recarga cancela primero la deuda", () => {
    expect(topUpWallet({ balance: -80, emergencyUsed: 2 }, 100)).toEqual({ balance: 20, emergencyUsed: 0 });
    expect(topUpWallet({ balance: -80, emergencyUsed: 2 }, 40)).toEqual({ balance: -40, emergencyUsed: 1 });
  });
  it("rechaza cantidades inválidas", () => {
    expect(chargeFares({ balance: 150, emergencyUsed: 0 }, 40, 0)).toBeNull();
    expect(chargeFares({ balance: 150, emergencyUsed: 0 }, 40, 1.5)).toBeNull();
  });
  it("sin crédito de emergencia rechaza pasajes sin saldo", () => {
    expect(chargeFares({ balance: 20, emergencyUsed: 0, emergencyEnabled: false }, 40, 1)).toBeNull();
    expect(chargeFares({ balance: 40, emergencyUsed: 0, emergencyEnabled: false }, 40, 1)).toEqual({ balance: 0, emergencyUsed: 0, emergencyEnabled: false });
  });
});
