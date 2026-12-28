import { UNKNOWN_VALUE } from '../lib/units.js';
// Token icons (not protocol logos), from each issuer's app or the Curve/CoinGecko token lists.
// Raster icons stay separate cached files; base64-inlining them would add
// incompressible data to the public page's first-load JS.
import sGhoIcon from '../assets/token-sgho.svg';
import scrvUsdIcon from '../assets/token-scrvusd.webp?no-inline';
import msLossLogo from '../assets/msloss-test.svg';
import sUsdsIcon from '../assets/token-susds.webp?no-inline';
import ssftUsdIcon from '../assets/token-ssftusd.svg';
import wstEthIcon from '../assets/token-wsteth.webp?no-inline';
import rEthIcon from '../assets/token-reth.webp?no-inline';
import sfrxUsdIcon from '../assets/token-sfrxusd.webp?no-inline';
import sPendleIcon from '../assets/token-spendle.webp?no-inline';
import sUsd8Logo from '../assets/sUSD8.svg';
import usd8Logo from '../assets/usd8Logo.svg';
import { remainingTimeParts } from '../lib/claimLifecycle.js';
import { LOCAL_E2E_TEST_TOKEN } from '../lib/networkConfig.js';
import AvailabilityAction from './AvailabilityAction.jsx';
import InfoTooltip from './InfoTooltip.jsx';
import PercentRing from './PercentRing.jsx';
import TableTokenCell from './TableTokenCell.jsx';
import { t, useTranslation } from '../lib/i18n.js';

// Two lines per token: the symbol (linked to the issuer's site) and, below it in small grey
// text, the issuer and full token name. `name` is empty when the symbol says it all (USD8).
// `underlying` is what the listed conversion recipe converts into (on-chain `getInsuredToken`):
// the "?" beside the symbol says only that conversion is covered, not the underlying itself.
export const COVERED_PROTOCOL_ROWS = [
  {
    id: 'usd8',
    symbol: 'USD8',
    underlying: 'USDC',
    iconSrc: usd8Logo,
    name: '',
    address: 'TBD',
  },
  {
    id: 'susd8',
    symbol: 'sUSD8',
    underlying: 'USD8',
    // USD8 is covered (as its own row), so the "?" omits the "not covered" note.
    underlyingCovered: true,
    iconSrc: sUsd8Logo,
    name: 'USD8 Protected Savings',
    address: '0x79B1c5b1e024a4346D3c2F297E213118D26972f7',
  },
  {
    id: 'aave-sgho',
    symbol: 'sGHO',
    underlying: 'GHO',
    iconSrc: sGhoIcon,
    name: 'Aave Savings GHO',
    url: 'https://app.aave.com/sgho/',
    address: '0xE1753F2e00940cC31213dd92013cF019DFE4ca1d',
  },
  {
    id: 'curve-scrvusd',
    symbol: 'scrvUSD',
    underlying: 'crvUSD',
    iconSrc: scrvUsdIcon,
    name: 'Curve Savings crvUSD',
    address: <>0x0655977feb2f289a4ab78af67bab0d17aab84367<br />impl 0xd8063123bba3b480569244ae66bfe72b6c84b00d</>,
  },
  {
    id: 'sky-susds',
    symbol: 'sUSDS',
    underlying: 'USDS',
    iconSrc: sUsdsIcon,
    name: 'Sky Savings USDS',
    url: 'https://app.sky.money/',
    address: '0xa3931d71877C0E7a3148CB7Eb4463524FEc27fbD',
  },
  {
    id: 'flyingtulip-ssftusd',
    symbol: 'ssftUSD',
    underlying: 'ftUSD',
    iconSrc: ssftUsdIcon,
    name: 'Flying Tulip Stable Staked ftUSD',
    address: '0x232128844e5aF56fD4B3f8BF97e08aB477282Ab5',
    url: 'https://flyingtulip.com/ftusd/',
  },
  {
    id: 'lido-wsteth',
    symbol: 'wstETH',
    underlying: 'stETH',
    iconSrc: wstEthIcon,
    name: 'Lido Wrapped Staked ETH',
    address: '0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0',
    url: 'https://stake.lido.fi/wrap',
  },
  {
    id: 'rocketpool-reth',
    symbol: 'rETH',
    underlying: 'ETH',
    iconSrc: rEthIcon,
    name: 'Rocket Pool ETH',
    address: '0xae78736Cd615f374D3085123A210448E74Fc6393',
    url: 'https://stake.rocketpool.net/',
  },
  {
    id: 'frax-sfrxusd',
    symbol: 'sfrxUSD',
    underlying: 'frxUSD',
    iconSrc: sfrxUsdIcon,
    name: 'Frax Staked frxUSD',
    address: '0xcf62F905562626CfcDD2261162a51fd02Fc9c5b6',
    url: 'https://frax.com/earn',
  },
  {
    id: 'pendle-spendle',
    symbol: 'sPENDLE',
    underlying: 'PENDLE',
    iconSrc: sPendleIcon,
    name: 'Pendle Staked PENDLE',
    address: '0x999999999991E178D52Cd95AFd4b00d066664144',
    url: 'https://app.pendle.finance/spendle',
  },
  {
    id: 'test-msloss',
    symbol: 'msLOSS',
    underlying: 'mLOSS',
    iconSrc: msLossLogo,
    name: 'Sepolia Test Loss',
    address: '0xD5B2a08F474f77eF29211Ccc59cd65e5fA6734dc',
  },
  // Sepolia-only second loss vault (local dev server only, like the mainnet test token).
  ...(import.meta.env.DEV ? [{
    id: 'test-msloss2',
    symbol: 'msLOSS2',
    underlying: 'mLOSS',
    iconSrc: msLossLogo,
    name: 'Sepolia Test Loss',
    address: '0x18664D1a4E2DcC2F760EC648719C1B709D107d1C',
  }] : []),
  // Mainnet E2E test token: local dev server only (never in a production build).
  // `import.meta.env.DEV` is inlined so production builds drop this row entirely.
  ...(import.meta.env.DEV && LOCAL_E2E_TEST_TOKEN ? [{
    id: 'test-test',
    symbol: 'TEST',
    iconSrc: msLossLogo,
    name: 'Test Token',
    address: '0x116e4336047C97703F84619dE03b6Bf893667DE1',
  }] : []),
];

