export const DEMO_WELCOME_KEY = "venekan-welcome-completed";
export function isReturningPassenger(marker: string | null) {
  return marker === "yes";
}
export function isDemoCodeValid(code: string) {
  return /^\d{6}$/.test(code);
}