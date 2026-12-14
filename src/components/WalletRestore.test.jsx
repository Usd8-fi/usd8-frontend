import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ status: 'disconnected', connector: undefined, reconnect: vi.fn() }));
vi.mock('wagmi', () => ({
  useAccount: () => ({ status: mocks.status, connector: mocks.connector }),
  useReconnect: () => ({ reconnect: mocks.reconnect }),
}));
import WalletRestore, { ANNOUNCE_SETTLE_MS, RESTORE_RETRY_DELAYS_MS, RESTORE_WINDOW_MS, hasSavedSession } from './WalletRestore.jsx';
import { WALLET_SESSION_KEY } from '../lib/walletSession.js';

const SAVED = JSON.stringify({ state: { current: 'abc' } });
const CLEARED = JSON.stringify({ state: { current: null } });
const announce = () => window.dispatchEvent(new Event('eip6963:announceProvider'));
beforeEach(() => {
  vi.useFakeTimers();
  mocks.reconnect.mockClear();
  mocks.status = 'disconnected';
  mocks.connector = undefined;
  localStorage.clear();
});
afterEach(() => vi.useRealTimers());

describe('WalletRestore', () => {
  it('detects a saved session', () => {
    expect(hasSavedSession()).toBe(false);
    localStorage.setItem('wagmi.store', SAVED);
    expect(hasSavedSession()).toBe(true);
    localStorage.setItem('wagmi.store', '{bad');
    expect(hasSavedSession()).toBe(false);
  });

  it('keeps the session after wagmi clears its own copy on a failed restore', () => {
    localStorage.setItem('wagmi.store', CLEARED);
    expect(hasSavedSession()).toBe(false);
    localStorage.setItem(WALLET_SESSION_KEY, 'io.ambire');
    expect(hasSavedSession()).toBe(true);
    localStorage.setItem('wagmi.store', '{bad');
    expect(hasSavedSession()).toBe(true);
  });

  it('retries the restore while a saved session exists and nothing is connected', () => {
    localStorage.setItem('wagmi.store', SAVED);
    render(<WalletRestore />);
    vi.advanceTimersByTime(Math.max(...RESTORE_RETRY_DELAYS_MS) + 10);
    expect(mocks.reconnect).toHaveBeenCalledTimes(RESTORE_RETRY_DELAYS_MS.length);
  });

  it('retries when a wallet announces itself after the timed retries', () => {
    localStorage.setItem(WALLET_SESSION_KEY, 'io.ambire');
    render(<WalletRestore />);
    vi.advanceTimersByTime(8000);
    mocks.reconnect.mockClear();
    announce();
    vi.advanceTimersByTime(ANNOUNCE_SETTLE_MS + 10);
    expect(mocks.reconnect).toHaveBeenCalledTimes(1);
  });

  it('ignores wallet announcements after the restore window', () => {
    localStorage.setItem(WALLET_SESSION_KEY, 'io.ambire');
    render(<WalletRestore />);
    vi.advanceTimersByTime(RESTORE_WINDOW_MS + 1000);
    mocks.reconnect.mockClear();
    announce();
    vi.advanceTimersByTime(ANNOUNCE_SETTLE_MS + 10);
    expect(mocks.reconnect).not.toHaveBeenCalled();
  });

  it('does nothing without a saved session, when connected, or while reconnecting', () => {
    render(<WalletRestore />);
    vi.advanceTimersByTime(6000);
    announce();
    vi.advanceTimersByTime(ANNOUNCE_SETTLE_MS + 10);
    expect(mocks.reconnect).not.toHaveBeenCalled();
    localStorage.setItem('wagmi.store', SAVED);
    for (const status of ['connected', 'reconnecting']) {
      mocks.status = status;
      render(<WalletRestore />);
    }
    vi.advanceTimersByTime(6000);
    expect(mocks.reconnect).not.toHaveBeenCalled();
  });

  it('remembers a connection and forgets it only when a connected wallet disconnects', () => {
    const { rerender } = render(<WalletRestore />);
    mocks.status = 'reconnecting';
    rerender(<WalletRestore />);
    mocks.status = 'disconnected';
    rerender(<WalletRestore />);
    expect(localStorage.getItem(WALLET_SESSION_KEY)).toBe(null);

    mocks.status = 'connected';
    mocks.connector = { id: 'io.ambire' };
    rerender(<WalletRestore />);
    expect(localStorage.getItem(WALLET_SESSION_KEY)).toBe('io.ambire');

    // A failed restore (reconnecting -> disconnected) keeps it.
    mocks.status = 'reconnecting';
    rerender(<WalletRestore />);
    mocks.status = 'disconnected';
    mocks.connector = undefined;
    rerender(<WalletRestore />);
    expect(localStorage.getItem(WALLET_SESSION_KEY)).toBe('io.ambire');

    // Disconnecting a live connection forgets it.
    mocks.status = 'connected';
    mocks.connector = { id: 'io.ambire' };
    rerender(<WalletRestore />);
    mocks.status = 'disconnected';
    mocks.connector = undefined;
    rerender(<WalletRestore />);
    expect(localStorage.getItem(WALLET_SESSION_KEY)).toBe(null);
  });
});
