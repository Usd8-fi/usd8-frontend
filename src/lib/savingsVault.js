// sUSD8 (Morpho Vault V2 over USD8) card data, read from chain. Morpho's API does
// not index this vault (its adapter registry is unset) and that API is being
// retired, so the APY comes from the vault's own share price.
import { readClientFor } from './chainData.js';
import { getProtocolNetwork, PROTOCOL_CHAIN_ID } from './networkConfig.js';
import { savingsWriteAbi } from './writeAbis.js';

const ONE_SHARE = 10n ** 18n;
const BLOCK_SECONDS = 12;
const WINDOW_BLOCKS = 30n * 7200n;
const YEAR_SECONDS = 365 * 24 * 60 * 60;
// Under a day of history, a non-zero change annualizes into noise: show a dash.
const MIN_WINDOW_SECONDS = 24 * 60 * 60;

export function formatSavingsApy(fraction) {
  const percent = fraction * 100;
  if (!Number.isFinite(percent)) return null;
  return `${percent.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false })}%`;
}

/// Trailing APY from two share prices (USD8 per sUSD8, 18 decimals) taken
/// `seconds` apart: '0.0%' when the price has not moved, null when the window is
/// too short to annualize a real change.
export function savingsApyFromSharePrices(startPrice, endPrice, seconds) {
  if (typeof startPrice !== 'bigint' || typeof endPrice !== 'bigint' || startPrice <= 0n) return null;
  if (endPrice === startPrice) return formatSavingsApy(0);
  if (!(seconds >= MIN_WINDOW_SECONDS)) return null;
  const growth = Number(endPrice * 1_000_000_000_000n / startPrice) / 1e12;
  return formatSavingsApy(growth ** (YEAR_SECONDS / seconds) - 1);
}

/// { address, apy }: apy is the share-price APY over the last 30 days (or since
/// the vault launched), or null when it cannot be measured. No vault configured
/// for the network returns { address: null, apy: null }.
export async function fetchSavingsVault({ chainId = PROTOCOL_CHAIN_ID, signal } = {}) {
  const network = getProtocolNetwork(chainId);
  const address = network?.contracts.savingsVault || null;
  if (!address) return { address: null, apy: null };
  const client = readClientFor(network.id);
  const head = await client.getBlockNumber({ cacheTime: 0 });
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const deployBlock = BigInt(network.contracts.savingsVaultDeployBlock || 0);
  const windowStart = head > WINDOW_BLOCKS ? head - WINDOW_BLOCKS : 0n;
  const startBlock = windowStart > deployBlock ? windowStart : deployBlock;
  const price = blockNumber => client.readContract({
    address, abi: savingsWriteAbi, functionName: 'convertToAssets', args: [ONE_SHARE], blockNumber,
  });
  const [startPrice, endPrice] = await Promise.all([price(startBlock), price(head)]);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const seconds = Number(head - startBlock) * BLOCK_SECONDS;
  return { address, apy: savingsApyFromSharePrices(startPrice, endPrice, seconds) };
}