const ZERO_ROOT = `0x${'00'.repeat(32)}`;

const FILE_CLAIM = 'fileClaim';

function timedLabel(phase, deadline, nowMilliseconds) {
  const label = t(`coveredProtocols.actions.${phase}`);
  const { daysLeft, hoursLeft, minutesLeft } = remainingTimeParts(deadline, nowMilliseconds);
  if (daysLeft === 0 && hoursLeft === 0) return t('coveredProtocols.actions.minutesLeft', { label, minutes: minutesLeft });
  return t('coveredProtocols.actions.daysHoursLeft', { label, days: daysLeft, hours: hoursLeft });
}

/// Returns { phase, label }: `phase` is the language-independent state
/// (FILE_CLAIM selects the plain button style), `label` the translated text.
function incidentAction(incident, nowMilliseconds) {
  const plain = (phase) => ({ phase, label: t(`coveredProtocols.actions.${phase}`) });
  const timed = (phase, deadline) => ({ phase, label: timedLabel(phase, deadline, nowMilliseconds) });
  const deadline = Number(incident.phaseDeadlineMilliseconds);
  const phaseWindow = Number(incident.phaseWindowMilliseconds);
  if (!Number.isFinite(deadline) || !Number.isFinite(phaseWindow)) return plain(FILE_CLAIM);

  if (String(incident.root).toLowerCase() === ZERO_ROOT) {
    if (nowMilliseconds <= deadline) return timed('claimOpen', deadline);
    if (nowMilliseconds <= deadline + phaseWindow) {
      return timed('settleClaims', deadline + phaseWindow);
    }
    return plain('finalisePayout');
  }
  if (nowMilliseconds <= deadline) return timed('settleAndDispute', deadline);
  if (nowMilliseconds <= deadline + phaseWindow) {
    return timed('finalisePayout', deadline + phaseWindow);
  }
  return plain('finalisePayout');
}

function coverageShare(value) {
  try { return Number(BigInt(value)) / 10_000; } catch { return NaN; }
}

function formatCoverageBps(value) {
  try {
    const basisPoints = BigInt(value);
    if (basisPoints < 0n || basisPoints > 10_000n) return UNKNOWN_VALUE;
    const whole = basisPoints / 100n;
    const fraction = String(basisPoints % 100n).padStart(2, '0').replace(/0+$/, '');
    return `${whole}${fraction ? `.${fraction}` : ''}%`;
  } catch {
    return UNKNOWN_VALUE;
  }
}

/// Highest max coverage first; equal coverage keeps the listing order, and rows
/// without a readable coverage go last.
export function sortByMaxCoverage(rows, insuredTokenStates = {}) {
  const coverage = (row) => {
    const state = insuredTokenStates[row.id];
    const share = state?.enabled ? coverageShare(state.maxCoverageBps) : NaN;
    return Number.isFinite(share) && share >= 0 && share <= 1 ? share : -1;
  };
  return rows
    .map((row, index) => ({ row, index, coverage: coverage(row) }))
    .sort((left, right) => right.coverage - left.coverage || left.index - right.index)
    .map(({ row }) => row);
}

