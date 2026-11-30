import { beforeEach, describe, expect, it, vi } from 'vitest';

const reads = vi.hoisted(() => ({ readContract: vi.fn(), call: vi.fn() }));
vi.mock('./chainData.js', () => ({ readClientFor: () => ({ readContract: reads.readContract, call: reads.call }) }));
vi.mock('./networkConfig.js', () => ({
  getProtocolNetwork: () => ({ id: 1, contracts: { registry: '0xregistry', defiInsurance: '0xinsurance' } }),
}));

const { fetchClaimEstimateInputs } = await import('./claimEstimate.js');

describe('fetchClaimEstimateInputs', () => {
  beforeEach(() => {
    reads.readContract.mockReset();
    reads.call.mockReset();
    reads.readContract.mockImplementation(({ functionName }) => Promise.resolve({
      getInsuredToken: {
        maxCoverageBps: 8000,
        underlyingPriceOracle: '0xoracle',
        underlyingConversionAddress: '0xvault',
        underlyingConversionCallData: '0x07a2d13a',
      },
      decimals: functionName === 'decimals' ? 18 : 0,
      maxCoverPoolPayoutBps: 5000n,
      protocolFeeConfig: { receiver: '0x0', claimProtocolFeeShareBps: 2000, reserveYieldFeeBps: 0 },
      latestRoundData: [1n, 99_985_743n, 0n, 0n, 1n],
    }[functionName] ?? 8));
  });

  it('values one token as conversion ratio at the reference block x oracle price', async () => {
    reads.readContract.mockImplementation((args) => {
      if (args.functionName === 'decimals') return Promise.resolve(args.address === '0xoracle' ? 8 : 18);
      return {
        getInsuredToken: Promise.resolve({ underlyingPriceOracle: '0xoracle', underlyingConversionAddress: '0xvault', underlyingConversionCallData: '0x07a2d13a' }),
        maxCoverPoolPayoutBps: Promise.resolve(5000n),
        protocolFeeConfig: Promise.resolve({ claimProtocolFeeShareBps: 2000 }),
        latestRoundData: Promise.resolve([1n, 99_985_743n, 0n, 0n, 1n]),
      }[args.functionName];
    });
    reads.call.mockResolvedValue({ data: `0x${(1_000_520_000_000_000_000n).toString(16).padStart(64, '0')}` });
    const inputs = await fetchClaimEstimateInputs({ chainId: 1, insuredToken: '0xtoken', referenceBlock: '26563661' });
    expect(reads.call).toHaveBeenCalledWith({ to: '0xvault', data: '0x07a2d13a', blockNumber: 26563661n });
    // 1.00052 USD8 x $0.99985743 = $1.000377...
    expect(inputs).toEqual({
      tokenUsdWad: (1_000_520_000_000_000_000n * 999_857_430_000_000_000n) / 10n ** 18n,
      insuredDecimals: 18,
      payoutBps: 5000,
      feeShareBps: 2000,
    });
  });

  it('fails instead of guessing when the conversion returns nothing', async () => {
    reads.readContract.mockImplementation((args) => {
      if (args.functionName === 'decimals') return Promise.resolve(18);
      return {
        getInsuredToken: Promise.resolve({ underlyingPriceOracle: '0xoracle', underlyingConversionAddress: '0xvault', underlyingConversionCallData: '0x07a2d13a' }),
        maxCoverPoolPayoutBps: Promise.resolve(5000n),
        protocolFeeConfig: Promise.resolve({ claimProtocolFeeShareBps: 2000 }),
        latestRoundData: Promise.resolve([1n, 100_000_000n, 0n, 0n, 1n]),
      }[args.functionName];
    });
    reads.call.mockResolvedValue({ data: '0x' });
    await expect(fetchClaimEstimateInputs({ chainId: 1, insuredToken: '0xtoken' })).rejects.toThrow('no data');
  });
});
