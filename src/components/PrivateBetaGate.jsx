import { useCallback, useEffect, useState } from 'react';
import usd8Logo from '../assets/usd8Logo.svg';
import usd8Wordmark from '../assets/usd8-wordmark.svg';
import { useTranslation } from '../lib/i18n.js';
import { useDialogFocus } from './useDialogFocus.js';

// Client-side gate only: it hides the app from casual visitors, it is not real
// security. The code itself is never in the repository: the build reads only
// its SHA-256 from VITE_PRIVATE_BETA_CODE_SHA256 (set in the untracked
// .env.local). With no hash configured, no code is accepted.
export const PRIVATE_BETA_STORAGE_KEY = 'usd8.privateBetaAccess';
const MAX_CODE_LENGTH = 32;
// Where visitors can ask for an invitation code (same community links as the site footer).
const TELEGRAM_GROUP = 'https://t.me/+e84i2oYk1ao1MTk1';
const X_PROFILE = 'https://x.com/usd8_fi';

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function matchesInvitationCode(code) {
  const expected = String(import.meta.env.VITE_PRIVATE_BETA_CODE_SHA256 || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(expected) || !code) return false;
  try {
    return (await sha256Hex(code)) === expected;
  } catch {
    return false;
  }
}

// Partner link: usd8.fi/?access=<token> opens the app without the code screen.
// Only the token's SHA-256 is in the build (VITE_PRIVATE_BETA_LINK_SHA256 in the
// untracked .env.local). The parameter stays in the address bar so visitors can
// copy and share the link (Rick's choice: the gate is soft anyway).
export const ACCESS_LINK_PARAM = 'access';

function accessLinkToken() {
  try {
    return new URLSearchParams(window.location.search).get(ACCESS_LINK_PARAM) || '';
  } catch {
    return '';
  }
}

async function matchesAccessLink(token) {
  const expected = String(import.meta.env.VITE_PRIVATE_BETA_LINK_SHA256 || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(expected) || !token || token.length > 64) return false;
  try {
    return (await sha256Hex(token)) === expected;
  } catch {
    return false;
  }
}

function storeAccess() {
  try {
    localStorage.setItem(PRIVATE_BETA_STORAGE_KEY, 'granted');
  } catch {
    // Storage can be unavailable; access still lasts for this page view.
  }
}

function hasStoredAccess() {
  try {
    return localStorage.getItem(PRIVATE_BETA_STORAGE_KEY) === 'granted';
  } catch {
    return false;
  }
}

/// True once this visitor has entered the code (now or earlier) or opened a partner link.
/// The site itself is public; only connecting a wallet asks for access.
export function useBetaAccess() {
  const [granted, setGranted] = useState(hasStoredAccess);
  const grant = useCallback(() => { storeAccess(); setGranted(true); }, []);
  useEffect(() => {
    const token = accessLinkToken();
    if (!token) return undefined;
    let cancelled = false;
    matchesAccessLink(token).then(valid => { if (valid && !cancelled) grant(); });
    return () => { cancelled = true; };
  }, [grant]);
  return { granted, grant };
}

/// Code popup shown over the site when a visitor without access clicks Connect wallet.
export default function PrivateBetaGate({ onGranted, onClose }) {
  const { t, tRich } = useTranslation();
  const dialogRef = useDialogFocus(onClose);
  const [code, setCode] = useState('');
  // Stores a message key, translated at render so a language switch updates it.
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (!(await matchesInvitationCode(code))) {
      setError('betaGate.invalidCode');
      return;
    }
    onGranted();
  }

  return (
    <div className="usd8-dialog-backdrop">
      <section className="usd8-dialog private-beta-panel" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('betaGate.codeLabel')}>
        {/* Two lines: logo + USD8 wordmark, then the invitation-code label. */}
        <h1 className="private-beta-brand">
          <img className="private-beta-logo" src={usd8Logo} alt="" />
          <img className="private-beta-wordmark" src={usd8Wordmark} alt="USD8" />
        </h1>
        <form className="private-beta-form" onSubmit={submit}>
          <label htmlFor="private-beta-code">{t('betaGate.codeLabel')}</label>
          <input
            id="private-beta-code"
            autoComplete="off"
            autoFocus
            autoCapitalize="off"
            spellCheck={false}
            maxLength={MAX_CODE_LENGTH}
            placeholder="••••••••"
            type="text"
            value={code}
            onChange={(event) => {
              // Letters and digits only; a long random code keeps the published hash unguessable.
              setCode(event.target.value.replace(/[^0-9A-Za-z]/g, '').slice(0, MAX_CODE_LENGTH));
              setError('');
            }}
          />
          {error ? <p className="private-beta-error" role="alert">{t(error)}</p> : null}
          <button className="private-beta-button" type="submit">{t('betaGate.submit')}</button>
          <p className="private-beta-help">
            {tRich('betaGate.help', {
              telegram: (text) => <a href={TELEGRAM_GROUP} target="_blank" rel="noreferrer">{text}</a>,
              x: (text) => <a href={X_PROFILE} target="_blank" rel="noreferrer">{text}</a>,
            })}
          </p>
        </form>
        {/* Last in the DOM so the code field, not the ×, gets focus on open. */}
        <button className="app-dialog-close" type="button" aria-label={t('betaGate.back')} onClick={onClose}>×</button>
      </section>
    </div>
  );
}