export default function CoveredProtocolsTable({
  onFileClaim,
  fileClaimUnavailableReason = '',
  incident = null,
  insuredTokenStates = {},
  nowMilliseconds = Date.now(),
  onSimulate,
}) {
  const { t } = useTranslation();
  const displayedRows = sortByMaxCoverage(COVERED_PROTOCOL_ROWS.filter((row) => (
    insuredTokenStates[row.id]?.enabled || row.id === incident?.tokenId
  )), insuredTokenStates);

  return (
    <div className="landing-table-shell">
        <table
          className="cover-table covered-protocols-table covered-protocols-table--claims"
          aria-label={t('coveredProtocols.tableLabel')}
        >
      <thead>
        <tr>
          <th scope="col">
            <span className="table-heading-with-help">
              {t('coveredProtocols.columns.insuredToken')}
              <InfoTooltip ariaLabel={t('coveredProtocols.columns.insuredTokenHelpLabel')} className="dashboard-help--table">
                {t('coveredProtocols.columns.insuredTokenHelp')}
              </InfoTooltip>
            </span>
          </th>
          <th scope="col">
            <span className="table-heading-with-help">
              {t('coveredProtocols.columns.maxCoverage')}
              <InfoTooltip ariaLabel={t('coveredProtocols.columns.maxCoverageHelpLabel')} className="dashboard-help--table">
                {t('coveredProtocols.columns.maxCoverageHelp')}
              </InfoTooltip>
            </span>
          </th>
          <th scope="col" className="table-action-cell covered-protocols-action-cell">{t('coveredProtocols.columns.claim')}</th>
        </tr>
      </thead>
      <tbody>
        {displayedRows.map((row) => {
          const insuranceState = insuredTokenStates?.[row.id];
          const reimbursement = insuranceState?.enabled
            ? formatCoverageBps(insuranceState.maxCoverageBps)
            : UNKNOWN_VALUE;
          const { phase: actionPhase, label: actionLabel } = row.id === incident?.tokenId
            ? incidentAction(incident, nowMilliseconds)
            : { phase: FILE_CLAIM, label: t('coveredProtocols.actions.fileClaim') };
          const actionAriaLabel = actionPhase === FILE_CLAIM
            ? t('coveredProtocols.actions.fileClaimFor', { token: row.id })
            : t('coveredProtocols.actions.actionFor', { action: actionLabel, token: row.id });
          return (
          <tr key={row.id}>
            <td>
              <TableTokenCell iconSrc={row.iconSrc} subtitle={row.name}>
                {row.url ? (
                  <a href={row.url} target="_blank" rel="noreferrer" aria-label={t('coveredProtocols.openTokenSite', { token: [row.name, row.symbol].filter(Boolean).join(' ') })}>{row.symbol}</a>
                ) : row.symbol}
                {row.underlying ? (
                  <InfoTooltip ariaLabel={t('coveredProtocols.coverageHelpLabel', { symbol: row.symbol })} className="dashboard-help--table">
                    {t(row.underlyingCovered ? 'coveredProtocols.coverageHelpUnderlyingCovered' : 'coveredProtocols.coverageHelp', { symbol: row.symbol, underlying: row.underlying })}
                  </InfoTooltip>
                ) : null}
              </TableTokenCell>
            </td>
            <td>
              <span className="percent-with-ring">
                {reimbursement}
                {insuranceState?.enabled ? <PercentRing share={coverageShare(insuranceState.maxCoverageBps)} /> : null}
              </span>
            </td>
            <td className="table-action-cell covered-protocols-action-cell">
              <div className="covered-protocols-actions">
                {onSimulate && insuranceState?.enabled ? (
                  <button
                    className="dashboard-action-button dashboard-table-simulate-button"
                    type="button"
                    onClick={() => onSimulate(row)}
                    aria-label={t('coveredProtocols.actions.actionFor', { action: t('coveredProtocols.simulateClaim'), token: row.symbol })}
                  >
                    {t('coveredProtocols.simulateClaim')}
                  </button>
                ) : null}
                <AvailabilityAction
                  unavailableReason={fileClaimUnavailableReason}
                  className={`dashboard-action-button dashboard-table-action-button${actionPhase === FILE_CLAIM ? '' : ' dashboard-table-action-button--claim-status'}`}
                  type="button"
                  onClick={() => onFileClaim?.(row)}
                  aria-label={actionAriaLabel}
                >
                  {actionLabel}
                </AvailabilityAction>
              </div>
            </td>
          </tr>
          );
        })}
      </tbody>
        </table>
    </div>
  );
}
