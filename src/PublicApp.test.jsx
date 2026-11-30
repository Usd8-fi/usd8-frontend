import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PublicApp from './PublicApp.jsx';
import { queryClient } from './lib/dataCache.js';
import { RPC_READ_ERROR } from './lib/readErrorMessage.js';
import { TimeoutError } from 'viem';

const mocks = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('./lib/chainData.js', () => ({
  fetchLandingChainData: mocks.read,
  fetchLandingAnalytics: vi.fn().mockResolvedValue({ pools: [] }),
}));
vi.mock('./lib/savingsVault.js', async (importOriginal) => ({ ...(await importOriginal()), fetchSavingsVault: vi.fn().mockResolvedValue({ address: null, apy: null }) }));
vi.mock('./lib/foregroundRefresh.js', () => ({ onForegroundRefresh: () => () => {} }));

beforeEach(() => { queryClient.clear(); mocks.read.mockReset(); });
afterEach(() => queryClient.clear());

const snapshot = errors => ({ updatedAt: Date.now(), pools: [], insurance: { tokens: {} }, resourceErrors: errors });

describe('public RPC failure notice', () => {
  it('shows the RPC warning again when a top-level request times out after Retry Data', async () => {
    mocks.read.mockRejectedValue(new TimeoutError({ url: 'https://rpc.example' }));
    render(<PublicApp />);
    expect(await screen.findByText(RPC_READ_ERROR)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry Data' }));
    await waitFor(() => expect(mocks.read).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(RPC_READ_ERROR)).toBeInTheDocument();
  });
  it('shows an explicit RPC warning for partial read failures and clears it after a successful Retry Data', async () => {
    mocks.read.mockResolvedValueOnce(snapshot({ 'pool:wsteth': RPC_READ_ERROR }))
      .mockResolvedValueOnce(snapshot({ 'pool:wsteth': RPC_READ_ERROR }))
      .mockResolvedValueOnce({ ...snapshot({}), insurance: { tokens: { usd8: { enabled: true, maxCoverageBps: '8000' } } } });
    render(<PublicApp />);
    expect(await screen.findByText(RPC_READ_ERROR)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry Data' }));
    await waitFor(() => expect(mocks.read).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(RPC_READ_ERROR)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry Data' }));
    expect(await screen.findByRole('button', { name: 'File claim for usd8' })).toBeInTheDocument();
    expect(screen.queryByText(RPC_READ_ERROR)).not.toBeInTheDocument();
    expect(mocks.read).toHaveBeenCalledTimes(3);
  });
});

describe('public score rates', () => {
  it('shows the on-chain score rate before a wallet connects instead of spinning forever', async () => {
    mocks.read.mockResolvedValue({ ...snapshot({}), scoreRatesPerTokenPerDay: { usd8: '3', savings: '0' } });
    render(<PublicApp />);
    expect(await screen.findByText((_, element) => element?.matches?.('.insurance-asset-rate-value strong')
      && element.textContent === '3 per USD8 per day')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Loading score rate' })).not.toBeInTheDocument();
  });

  it('stops the score-rate spinner when the read fails', async () => {
    mocks.read.mockRejectedValue(new TimeoutError({ url: 'https://rpc.example' }));
    render(<PublicApp />);
    expect(await screen.findByText(RPC_READ_ERROR)).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Loading score rate' })).not.toBeInTheDocument();
  });
});
