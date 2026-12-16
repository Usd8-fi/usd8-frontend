import { mainnet, sepolia } from './viemLite.js';

// Step-01 CREATE3 deployment (deployments/sepolia/01-system-create3-plan.json).
// Launch scope: one wstETH cover pool, USD8 as the only insured token, no sUSD8 yet.
// Entries set to null are not deployed; chainData skips their reads.
const SEPOLIA_CONTRACTS = Object.freeze({
  registry: '0x9bff24a44bb20f8d1f1de86eca56295c5bb46430',
  usdc: '0x1c7d4b196cb0c7b01d743fbc6116a902379c7238',
  usd8: '0x2fe01f5e235eeab9045066f873f531de20f31947',
  treasury: '0x0eae2d44dfeb2154f60cd702dc2c9c5abb090f05',
  // First Treasury block; bounds the reserve-history log scan.
  treasuryDeployBlock: 11915255,
  savingsVault: null,
  // Registry order. Each entry is rendered as its own cover-pool card.
  coverPools: Object.freeze([
    Object.freeze({
      id: 'wsteth',
      name: 'wstETH Cover Pool',
      address: '0x4bf47e25e8b42579c5cbaf84edaefb1a0f30c1b8',
      asset: '0x0539fcd774c5351da3c1d8efd64d4511f46662df',
      assetSymbol: 'wstETH',
      shareSymbol: 'USD8-cp-wstETH',
      usdOracle: '0x6ae3bb0897f0b15e175ba96ba0aaa55ccb719a05',
      // First block of the pool's history; bounds the APY log scan.
      deployBlock: 11915276,
    }),
    // Sepolia-only circular-cover fixture: pool asset == insured msLOSS, so an
    // msLOSS incident must exclude this pool from its budget.
    Object.freeze({
      id: 'msloss',
      name: 'msLOSS Cover Pool',
      address: '0x7a526c94b0f73987a1892a3658ba8fc20e27713b',
      asset: '0xd5b2a08f474f77ef29211ccc59cd65e5fa6734dc',
      assetSymbol: 'msLOSS',
      shareSymbol: 'USD8-cp-msLOSS',
      usdOracle: '0xf69381ce13c37e7c3d9ec956a0e29fb313a3a316',
      deployBlock: 11970544,
      // Stands in for the planned mainnet USD8 cover pool: USD8 logo and yellow card.
      tint: 'usd8',
    }),
  ]),
  defiInsurance: '0xac1a522d0fdc1c39d455d1688ad54615de5b48b9',
  insuredTokens: Object.freeze({
    usd8: '0x2fe01f5e235eeab9045066f873f531de20f31947',
    // Sepolia loss-test token (slashable ERC-4626), listed for claim E2E.
    'test-msloss': '0xd5b2a08f474f77ef29211ccc59cd65e5fa6734dc',
    // Second Sepolia loss vault; not a cover-pool asset, so every pool funds its incident.
    'test-msloss2': '0x18664d1a4e2dcc2f760ec648719c1b709d107d1c',
  }),
});

/// Mainnet E2E "Test Token" (TEST, usd8-core script/e2e). Shown ONLY by the
/// local dev server with VITE_LOCAL_E2E_TEST_TOKEN=1 (gitignored
/// .env.development.local). `import.meta.env.DEV` is statically false in
/// production builds, so the address never reaches the usd8.fi bundle.
export const LOCAL_E2E_TEST_TOKEN = import.meta.env.DEV === true
  && import.meta.env.VITE_LOCAL_E2E_TEST_TOKEN === '1';

