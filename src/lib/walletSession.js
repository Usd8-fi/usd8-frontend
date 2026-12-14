// A wallet session the page should restore on load. Kept free of wallet
// dependencies so the public entry can check it without loading wagmi.
//
// wagmi clears its own saved session (`wagmi.store` state.current) whenever a
// restore attempt finds no wallet, e.g. when an extension such as Ambire
// announces itself (EIP-6963) only after the attempt. Our own marker survives
// that, so the next attempt and the next page load still try. It is removed
// only when a connected wallet disconnects (the user's choice, or the wallet's).
export const WALLET_SESSION_KEY = 'usd8.walletSession';

export function hasSavedSession(storage = globalThis.localStorage) {
  try {
    if (storage.getItem(WALLET_SESSION_KEY)) return true;
    return Boolean(JSON.parse(storage.getItem('wagmi.store'))?.state?.current);
  } catch { return false; }
}

export function rememberSession(connectorId, storage = globalThis.localStorage) {
  try { storage.setItem(WALLET_SESSION_KEY, String(connectorId)); } catch { /* storage unavailable */ }
}

export function forgetSession(storage = globalThis.localStorage) {
  try { storage.removeItem(WALLET_SESSION_KEY); } catch { /* storage unavailable */ }
}
