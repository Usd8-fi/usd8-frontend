import { cachedData } from './dataCache.js';
import { fetchJson } from './requestUtils.js';
import { scoreApiBaseUrl } from './scoreApiUrl.js';

/// Response shape version the site understands (score server `POOL_HISTORY_VERSION`).
export const POOL_HISTORY_VERSION = 1;
const EVENT_TYPES = new Set(['deposit', 'escrow', 'exit', 'claim', 'reward']);
// The server computes on the first request of a UTC day within a 25 s deadline.
const POOL_HISTORY_TIMEOUT_MS = 30_000;

function uint(value, field) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new Error(`Pool history API: invalid ${field}.`);
  return BigInt(value);
}

function seconds(value, field) {
  const number = Number(uint(value, field));
  if (!Number.isSafeInteger(number)) throw new Error(`Pool history API: invalid ${field}.`);
  return number;
}

function replayEvent(raw) {
  if (!EVENT_TYPES.has(raw?.type)) throw new Error('Pool history API: unknown event type.');
  if (!Number.isSafeInteger(raw.logIndex) || raw.logIndex < 0) throw new Error('Pool history API: invalid logIndex.');
  const event = { timestamp: seconds(raw.timestamp, 'timestamp'), logIndex: raw.logIndex, type: raw.type };
  if (raw.type === 'deposit' || raw.type === 'exit') {
    event.assets = uint(raw.assets, 'assets');
    event.shares = uint(raw.shares, 'shares');
  }
  if (raw.type === 'escrow') event.shares = uint(raw.shares, 'shares');
  if (raw.type === 'claim') event.assets = uint(raw.assets, 'assets');
  if (raw.type === 'reward') {
    event.rate = uint(raw.rate, 'rate');
    event.periodFinish = seconds(raw.periodFinish, 'periodFinish');
  }
  return event;
}

/// Validates the server snapshot into the same window shape the chain readers
/// return: { startSeconds, nowSeconds, state, logEvents } per pool address.
export function parsePoolHistorySnapshot(payload, chainId) {
  if (payload?.version !== POOL_HISTORY_VERSION) throw new Error('Pool history API: unsupported version.');
  if (payload.chainId !== String(chainId)) throw new Error('Pool history API: wrong chain.');
  if (!Array.isArray(payload.pools)) throw new Error('Pool history API: missing pools.');
  const nowSeconds = seconds(payload.referenceTimestamp, 'referenceTimestamp');
  return new Map(payload.pools.map((pool) => {
    if (typeof pool?.address !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(pool.address)) {
      throw new Error('Pool history API: invalid pool address.');
    }
    if (!Array.isArray(pool.events)) throw new Error('Pool history API: missing events.');
    const startSeconds = seconds(pool.startTimestamp, 'startTimestamp');
    const logEvents = pool.events.map(replayEvent)
      .sort((a, b) => a.timestamp - b.timestamp || a.logIndex - b.logIndex);
    if (logEvents.some((event) => event.timestamp < startSeconds || event.timestamp > nowSeconds)) {
      throw new Error('Pool history API: event outside the window.');
    }
    return [pool.address.toLowerCase(), {
      startSeconds,
      nowSeconds,
      state: {
        assets: uint(pool.totalAssets, 'totalAssets'),
        rate: uint(pool.rewardRate, 'rewardRate'),
        finish: uint(pool.periodFinish, 'periodFinish'),
        supplyAtStart: uint(pool.totalSupply, 'totalSupply'),
        escrowAtStart: uint(pool.escrowShares, 'escrowShares'),
      },
      logEvents,
    }];
  }));
}

/// Every cover pool's reward history for the 30 days up to the last UTC
/// midnight, computed once per day by the score server (free RPC first, our
/// paid dRPC as fallback). One request replaces the browser's history reads.
export function fetchPoolHistorySnapshot(chainId, { signal } = {}) {
  return cachedData(['pool-history-api', chainId], async ({ signal: querySignal }) => {
    const payload = await fetchJson(`${scoreApiBaseUrl()}/pools/${chainId}`, { signal: querySignal, timeout: POOL_HISTORY_TIMEOUT_MS });
    return parsePoolHistorySnapshot(payload, chainId);
  }, { signal, staleTime: 10 * 60_000 });
}