// Mainnet step-01 CREATE3 deployment (usd8-core tag v1,
// deployments/mainnet/01-system-create3-plan.json, blocks 26211008-26211082).
// CREATE3 gives the protocol contracts the same addresses as on Sepolia; the
// external dependencies (USDC, wstETH, feeds) are the canonical mainnet ones.
const MAINNET_CONTRACTS = Object.freeze({
  registry: '0x9bff24a44bb20f8d1f1de86eca56295c5bb46430',
  usdc: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
  usd8: '0x2fe01f5e235eeab9045066f873f531de20f31947',
  treasury: '0x0eae2d44dfeb2154f60cd702dc2c9c5abb090f05',
  // First Treasury block; bounds the reserve-history log scan.
  treasuryDeployBlock: 26211029,
  // sUSD8: Morpho Vault V2 over USD8, created by USD8SavingsBootstrap (usd8-core
  // deployments/mainnet/52-deploy-susd8-plan.json, nonces 130-132) and registered by
  // plan 53 (Registry.setSavingsVault + setScoredToken at 0.1 score per sUSD8 per day).
  savingsVault: '0x79b1c5b1e024a4346d3c2f297e213118d26972f7',
  // Block of the bootstrap run(); lower bound of the share-price APY window.
  savingsVaultDeployBlock: 26513261,
  coverPools: Object.freeze([
    Object.freeze({
      id: 'wsteth',
      name: 'wstETH Cover Pool',
      address: '0x4bf47e25e8b42579c5cbaf84edaefb1a0f30c1b8',
      asset: '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0',
      assetSymbol: 'wstETH',
      shareSymbol: 'USD8-cp-wstETH',
      // Chainlink "wstETH / USD Calculated".
      usdOracle: '0x164b276057258d81941e97b0a900d4c7b358bce0',
      deployBlock: 26211040,
    }),
    // USD8 Cover Pool: plan 25 (usd8-core deployments/mainnet/25-usd8-cover-pool-plan.json,
    // nonces 64-70): seeded 1 USD8 to 0xdead, registered with the Registry's USD8
    // price oracle, deposit cap 10000 USD8. Pays out USD8; excluded from USD8 incidents.
    Object.freeze({
      id: 'usd8',
      name: 'USD8 Cover Pool',
      address: '0x38f52d6ca2410d2f6c64f6df4ea7221950b5e902',
      asset: '0x2fe01f5e235eeab9045066f873f531de20f31947',
      assetSymbol: 'USD8',
      shareSymbol: 'USD8-cp-USD8',
      usdOracle: '0xde84a1804e61f06a5bba3ac4fad9b66cc35e2b4a',
      deployBlock: 26276002,
      tint: 'usd8',
    }),
  ]),
  defiInsurance: '0xac1a522d0fdc1c39d455d1688ad54615de5b48b9',
  // Launch scope: USD8 is the only insured token.
  insuredTokens: Object.freeze({
    usd8: '0x2fe01f5e235eeab9045066f873f531de20f31947',
    // sUSD8 (the savings vault above), listed by plan 56 (usd8-core
    // deployments/mainnet/56-list-susd8-insured-plan.json, nonce 139): 80% coverage,
    // USD8PriceOracle 0xde84a1804e61f06a5bba3ac4fad9b66cc35e2b4a, conversion = convertToAssets(1e18).
    // Shown second, right after USD8 (equal coverage keeps this listing order).
    susd8: '0x79b1c5b1e024a4346d3c2f297e213118d26972f7',
    // Listed by plan 20 (usd8-core deployments/mainnet/20-list-sgho-susds-plan.json,
    // nonces 47-48): 80% coverage each, Chainlink underlying/USD oracle,
    // conversion = the token's own convertToAssets(1e18).
    // Aave Savings GHO (current sGHO; NOT the legacy stkGHO 0x1a88…).
    'aave-sgho': '0xe1753f2e00940cc31213dd92013cf019dfe4ca1d',
    // Sky Savings USDS.
    'sky-susds': '0xa3931d71877c0e7a3148cb7eb4463524fec27fbd',
    // Steakhouse USDC (0xbeef…64cb) was listed by plan 27 and delisted by plan 33
    // (usd8-core deployments/mainnet/33-delist-steakusdc-plan.json, nonce 95).
    // Flying Tulip Stable Staked ftUSD, listed by plan 30 (usd8-core
    // deployments/mainnet/30-list-ssftusd-plan.json, nonces 88-89): 80% coverage,
    // FtUSDPriceOracle 0x7b714d47248776244cf25c794985d0444bd7a3c6 (min of issuer feed, NAV,
    // Curve EMA; capped at $1), conversion = convertToAssets(1e30) (18-dec shares over 6-dec ftUSD).
    'flyingtulip-ssftusd': '0x232128844e5af56fd4b3f8bf97e08ab477282ab5',
    // Lido wstETH and Rocket Pool rETH, listed by plan 31 (usd8-core
    // deployments/mainnet/31-list-wsteth-reth-plan.json, nonces 90-91): 80% coverage each.
    // wstETH: Chainlink stETH/USD, conversion = getStETHByWstETH(1e18). The wstETH cover pool's
    // asset is this token, so that pool is excluded from wstETH incidents (circular).
    'lido-wsteth': '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0',
    // rETH: Chainlink ETH/USD, conversion = getEthValue(1e18). Covered by every pool.
    'rocketpool-reth': '0xae78736cd615f374d3085123a210448e74fc6393',
    // Frax Staked frxUSD, listed by plan 32 (usd8-core deployments/mainnet/32-list-sfrxusd-plan.json,
    // nonce 92): 80% coverage, Chainlink frxUSD/USD 0x9b4a96210bc8d9d55b1908b465d8b0de68b7ff83,
    // conversion = convertToAssets(1e18) (18-dec shares over 18-dec frxUSD).
    'frax-sfrxusd': '0xcf62f905562626cfcdd2261162a51fd02fc9c5b6',
    // Pendle Staked PENDLE, listed by plan 48 (usd8-core deployments/mainnet/48-list-spendle-plan.json,
    // nonce 116): 80% coverage. SPendleOracle 0xa9a6398d499d1cbef3b3bf37e66bf5b8db127a74 serves both the
    // PENDLE/USD price (Uniswap V3 TWAP x Chainlink ETH/USD) and the conversion rate() (PENDLE per sPENDLE, capped at 1).
    'pendle-spendle': '0x999999999991e178d52cd95afd4b00d066664144',
    // Mainnet E2E test token, local dev server only (see LOCAL_E2E_TEST_TOKEN).
    ...(import.meta.env.DEV && LOCAL_E2E_TEST_TOKEN ? { 'test-test': '0x116e4336047c97703f84619de03b6bf893667de1' } : {}),
  }),
});

