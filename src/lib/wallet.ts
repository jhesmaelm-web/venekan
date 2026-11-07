export const EMERGENCY_FARES = 2;
export type WalletState = { balance: number; emergencyUsed: number; emergencyEnabled?: boolean };

export function chargeFares(wallet: WalletState, fare: number, count: number): WalletState | null {
  if (!Number.isFinite(fare) || fare <= 0 || !Number.isInteger(count) || count < 1) return null;
  const cost = fare * count;
  const unpaid = Math.max(0, cost - Math.max(0, wallet.balance));
  const emergencyUsed = wallet.emergencyUsed + unpaid / fare;
  const limit = wallet.emergencyEnabled === false ? 0 : EMERGENCY_FARES;
  if (emergencyUsed > limit + 1e-9) return null;
  return { ...wallet, balance: Math.round((wallet.balance - cost) * 100) / 100, emergencyUsed };
}

export function topUpWallet(wallet: WalletState, amount: number): WalletState {
  if (!Number.isFinite(amount) || amount <= 0) return wallet;
  const balance = Math.round((wallet.balance + amount) * 100) / 100;
  const emergencyUsed = wallet.balance < 0
    ? wallet.emergencyUsed * Math.max(0, -balance) / -wallet.balance
    : 0;
  return { ...wallet, balance, emergencyUsed };
}