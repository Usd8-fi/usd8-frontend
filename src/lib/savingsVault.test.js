import { afterEach, describe, expect, it, vi } from 'vitest';

const client = { getBlockNumber: vi.fn(), readContract: vi.fn() };
vi.mock('./chainData.js', () => ({ readClientFor: () => client }));
// Tests pin the app to Sepolia; serve the mainnet entry by id so its sUSD8 config is exercised.
vi.mock('./networkConfig.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, getProtocolNetwork: (chainId) => actual.getNetwork(chainId) };
});

const { fetchSavingsVault, savingsApyFromSharePrices } = await import('./savingsVault.js');
const ONE = 10n ** 18n;
const DAY = 24 * 60 * 60;

afterEach(() => vi.clearAllMocks());

describe('savingsApyFromSharePrices', () => {
  it('reads 0.0% while the share price has not moved, even on a fresh vault', () => {
    expect(savingsApyFromSharePrices(ONE, ONE, 60)).toBe('0.0%');
  });

  it('shows no figure for a real change measured over less than a day', () => {
    expect(savingsApyFromSharePrices(ONE, ONE + 10n ** 15n, DAY - 1)).toBeNull();
  });

  it('annualizes share-price growth with compounding', () => {
    // 5% over half a year compounds to 10.25% a year.
    expect(savingsApyFromSharePrices(ONE, ONE * 105n / 100n, 365 * DAY / 2)).toBe('10.3%');
    expect(savingsApyFromSharePrices(ONE, ONE * 104n / 100n, 365 * DAY)).toBe('4.0%');
  });

  it('rejects missing prices', () => {
    expect(savingsApyFromSharePrices(null, ONE, DAY)).toBeNull();
    expect(savingsApyFromSharePrices(0n, ONE, DAY)).toBeNull();
  });
});

describe('fetchSavingsVault', () => {
  it('returns nothing to show on a network without an sUSD8 vault', async () => {
    await expect(fetchSavingsVault({ chainId: 11155111 })).resolves.toEqual({ address: null, apy: null, apy7d: null });
    expect(client.readContract).not.toHaveBeenCalled();
  });

  it('measures mainnet from the launch block while the vault is younger than 30 days', async () => {
    const launch = 26513261n;
    const head = launch + 7200n * 10n;
    const week = head - 7200n * 7n;
    client.getBlockNumber.mockResolvedValue(head);
    // 0.1% between launch and a week ago, then flat: the 7D figure is 0.
    client.readContract.mockImplementation(({ blockNumber }) => Promise.resolve(blockNumber === launch ? ONE : ONE + ONE / 1000n));
    const result = await fetchSavingsVault({ chainId: 1 });
    expect(result.address).toBe('0x79b1c5b1e024a4346d3c2f297e213118d26972f7');
    expect(client.readContract.mock.calls.map(([call]) => call.blockNumber)).toEqual([launch, head, week]);
    expect(client.readContract.mock.calls[0][0]).toMatchObject({ functionName: 'convertToAssets', args: [ONE] });
    // 0.1% over 10 days ≈ 3.7% a year.
    expect(result.apy).toBe('3.7%');
    expect(result.apy7d).toBe('0.0%');
  });

  it('measures the last 7 days separately', async () => {
    const head = 26513261n + 7200n * 100n;
    client.getBlockNumber.mockResolvedValue(head);
    // Flat until a week ago, then +0.2%: 7D annualizes the jump, 30D dilutes it.
    client.readContract.mockImplementation(({ blockNumber }) => Promise.resolve(blockNumber === head ? ONE + ONE / 500n : ONE));
    const result = await fetchSavingsVault({ chainId: 1 });
    expect(result.apy7d).toBe('11.0%');
    expect(result.apy).toBe('2.5%');
  });

  it('reuses the 30D figure when the vault is younger than a week', async () => {
    const launch = 26513261n;
    const head = launch + 7200n * 3n;
    client.getBlockNumber.mockResolvedValue(head);
    client.readContract.mockImplementation(({ blockNumber }) => Promise.resolve(blockNumber === launch ? ONE : ONE + ONE / 1000n));
    const result = await fetchSavingsVault({ chainId: 1 });
    expect(client.readContract).toHaveBeenCalledTimes(2);
    expect(result.apy7d).toBe(result.apy);
  });

  it('caps the window at 30 days once the vault is older', async () => {
    const head = 26513261n + 7200n * 100n;
    client.getBlockNumber.mockResolvedValue(head);
    client.readContract.mockResolvedValue(ONE);
    await fetchSavingsVault({ chainId: 1 });
    expect(client.readContract.mock.calls[0][0].blockNumber).toBe(head - 7200n * 30n);
  });
});
