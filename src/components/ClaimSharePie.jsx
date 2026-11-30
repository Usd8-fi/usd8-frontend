import { useTranslation } from '../lib/i18n.js';
import { formatWad, groupDecimalString } from '../lib/units.js';

const SIZE = 64;
const R = 30;
const C = SIZE / 2;

function point(fraction) {
  const angle = 2 * Math.PI * fraction - Math.PI / 2;
  return `${(C + R * Math.cos(angle)).toFixed(3)} ${(C + R * Math.sin(angle)).toFixed(3)}`;
}

function slicePath(start, end) {
  if (end - start >= 0.9999) return null;
  const large = end - start > 0.5 ? 1 : 0;
  return `M ${C} ${C} L ${point(start)} A ${R} ${R} 0 ${large} 1 ${point(end)} Z`;
}

function percent(part, total) {
  if (total === 0n) return '0%';
  const tenths = (part * 1000n + total / 2n) / total;
  return `${tenths / 10n}${tenths % 10n ? `.${tenths % 10n}` : ''}%`;
}

function scoreText(units) {
  return groupDecimalString(formatWad(units, 2, { trim: true }));
}

/// Score shares of an incident's claim: the user's booster-adjusted score (gold)
/// against each existing claimer's (grey). Payouts split by these shares, so the
/// chart moves as the user changes score or boosters.
export default function ClaimSharePie({ mine, others = [] }) {
  const { t } = useTranslation();
  const othersTotal = others.reduce((sum, value) => sum + value, 0n);
  const total = mine + othersTotal;
  const slices = [];
  let cursor = 0;
  if (total > 0n) {
    for (const [index, value] of [mine, ...others].entries()) {
      if (value <= 0n) continue;
      const span = Number((value * 1_000_000n) / total) / 1_000_000;
      slices.push({ key: index, mine: index === 0, start: cursor, end: cursor + span });
      cursor += span;
    }
  }
  return (
    <div className="claim-share">
      <svg className="claim-share-pie" viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} aria-hidden="true" focusable="false">
        <circle className="claim-share-empty" cx={C} cy={C} r={R} />
        {slices.map((slice) => {
          const d = slicePath(slice.start, slice.end);
          const className = slice.mine ? 'claim-share-mine' : 'claim-share-other';
          return d
            ? <path key={slice.key} className={className} d={d} />
            : <circle key={slice.key} className={className} cx={C} cy={C} r={R} />;
        })}
      </svg>
      <div className="claim-share-legend">
        <span className="claim-share-label">{t('fileClaim.share.label')}</span>
        <span><i className="claim-share-swatch claim-share-mine" />{t('fileClaim.share.you', { score: scoreText(mine), share: percent(mine, total) })}</span>
        <span>
          <i className="claim-share-swatch claim-share-other" />
          {others.length
            ? t(`fileClaim.share.others_${others.length === 1 ? 'one' : 'other'}`, { count: others.length, score: scoreText(othersTotal), share: percent(othersTotal, total) })
            : t('fileClaim.share.none')}
        </span>
      </div>
    </div>
  );
}
