// Live inputs for the File Claim payout estimate. The settlement engine values a
// claim as amount × conversion ratio (pre-incident) × underlying USD price, so
// this reads the same three on-chain sources: the conversion at the incident's
// reference block (or the latest block outside an incident), the underlying
// oracle now, and the Registry's payout/fee shares.
import { erc20Abi } from './abis.js';
import { readClientFor } from './chainData.js';
import { getProtocolNetwork } from './networkConfig.js';
import { defiInsuranceAbi, priceOracleAbi } from './readAbis.js';
import { WAD } from './units.js';
import { zeroAddress } from './viemLite.js';

export const registryPayoutAbi = [
  { type: 'function', name: 'maxCoverPoolPayoutBps', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  {
    type: 'function',
    name: 'protocolFeeConfig',
    stateMutability: 'view',
    inputs: [],
    outputs: [{
      type: 'tuple',
      components: [
        { name: 'receiver', type: 'address' },
        { name: 'claimProtocolFeeShareBps', type: 'uint16' },
        { name: 'reserveYieldFeeBps', type: 'uint16' },
      ],
    }],
  },
];

export async function fetchPayoutParams(chainId) {
  const network = getProtocolNetwork(chainId);
  const client = readClientFor(network.id);
  const [payoutBps, feeConfig] = await Promise.all([
    client.readContract({ address: network.contracts.registry, abi: registryPayoutAbi, functionName: 'maxCoverPoolPayoutBps' }),
    client.readContract({ address: network.contracts.registry, abi: registryPayoutAbi, functionName: 'protocolFeeConfig' }),
  ]);
  return { payoutBps: Number(payoutBps), feeShareBps: Number(feeConfig.claimProtocolFeeShareBps) };
}

/// Returns the USD value of one whole insured token (WAD) plus its decimals and
/// the Registry payout parameters. Throws when any source is unavailable, so the
/// caller can show "unavailable" instead of a guess.
export async function fetchClaimEstimateInputs({ chainId, insuredToken, referenceBlock = null }) {
  const network = getProtocolNetwork(chainId);
  const client = readClientFor(network.id);
  const [config, decimals, params] = await Promise.all([
    client.readContract({ address: network.contracts.defiInsurance, abi: defiInsuranceAbi, functionName: 'getInsuredToken', args: [insuredToken] }),
    client.readContract({ address: insuredToken, abi: erc20Abi, functionName: 'decimals' }),
    fetchPayoutParams(chainId),
  ]);
  const conversionAddress = config.underlyingConversionAddress;
  const [ratio, [, answer], priceDecimals] = await Promise.all([
    !conversionAddress || conversionAddress === zeroAddress
      ? WAD
      : client.call({
        to: conversionAddress,
        data: config.underlyingConversionCallData,
        ...(referenceBlock ? { blockNumber: BigInt(referenceBlock) } : {}),
      }).then(({ data }) => {
        if (!data || data === '0x') throw new Error('Conversion returned no data.');
        return BigInt(data.slice(0, 66));
      }),
    client.readContract({ address: config.underlyingPriceOracle, abi: priceOracleAbi, functionName: 'latestRoundData' }),
    client.readContract({ address: config.underlyingPriceOracle, abi: priceOracleAbi, functionName: 'decimals' }),
  ]);
  if (answer <= 0n || ratio <= 0n) throw new Error('Invalid price.');
  const underlyingUsdWad = (answer * WAD) / 10n ** BigInt(priceDecimals);
  return {
    tokenUsdWad: (ratio * underlyingUsdWad) / WAD,
    insuredDecimals: Number(decimals),
    ...params,
  };
}
