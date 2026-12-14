import { useEffect, useRef } from 'react';
import { useAccount, useReconnect } from 'wagmi';
import { forgetSession, hasSavedSession, rememberSession } from '../lib/walletSession.js';

export { hasSavedSession };

// Browser wallets such as Ambire announce themselves (EIP-6963) a moment after
// page load, but wagmi's mount-time restore only tries the wallets it already
// knows. A saved session whose wallet announced late was skipped and the user
// ended up disconnected. Retry the restore a few times, and again whenever a
// wallet announces itself, while a saved session exists and nothing is
// connected. It never opens a connect popup.
export const RESTORE_RETRY_DELAYS_MS = [400, 1200, 2500, 4500];
export const RESTORE_WINDOW_MS = 30_000;
// Let wagmi register the announced wallet as a connector before retrying.
export const ANNOUNCE_SETTLE_MS = 100;

export default function WalletRestore() {
  const { status, connector } = useAccount();
  const { reconnect } = useReconnect();
  const statusRef = useRef(status);
  statusRef.current = status;
  const previousStatus = useRef(status);

  useEffect(() => {
    // Remember a live connection; forget it only when a connected wallet
    // disconnects, not when a restore attempt merely found no wallet yet.
    if (status === 'connected' && connector?.id) rememberSession(connector.id);
    else if (status === 'disconnected' && previousStatus.current === 'connected') forgetSession();
    previousStatus.current = status;
  }, [status, connector?.id]);

  useEffect(() => {
    if (!hasSavedSession()) return undefined;
    const startedAt = Date.now();
    const timers = new Set();
    const retry = (delay) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        // Skip while a restore is running, once connected, or after a disconnect.
        if (statusRef.current === 'disconnected' && hasSavedSession()) reconnect();
      }, delay);
      timers.add(timer);
    };
    RESTORE_RETRY_DELAYS_MS.forEach(retry);
    const onAnnounce = () => {
      if (Date.now() - startedAt <= RESTORE_WINDOW_MS) retry(ANNOUNCE_SETTLE_MS);
    };
    window.addEventListener('eip6963:announceProvider', onAnnounce);
    return () => {
      window.removeEventListener('eip6963:announceProvider', onAnnounce);
      timers.forEach(clearTimeout);
    };
  }, []);
  return null;
}
