import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ prepare: vi.fn() }));
vi.mock('./PublicApp.jsx', () => ({ default: ({ onConnect, connectError }) => <><button onClick={onConnect}>Connect</button><p>{connectError}</p></> }));
vi.mock('./WalletApp.jsx', () => ({ prepareWallet: mocks.prepare, default: () => <p>Wallet ready</p> }));
vi.mock('./components/ActivityTicker.jsx', () => ({ default: () => null }));
import Root from './Root.jsx';
import { PRIVATE_BETA_STORAGE_KEY } from './components/PrivateBetaGate.jsx';
// Test-only code and its sha256; the real one lives only in .env.local as a hash.
const TEST_CODE = '1357';
const TEST_CODE_SHA256 = 'f3e055913a0b1eb0f07317896f9a1bc466b9a50db85a7f882f3ffde9ffb23aca';
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(PRIVATE_BETA_STORAGE_KEY, 'granted');
  mocks.prepare.mockReset();
  vi.stubEnv('VITE_PRIVATE_BETA_CODE_SHA256', TEST_CODE_SHA256);
});
afterEach(() => vi.unstubAllEnvs());
describe('private beta', () => {
  it('shows the site without a code and asks for it only on connect', async () => {
    localStorage.clear();
    render(<Root />);
    expect(screen.queryByRole('textbox', { name: 'Private Beta Invitation Code' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(screen.getByRole('textbox', { name: 'Private Beta Invitation Code' })).toBeInTheDocument();
    expect(mocks.prepare).not.toHaveBeenCalled();
    // The site stays behind the popup, and × returns to it.
    expect(screen.getByRole('button', { name: 'Connect' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the site' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connect' })).toBeInTheDocument();
    expect(mocks.prepare).not.toHaveBeenCalled();
  });
  it('goes on to connect the wallet once the code is right', async () => {
    localStorage.clear();
    render(<Root />);
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Private Beta Invitation Code' }), { target: { value: TEST_CODE } });
    fireEvent.click(screen.getByRole('button', { name: 'Access Beta' }));
    expect(await screen.findByText('Wallet ready')).toBeInTheDocument();
    expect(mocks.prepare).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(PRIVATE_BETA_STORAGE_KEY)).toBe('granted');
  });
  it('does not restore a saved wallet session without access', async () => {
    localStorage.clear();
    localStorage.setItem('usd8.walletSession', 'io.ambire');
    render(<Root />);
    await new Promise(resolve => { setTimeout(resolve, 200); });
    expect(mocks.prepare).not.toHaveBeenCalled();
  });
});
describe('wallet startup', () => {
  it('shows the public app first and initializes the wallet only on connect', async () => {
    render(<Root />);
    expect(mocks.prepare).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(await screen.findByText('Wallet ready')).toBeInTheDocument();
    expect(mocks.prepare).toHaveBeenCalledTimes(1);
  });
  it('keeps the public app usable if the wallet configuration is missing', async () => {
    mocks.prepare.mockImplementation(() => { throw new Error('Wallet is not configured'); });
    render(<Root />);
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(await screen.findByText('Wallet is not configured')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connect' })).toBeInTheDocument();
  });
  it('restores an existing session after painting the public app', async () => {
    localStorage.setItem('wagmi.store', JSON.stringify({ state: { current: 'saved-connector' } }));
    render(<Root />);
    expect(mocks.prepare).not.toHaveBeenCalled();
    await waitFor(() => expect(mocks.prepare).toHaveBeenCalledTimes(1));
  });
  it('restores a session wagmi cleared after a late wallet missed the last restore', async () => {
    localStorage.setItem('wagmi.store', JSON.stringify({ state: { current: null } }));
    localStorage.setItem('usd8.walletSession', 'io.ambire');
    render(<Root />);
    await waitFor(() => expect(mocks.prepare).toHaveBeenCalledTimes(1));
  });
  it('does not serve the system dashboard on the public site (local-only now)', async () => {
    window.location.hash = '#system-dashboard';
    render(<Root />);
    expect(screen.getByRole('button', { name: 'Connect' })).toBeInTheDocument();
    expect(screen.queryByText('System dashboard')).toBeNull();
    window.location.hash = '';
  });
});
