import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeAbiParameters, encodeEventTopics } from 'viem';

const mocks = vi.hoisted(() => ({
  readContract: vi.fn(),
  getLogs: vi.fn(),
  getBlock: vi.fn(),
  network: null,
}));

vi.mock('./readClient.js', () => ({
  createReadClient: vi.fn(() => ({ readContract: mocks.readContract, getLogs: mocks.getLogs, getBlock: mocks.getBlock })),
}));

vi.mock('./networkConfig.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, getProtocolNetwork: vi.fn(() => mocks.network) };
});

import { getNetwork } from './networkConfig.js';
import { fetchTrailingRewardApr } from './chainData.js';
import { parsePoolHistorySnapshot } from './poolHistoryApi.js';

const POOL = '0x00000000000000000000000000000000000000f1';
const CHAIN = 11155111;
const DAY = 86_400;
const HEAD = 3_000_000n;
const START = HEAD - 216_000n;
const time = (block) => Number(block) * 12;

// Window-start state, and the events that follow it (block, logIndex, event).
const STATE = { totalAssets: 1_000n * 10n ** 18n, totalSupply: 1_000n * 10n ** 18n, balanceOf: 0n, rewardRate: 0n, periodFinish: 0n };
const EVENTS = [
  { block: START + 100n, logIndex: 1, type: 'reward', rate: 10n ** 15n, periodFinish: time(START + 100n) + 7 * DAY },
  { block: START + 5_000n, logIndex: 0, type: 'deposit', assets: 500n * 10n ** 18n, shares: 500n * 10n ** 18n },
  { block: START + 9_000n, logIndex: 2, type: 'escrow', shares: 100n * 10n ** 18n },
  { block: START + 60_000n, logIndex: 0, type: 'exit', assets: 100n * 10n ** 18n, shares: 100n * 10n ** 18n },
  { block: START + 61_000n, logIndex: 3, type: 'reward', rate: 2n * 10n ** 15n, periodFinish: time(START + 61_000n) + 7 * DAY },
  { block: HEAD - 500n, logIndex: 0, type: 'claim', assets: 10n ** 18n },
];

const eventAbi = {
  deposit: { type: 'event', name: 'Deposit', inputs: [
    { name: 'sender', type: 'address', indexed: true }, { name: 'owner', type: 'address', indexed: true },
    { name: 'assets', type: 'uint256' }, { name: 'shares', type: 'uint256' }] },
  escrow: { type: 'event', name: 'RedeemRequested', inputs: [{ name: 'user', type: 'address', indexed: true }, { name: 'shares', type: 'uint256' }] },
  exit: { type: 'event', name: 'ExitEpochSettled', inputs: [
    { name: 'exitEpoch', type: 'uint64', indexed: true }, { name: 'shares', type: 'uint256' }, { name: 'assets', type: 'uint256' }] },
  claim: { type: 'event', name: 'ClaimPaid', inputs: [{ name: 'to', type: 'address', indexed: true }, { name: 'amount', type: 'uint256' }] },
  reward: { type: 'event', name: 'RewardNotified', inputs: [
    { name: 'amount', type: 'uint256' }, { name: 'newRate', type: 'uint128' }, { name: 'newPeriodFinish', type: 'uint64' }] },
};
const USER = '0x0000000000000000000000000000000000000007';

function decodedLog(event) {
  const args = {
    deposit: () => ({ sender: USER, owner: USER, assets: event.assets, shares: event.shares }),
    escrow: () => ({ user: USER, shares: event.shares }),
    exit: () => ({ exitEpoch: 1n, shares: event.shares, assets: event.assets }),
    claim: () => ({ to: USER, amount: event.assets }),
    reward: () => ({ amount: 1n, newRate: event.rate, newPeriodFinish: BigInt(event.periodFinish) }),
  }[event.type]();
  return { eventName: eventAbi[event.type].name, args, blockNumber: event.block, logIndex: event.logIndex };
}

function blockscoutItem(event) {
  const abi = eventAbi[event.type];
  const { args } = decodedLog(event);
  const topics = encodeEventTopics({ abi: [abi], eventName: abi.name, args });
  const data = encodeAbiParameters(abi.inputs.filter((input) => !input.indexed), abi.inputs.filter((input) => !input.indexed).map((input) => args[input.name]));
  return { block_number: Number(event.block), index: event.logIndex, block_timestamp: new Date(time(event.block) * 1000).toISOString(), topics: [...topics, null, null].slice(0, 4), data };
}

function apiSnapshot() {
  return {
    version: 1, chainId: String(CHAIN), registry: '0x0', epoch: '0', referenceBlock: String(HEAD), referenceTimestamp: String(time(HEAD)),
    windowSeconds: String(30 * DAY), logRequests: '1', cacheStatus: 'daily-hit',
    pools: [{
      address: POOL, startBlock: String(START), startTimestamp: String(time(START)),
      totalAssets: String(STATE.totalAssets), totalSupply: String(STATE.totalSupply), escrowShares: String(STATE.balanceOf),
      rewardRate: String(STATE.rewardRate), periodFinish: String(STATE.periodFinish),
      events: EVENTS.map((event) => ({
        blockNumber: String(event.block), timestamp: String(time(event.block)), logIndex: event.logIndex, type: event.type,
        ...(event.assets === undefined ? {} : { assets: String(event.assets) }),
        ...(event.shares === undefined ? {} : { shares: String(event.shares) }),
        ...(event.rate === undefined ? {} : { rate: String(event.rate), periodFinish: String(event.periodFinish) }),
      })),
    }],
  };
}