const MAINNET_PAYOUT_ASSETS = Object.freeze({
  '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0': Object.freeze({ symbol: 'wstETH', decimals: 18 }),
  '0x2fe01f5e235eeab9045066f873f531de20f31947': Object.freeze({ symbol: 'USD8', decimals: 18 }),
});

// Keep metadata for retired payout assets so historical claims remain readable.
const SEPOLIA_PAYOUT_ASSETS = Object.freeze({
  '0x0539fcd774c5351da3c1d8efd64d4511f46662df': Object.freeze({ symbol: 'wstETH', decimals: 18 }),
  '0x2fe01f5e235eeab9045066f873f531de20f31947': Object.freeze({ symbol: 'USD8', decimals: 18 }),
  '0xdfaf9c1ce55f18ab7850edd84f2175ce734985fa': Object.freeze({ symbol: 'wstETH', decimals: 18 }),
  '0xbbd327336d5135e146312dd16f2491c1e6ce8822': Object.freeze({ symbol: 'mGHO-CP', decimals: 18 }),
  '0xa5b32853235619b5e9af364a40c0c6386dbd6055': Object.freeze({ symbol: 'USD8', decimals: 18 }),
  '0xd5b2a08f474f77ef29211ccc59cd65e5fa6734dc': Object.freeze({ symbol: 'msLOSS', decimals: 18 }),
});

const NETWORKS = Object.freeze({
  [sepolia.id]: Object.freeze({
    id: sepolia.id,
    name: 'Sepolia',
    chain: sepolia,
    scoreAvailable: true,
    protocolAvailable: true,
    blockTimeSeconds: 12,
    rpcUrl: import.meta.env.VITE_SEPOLIA_RPC_URL || 'https://rpc.sepolia.ethpandaops.io',
    // HTTP index for the activity ticker. Reads here cost no RPC calls.
    explorerApiUrl: 'https://eth-sepolia.blockscout.com/api/v2',
    contracts: SEPOLIA_CONTRACTS,
    payoutAssets: SEPOLIA_PAYOUT_ASSETS,
  }),
  [mainnet.id]: Object.freeze({
    id: mainnet.id,
    name: 'Ethereum',
    chain: mainnet,
    // Served by the same score API as Sepolia, via /score/1/{account}.
    scoreAvailable: true,
    protocolAvailable: true,
    blockTimeSeconds: 12,
    // PublicNode: keyless and CORS-open, and unlike the keyless dRPC endpoint it
    // serves eth_getLogs (10k-block chunks), which the reserve and TEE panels need.
    rpcUrl: import.meta.env.VITE_MAINNET_RPC_URL || 'https://ethereum-rpc.publicnode.com',
    // Used in order, only when the one before fails (403, 429, 5xx, timeout).
    // PublicNode refuses state older than a few minutes and logs older than
    // about a day, so every older read lands here. Since Dec 2026 the keyless
    // endpoints cap eth_getLogs (MEV Blocker 10,000 blocks and rate-limited,
    // Tenderly 1,500, dRPC 100) but still serve archive state.
    // All verified CORS-open for usd8.fi.
    rpcFallbackUrls: ['https://rpc.mevblocker.io', 'https://mainnet.gateway.tenderly.co', 'https://eth.drpc.org'],
    // History reads try one whole-range eth_getLogs before 10k-block chunks.
    wideLogQueries: true,
    // Cover pool APY history: the score server's daily snapshot first, then
    // Blockscout's log index, then RPC logs (see poolRewardWindow).
    poolHistoryApi: true,
    poolHistoryFromExplorer: true,
    explorerApiUrl: 'https://eth.blockscout.com/api/v2',
    contracts: MAINNET_CONTRACTS,
    payoutAssets: MAINNET_PAYOUT_ASSETS,
  }),
});

/// The chain the frontend serves; wallets are asked to switch here. Mainnet by
/// default; set VITE_PROTOCOL_CHAIN_ID=11155111 to run against Sepolia.
const requestedChainId = Number(import.meta.env.VITE_PROTOCOL_CHAIN_ID || mainnet.id);
export const PROTOCOL_CHAIN_ID = NETWORKS[requestedChainId]?.protocolAvailable ? requestedChainId : mainnet.id;

export function getNetwork(chainId) {
  return Number.isSafeInteger(chainId) ? NETWORKS[chainId] || null : null;
}

/// Only the served chain counts as a protocol network, so a wallet on the other
/// deployment is asked to switch instead of silently showing its data.
export function getProtocolNetwork(chainId) {
  const network = getNetwork(chainId);
  return network?.protocolAvailable && network.id === PROTOCOL_CHAIN_ID ? network : null;
}

export { MAINNET_CONTRACTS, NETWORKS, SEPOLIA_CONTRACTS };
