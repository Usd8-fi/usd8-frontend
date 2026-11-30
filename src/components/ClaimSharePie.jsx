import { useTranslation } from '../lib/i18n.js';
import { formatWad, groupDecimalString } from '../lib/units.js';

const SIZE = 64;
const C = SIZE / 2;
// Each slice is a stroke on a circle of radius R with width 2R, so it fills the
// disc out to 2R. Its length and offset are plain numbers, which the browser
// animates smoothly; animating an arc path's `d` instead makes the pie wobble
// (endpoints move along chords, and the large-arc flag flips at 50%).
const R = 15;
const LENGTH = 2 * Math.PI * R;
// Dark gap between neighbouring slices, in stroke length.
const GAP = 1;

function percent(part, total) {
  if (total === 0n) return '0%';
  const tenths = (part * 1000n + total / 2n) / total;
  return `${tenths / 10n}${tenths % 10n ? `.${tenths % 10n}` : ''}%`;
}

function scoreText(units) {
  return groupDecimalString(formatWad(units, 2, { trim: true }));
}

/// Score shares of an incident's claim (`sharesOnly` prints just percentages, for
/// the simulator where the split is a typed weight, not real claimers): the user's booster-adjusted score (gold)
/// against each existing claimer's (grey). Payouts split by these shares, so the
/// chart moves as the user changes score or boosters.
export default function ClaimSharePie({ mine, others = [], label, sharesOnly = false, size = SIZE }) {
  const { t } = useTranslation();
  const othersTotal = others.reduce((sum, value) => sum + value, 0n);
  const total = mine + othersTotal;
  // Keep every slice mounted (even at 0) so a change animates instead of popping.
  const values = [mine, ...others];
  const visible = values.filter((value) => value > 0n).length;
  const slices = [];
  let cursor = 0;
  for (const [index, value] of values.entries()) {
    const span = total > 0n && value > 0n ? Number((value * 1_000_000n) / total) / 1_000_000 : 0;
    const length = Math.max(0, span * LENGTH - (visible > 1 ? GAP : 0));
    slices.push({ key: index, mine: index === 0, length, offset: cursor * LENGTH });
    cursor += span;
  }
  return (
    <div className="claim-share">
      <svg className="claim-share-pie" viewBox={`0 0 ${SIZE} ${SIZE}`} width={size} height={size} aria-hidden="true" focusable="false">
        {total > 0n ? null : <circle className="claim-share-empty" cx={C} cy={C} r={2 * R} />}
        {slices.map((slice) => (
          <circle
            key={slice.key}
            className={`claim-share-slice ${slice.mine ? 'claim-share-mine' : 'claim-share-other'}`}
            cx={C}
            cy={C}
            r={R}
            strokeWidth={2 * R}
            strokeDasharray={`${slice.length.toFixed(3)} ${LENGTH.toFixed(3)}`}
            strokeDashoffset={(-slice.offset).toFixed(3)}
            transform={`rotate(-90 ${C} ${C})`}
          />
        ))}
      </svg>
      <div className="claim-share-legend">
        {label === null ? null : <span className="claim-share-label">{label ?? t('fileClaim.share.label')}</span>}
        <span>
          <i className="claim-share-swatch claim-share-mine" />
          {sharesOnly
            ? t('fileClaim.share.youShare', { share: percent(mine, total) })
            : t('fileClaim.share.you', { score: scoreText(mine), share: percent(mine, total) })}
        </span>
        <span>
          <i className="claim-share-swatch claim-share-other" />
          {sharesOnly
            ? t('fileClaim.share.othersShare', { share: percent(othersTotal, total) })
            : others.length
              ? t(`fileClaim.share.others_${others.length === 1 ? 'one' : 'other'}`, { count: others.length, score: scoreText(othersTotal), share: percent(othersTotal, total) })
              : t('fileClaim.share.none')}
        </span>
      </div>
    </div>
  );
}