function stubFetch(routes) {
  const calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    calls.push(String(url));
    const route = routes.find(([match]) => String(url).includes(match));
    if (!route) return new Response('not found', { status: 404 });
    const body = route[1](String(url));
    return body instanceof Response ? body : new Response(JSON.stringify(body), { status: 200 });
  }));
  return calls;
}

beforeEach(() => {
  vi.unstubAllGlobals();
  mocks.network = { ...getNetwork(CHAIN), poolHistoryApi: true, poolHistoryFromExplorer: true, explorerApiUrl: 'https://explorer.test/api/v2' };
  mocks.getBlock.mockReset();
  mocks.getBlock.mockImplementation(async ({ blockTag, blockNumber }) => {
    const number = blockTag === 'latest' ? HEAD : blockNumber;
    return { number, timestamp: BigInt(time(number)), hash: `0x${number.toString(16).padStart(64, '0')}` };
  });
  mocks.readContract.mockReset();
  mocks.readContract.mockImplementation(async ({ functionName, blockNumber }) => {
    expect(blockNumber).toBe(START);
    return STATE[functionName];
  });
  mocks.getLogs.mockReset();
  mocks.getLogs.mockImplementation(async ({ fromBlock, toBlock }) => EVENTS
    .filter((event) => event.block >= fromBlock && event.block <= toBlock).map(decodedLog));
});

const price = 10n ** 8n;
const read = () => fetchTrailingRewardApr(POOL, price, 8, CHAIN, { retryDelayMs: 0 });

describe('cover pool APY history sources', () => {
  it('uses the daily server snapshot alone when it answers', async () => {
    const calls = stubFetch([['/pools/11155111', apiSnapshot]]);
    const result = await read();
    expect(result.apy).toMatch(/^\d+\.\d%$/);
    expect(calls).toEqual([expect.stringContaining('/pools/11155111')]);
    expect(mocks.getBlock).not.toHaveBeenCalled();
    expect(mocks.readContract).not.toHaveBeenCalled();
    expect(mocks.getLogs).not.toHaveBeenCalled();
  });

  it('gives the same APY from the server, Blockscout and RPC for the same history', async () => {
    stubFetch([['/pools/', apiSnapshot]]);
    const fromApi = await read();

    const { queryClient } = await import('./dataCache.js');
    queryClient.clear();
    const items = EVENTS.map(blockscoutItem).reverse();
    // Plus a share Transfer the replay ignores.
    items.unshift({ ...blockscoutItem(EVENTS[1]), topics: ['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef', null, null, null], data: '0x' });
    const calls = stubFetch([['/pools/', () => new Response('down', { status: 503 })], ['explorer.test', () => ({ items, next_page_params: null })]]);
    const fromExplorer = await read();
    expect(calls.some((url) => url.includes('explorer.test/api/v2/addresses/'))).toBe(true);
    // Only the tail the explorer may not have indexed yet goes to RPC logs.
    expect(mocks.getLogs).toHaveBeenCalledOnce();
    expect(mocks.getLogs.mock.calls[0][0].fromBlock).toBe(HEAD - 2_000n + 1n);

    queryClient.clear();
    mocks.getLogs.mockClear();
    stubFetch([]);
    const fromRpc = await read();
    expect(mocks.getLogs).toHaveBeenCalled();

    expect(fromApi.apy).toBe(fromRpc.apy);
    expect(fromExplorer.apy).toBe(fromRpc.apy);
    expect(fromApi.apy7d).toBe(fromRpc.apy7d);
    expect(fromExplorer.apy7d).toBe(fromRpc.apy7d);
    expect(fromApi.history.events).toEqual(fromRpc.history.events);
    expect(fromExplorer.history.events).toEqual(fromRpc.history.events);
  });

  it('skips both indexed sources where the network does not use them', async () => {
    mocks.network = { ...mocks.network, poolHistoryApi: false, poolHistoryFromExplorer: false };
    const calls = stubFetch([['/pools/', apiSnapshot]]);
    await read();
    expect(calls).toEqual([]);
    expect(mocks.getLogs).toHaveBeenCalled();
  });
});

describe('parsePoolHistorySnapshot', () => {
  it('rejects malformed or foreign snapshots', () => {
    expect(() => parsePoolHistorySnapshot({ ...apiSnapshot(), version: 2 }, CHAIN)).toThrow('version');
    expect(() => parsePoolHistorySnapshot(apiSnapshot(), 1)).toThrow('chain');
    const bad = apiSnapshot();
    bad.pools[0].events[0].type = 'transfer';
    expect(() => parsePoolHistorySnapshot(bad, CHAIN)).toThrow('event type');
    const negative = apiSnapshot();
    negative.pools[0].totalAssets = '-1';
    expect(() => parsePoolHistorySnapshot(negative, CHAIN)).toThrow('totalAssets');
    const outside = apiSnapshot();
    outside.pools[0].events[0].timestamp = '1';
    expect(() => parsePoolHistorySnapshot(outside, CHAIN)).toThrow('outside');
  });
});
