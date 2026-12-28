import { useEffect, useRef, useState } from 'react';
import PublicApp from './PublicApp.jsx';
import PrivateBetaGate, { useBetaAccess } from './components/PrivateBetaGate.jsx';
import ActivityTicker from './components/ActivityTicker.jsx';
import { startEdgeGlow } from './lib/edgeGlow.js';
import { t } from './lib/i18n.js';
import { hasSavedSession } from './lib/walletSession.js';

export default function Root() {
  const [runtime, setRuntime] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const { granted, grant } = useBetaAccess();
  const [askingCode, setAskingCode] = useState(false);
  const pending = useRef(null);
  const explicitConnect = useRef(false);
  useEffect(startEdgeGlow, []);
  async function connect(explicit = true) {
    if (explicit) explicitConnect.current = true;
    if (pending.current) return;
    setConnecting(true);
    setError('');
    const request = import('./WalletApp.jsx');
    pending.current = request;
    try {
      const module = await request;
      module.prepareWallet();
      setRuntime({ Component: module.default, autoConnect: explicitConnect.current });
    } catch (error) { setError(error.message || t('app.wallet.loadFailed')); }
    finally { pending.current = null; setConnecting(false); }
  }
  useEffect(() => {
    // Restore an existing Wagmi session after the public page has painted.
    // Runs once on load: access gained later goes through an explicit connect.
    if (!granted || !hasSavedSession()) return;
    const timer = setTimeout(() => connect(false), 100);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      {runtime ? <runtime.Component autoConnect={runtime.autoConnect} />
        : <PublicApp onConnect={() => (granted ? connect(true) : setAskingCode(true))} connecting={connecting} connectError={error} />}
      <ActivityTicker />
      {/* Browsing is open to everyone; the private beta starts at the wallet. */}
      {askingCode && !granted ? (
        <PrivateBetaGate onClose={() => setAskingCode(false)} onGranted={() => { grant(); setAskingCode(false); connect(true); }} />
      ) : null}
    </>
  );
}
