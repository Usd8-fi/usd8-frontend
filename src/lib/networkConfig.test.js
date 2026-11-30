import { describe, expect, it } from 'vitest';
import { getNetwork, getProtocolNetwork } from './networkConfig.js';

describe('network configuration', () => {
  it('maps the wallet chain ID to the Sepolia protocol deployment', () => {
    const network = getProtocolNetwork(11155111);

    expect(network).toMatchObject({ id: 11155111, name: 'Sepolia', protocolAvailable: true });
    expect(network.rpcUrl).toBe('https://rpc.sepolia.ethpandaops.io');
    expect(network.contracts.coverPools.map((pool) => pool.id)).toEqual(['wsteth', 'msloss']);
    expect(network.contracts.coverPools[0]).toEqual({
      id: 'wsteth',
      name: 'wstEth Cover Pool',
      address: '0x4bf47e25e8b42579c5cbaf84edaefb1a0f30c1b8',
      asset: '0x0539fcd774c5351da3c1d8efd64d4511f46662df',
      assetSymbol: 'wstETH',
      shareSymbol: 'USD8-cp-wstETH',
      usdOracle: '0x6ae3bb0897f0b15e175ba96ba0aaa55ccb719a05',
      deployBlock: 11915276,
    });
    expect(network.payoutAssets).toMatchObject({
      '0x0539fcd774c5351da3c1d8efd64d4511f46662df': { symbol: 'wstETH', decimals: 18 },
      '0x2fe01f5e235eeab9045066f873f531de20f31947': { symbol: 'USD8', decimals: 18 },
    });
    expect(network.contracts).toMatchObject({
      registry: '0x9bff24a44bb20f8d1f1de86eca56295c5bb46430',
      usdc: '0x1c7d4b196cb0c7b01d743fbc6116a902379c7238',
      usd8: '0x2fe01f5e235eeab9045066f873f531de20f31947',
      treasury: '0x0eae2d44dfeb2154f60cd702dc2c9c5abb090f05',
      savingsVault: null,
      defiInsurance: '0xac1a522d0fdc1c39d455d1688ad54615de5b48b9',
      insuredTokens: {
        usd8: '0x2fe01f5e235eeab9045066f873f531de20f31947',
        'test-msloss': '0xd5b2a08f474f77ef29211ccc59cd65e5fa6734dc',
      },
    });
  });

  it('carries the mainnet v1 deployment but serves only the configured chain', () => {
    expect(getNetwork(1)).toMatchObject({
      id: 1,
      name: 'Ethereum',
      protocolAvailable: true,
      scoreAvailable: true,
      rpcUrl: 'https://ethereum-rpc.publicnode.com',
      explorerApiUrl: 'https://eth.blockscout.com/api/v2',
    });
    const contracts = getNetwork(1).contracts;
    expect(contracts.registry).toBe('0x9bff24a44bb20f8d1f1de86eca56295c5bb46430');
    expect(contracts.usdc).toBe('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
    // sUSD8 (plan 52, Registry.savingsVault() since plan 53).
    expect(contracts.savingsVault).toBe('0x79b1c5b1e024a4346d3c2f297e213118d26972f7');
    expect(contracts.savingsVaultDeployBlock).toBe(26513261);
    expect(contracts.coverPools[0]).toMatchObject({
      asset: '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0',
      usdOracle: '0x164b276057258d81941e97b0a900d4c7b358bce0',
      deployBlock: 26211040,
    });
    // Plan 25 USD8 Cover Pool (verified on-chain: Registry.coverPool(USD8), cap 10000 USD8).
    expect(contracts.coverPools.map((pool) => pool.id)).toEqual(['wsteth', 'usd8']);
    expect(contracts.coverPools[1]).toMatchObject({
      address: '0x38f52d6ca2410d2f6c64f6df4ea7221950b5e902',
      asset: '0x2fe01f5e235eeab9045066f873f531de20f31947',
      usdOracle: '0xde84a1804e61f06a5bba3ac4fad9b66cc35e2b4a',
      deployBlock: 26276002,
    });
    expect(Object.keys(contracts.insuredTokens)).toEqual(['usd8', 'susd8', 'aave-sgho', 'sky-susds', 'flyingtulip-ssftusd', 'lido-wsteth', 'rocketpool-reth', 'frax-sfrxusd', 'pendle-spendle']);
    // sUSD8 is the savings vault itself (plan 56 listing).
    expect(contracts.insuredTokens.susd8).toBe(contracts.savingsVault);
    // The test environment serves Sepolia, so mainnet is not the protocol network here.
    expect(getProtocolNetwork(1)).toBeNull();
  });
});
