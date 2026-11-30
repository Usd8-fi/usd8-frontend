import { CONNECT_WALLET_REASON } from './components/AvailabilityAction.jsx';
import { useEffect, useState } from 'react';
import { zeroAddress } from './lib/viemLite.js';
import USD8Landing from './components/USD8Landing.jsx';
import { fetchLandingChainData, fetchLandingAnalytics } from './lib/chainData.js';
import { cachedData } from './lib/dataCache.js';
import { fetchSavingsVault } from './lib/savingsVault.js';
import { UNKNOWN_VALUE } from './lib/units.js';
import { getProtocolNetwork, PROTOCOL_CHAIN_ID } from './lib/networkConfig.js';
import { mergeSnapshot } from './lib/mergeSnapshot.js';
import { readErrorMessage, resourceErrorMessage } from './lib/readErrorMessage.js';
import { onForegroundRefresh } from './lib/foregroundRefresh.js';
import { useTranslation } from './lib/i18n.js';

export default function PublicApp({ onConnect, connecting = false, connectError = '' }) {
  const { t } = useTranslation();
  const network = getProtocolNetwork(PROTOCOL_CHAIN_ID);
  const [data, setData] = useState({ pools: network.contracts.coverPools.map(pool => ({ ...pool, tvl: null, apy: null, capacityPercent: null })) });
  const [vault, setVault] = useState({ apy: UNKNOWN_VALUE });
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    let analyticsPending = false;
    const apply = next => { if (!controller.signal.aborted) setData(old => mergeSnapshot(old, next)); };
    const refresh = async () => {
      if (document.hidden || loading) return;
      loading = true;
      try {
        const next = await fetchLandingChainData(zeroAddress, network.id, { signal: controller.signal, onPartial: apply, refresh: retry > 0 });
        apply(next);
        if (!controller.signal.aborted) setError(resourceErrorMessage(next.resourceErrors, t('app.data.someUnavailable')));
        if (!analyticsPending) {
          analyticsPending = true;
          fetchLandingAnalytics(next, zeroAddress, network.id, { signal: controller.signal }).then(extra => {
            if (!controller.signal.aborted) setData(old => ({ ...old, pools: old.pools.map(pool => ({ ...pool, ...extra.pools.find(item => item.id === pool.id) })) }));
          }).catch(() => {}).finally(() => { analyticsPending = false; });
        }
      } catch (error) { if (!controller.signal.aborted) setError(readErrorMessage(error)); }
      finally { loading = false; }
    };
    refresh();
    cachedData(['savings-vault', network.id], ({ signal }) => fetchSavingsVault({ chainId: network.id, signal }), { signal: controller.signal, staleTime: 300_000 }).then(next => {
      if (!controller.signal.aborted) setVault(next);
    }).catch(() => { if (!controller.signal.aborted) setVault({ apy: null }); });
    const stopRefreshing = onForegroundRefresh(refresh);
    return () => { controller.abort(); stopRefreshing(); };
  }, [retry]);
  return <USD8Landing wallet={{ connected: false, connecting, onConnect }}
    scoreStatus="ready" pools={data.pools} poolLoading={!data.updatedAt && !error}
    savingsVault={vault} dataError={connectError || error} updatedAt={data.updatedAt}
    onRetry={() => { setError(''); setRetry(value => value + 1); }} insuredTokenStates={data.insurance?.tokens}
    scoreMaturitySeconds={data.insurance?.scoreMaturitySeconds}
    scoreRatesPerTokenPerDay={data.scoreRatesPerTokenPerDay}
    scoreRatesLoading={!data.scoreRatesPerTokenPerDay && !error}
    incident={data.incident} fileClaimUnavailableReason={CONNECT_WALLET_REASON}
    savingsAvailable={Boolean(network.contracts.savingsVault)} />;
}
