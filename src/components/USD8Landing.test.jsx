import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import coverWsteth from '../assets/cover-wsteth.png';
import sUsd8Logo from '../assets/sUSD8.svg';
import usd8Logo from '../assets/usd8Logo.svg';
import USD8Landing from './USD8Landing.jsx';

const wallet = {
  address: '',
  connected: false,
  connecting: false,
  onConnect: vi.fn(),
  onDisconnect: vi.fn(),
};

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
});

function availabilityTooltip(button) {
  return document.getElementById(button.getAttribute('aria-describedby'));
}

const POOLS = [{
  id: 'wsteth',
  name: 'wstETH Cover Pool',
  assetSymbol: 'wstETH',
  shareSymbol: 'USD8-cp-wstETH',
  apy: '—',
  tvl: '—',
  capacityPercent: 0,
  capacityUncapped: false,
  assets: '0',
  deposit: '0',
  earnings: '0',
  hasEarnings: false,
}];

const USD8_POOL = {
  ...POOLS[0],
  id: 'usd8',
  name: 'USD8 Cover Pool',
  assetSymbol: 'USD8',
  shareSymbol: 'USD8-cp-USD8',
  tint: 'green',
  capacityUncapped: true,
  assets: '1',
};

describe('landing hero', () => {
  const tokens = () => [...document.querySelectorAll('.landing-hero-tokens img')].map((image) => image.alt);

  it('shows a plain picture until the explainer is clicked, then plays it, then returns to the picture', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    render(<USD8Landing />);
    expect(document.querySelector('.landing-hero video')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '1-Min Video Explainer' }));
    const video = screen.getByLabelText('1-Min Video Explainer');
    expect(video).toHaveAttribute('src', './assets/video/usd8-explainer.mp4');
    expect(video.controls).toBe(true);
    expect(play).toHaveBeenCalledTimes(1);
    fireEvent.ended(video);
    expect(screen.getByRole('button', { name: '1-Min Video Explainer' })).toBeInTheDocument();
    play.mockRestore();
  });

  it('counts and shows only the tokens protected on chain', () => {
    render(<USD8Landing insuredTokenStates={{
      usd8: { enabled: true, maxCoverageBps: 8000n },
      'aave-sgho': { enabled: true, maxCoverageBps: 8000n },
      'sky-susds': { enabled: false, maxCoverageBps: 8000n },
    }} />);
    expect(screen.getByRole('heading', { level: 1, name: 'The stablecoin that protects DeFi.' })).toBeInTheDocument();
    expect(screen.getByText('2 tokens in protection with more to come')).toBeInTheDocument();
    expect(tokens()).toEqual(['USD8', 'sGHO']);
  });

  it('simulates a claim from each token row, already set to that token', () => {
    render(<USD8Landing insuredTokenStates={{
      usd8: { enabled: true, maxCoverageBps: 8000n },
      'aave-sgho': { enabled: true, maxCoverageBps: 7000n },
    }} />);
    expect(screen.getAllByRole('button', { name: /^Simulate Claim for/ })).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Simulate Claim for sGHO' }));
    const dialog = screen.getByRole('dialog', { name: 'Simulate Claim for sGHO' });
    expect(within(dialog).getByText('B. Loss Cap (70%)')).toBeInTheDocument();
    expect(within(dialog).queryByRole('combobox')).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close claim simulator' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('spins while the list loads and claims nothing when it is unavailable', () => {
    const { rerender } = render(<USD8Landing poolLoading />);
    expect(screen.getByRole('status', { name: 'Loading protected tokens' })).toBeInTheDocument();
    rerender(<USD8Landing />);
    expect(screen.queryByRole('status', { name: 'Loading protected tokens' })).toBeNull();
    expect(screen.queryByText(/tokens in protection/)).toBeNull();
    expect(tokens()).toEqual([]);
  });
});

describe('USD8 landing navigation', () => {
  it('shows the connected network beside the shortened wallet address', () => {
    render(
      <USD8Landing
        wallet={{
          ...wallet,
          address: '0x1234567890abcdef1234567890abcdef12345678',
          connected: true,
          networkName: 'Sepolia',
        }}
        pools={POOLS}
      />,
    );

    expect(screen.getByRole('button', { name: /manage wallet/i })).toHaveTextContent('0x1234...5678 Sepolia');
  });

  it('shows the USD8.fi header wordmark and the shared footer links', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    expect(within(screen.getByRole('link', { name: 'USD8 home' })).getByAltText('USD8.fi')).toBeInTheDocument();
    expect(within(screen.getByRole('contentinfo')).getByAltText('USD8.fi')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'beta' })).toHaveAttribute(
      'href',
      './docs/faqs.html#whats-different-in-beta',
    );

    const footer = screen.getByRole('contentinfo');
    const footerNav = within(footer).getByRole('navigation', { name: 'Footer' });
    for (const label of [
      'Docs',
      'GitHub',
      'Telegram',
      'X.com',
      'FAQs',
      'Transparency',
      'Contacts',
      'Legal',
    ]) {
      expect(within(footerNav).getByRole('link', { name: label })).toBeInTheDocument();
    }
    expect(within(footerNav).getByRole('link', { name: 'Audit Report' })).toHaveAttribute(
      'href',
      'https://github.com/Usd8-fi/usd8-core/tree/main/audit',
    );
    expect(within(footerNav).getByRole('link', { name: 'Audit Report' })).toHaveAttribute('target', '_blank');
    expect(within(footerNav).queryByRole('link', { name: 'Risk disclaimer' })).not.toBeInTheDocument();
    expect(within(footerNav).getByRole('button', { name: 'Cookie Settings' })).toHaveAttribute('data-analytics-settings');
    expect(footerNav.children[2]).toHaveTextContent(/^TransparencyContactsLegalCookie SettingsAnti-Scam Check$/);
    expect(within(footerNav).getByRole('link', { name: 'Anti-Scam Check' })).toHaveAttribute('href', './docs/branding.html#anti-scam-check');
    expect(within(footerNav).getByRole('link', { name: 'Anti-Scam Check' })).toHaveAttribute('target', '_blank');
    expect(within(footerNav).getByRole('link', { name: 'Docs' })).toHaveAttribute('href', './docs/');
    // The explainer plays in the hero, so the footer does not repeat it.
    expect(footerNav.children[0]).toHaveTextContent(/^DocsGitHubTelegramX\.com$/);
    expect(screen.getByRole('button', { name: '1-Min Video Explainer' })).toBeInTheDocument();
    expect(within(footerNav).getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/Usd8-fi/usd8-core');
    expect(within(footerNav).getByRole('link', { name: 'Telegram' })).toHaveAttribute('href', 'https://t.me/+e84i2oYk1ao1MTk1');
    expect(within(footerNav).getByRole('link', { name: 'X.com' })).toHaveAttribute('href', 'https://x.com/usd8_fi');
    expect(within(footerNav).queryByRole('link', { name: 'DeFi Insurance' })).not.toBeInTheDocument();
    expect(within(footerNav).queryByRole('link', { name: 'Cover Pools' })).not.toBeInTheDocument();
    expect(footerNav.children[1]).toHaveTextContent(/^Audit ReportAddressesTimelock QueuesFAQsCheck Boosters$/);
    expect(footerNav.children[1].children).toHaveLength(5);
    expect(within(footerNav).getByRole('link', { name: 'Check Boosters' })).toHaveAttribute('href', './docs/defi-insurance.html#boosters');
    expect(within(footerNav).getByRole('link', { name: 'Check Boosters' })).toHaveAttribute('target', '_blank');
    expect(within(footerNav).getByRole('link', { name: 'Addresses' })).toHaveAttribute('href', './docs/addresses.html#addresses');
    expect(within(footerNav).getByRole('link', { name: 'Timelock Queues' })).toHaveAttribute('href', './docs/addresses.html#timelock-queues');
    expect(within(footerNav).getByRole('link', { name: 'Timelock Queues' })).toHaveAttribute('target', '_blank');
    expect(within(footerNav).getByRole('link', { name: 'FAQs' })).toHaveAttribute('href', './docs/faqs.html');
    expect(within(footerNav).getByRole('link', { name: 'Transparency' })).toHaveAttribute(
      'href',
      './docs/transparency.html',
    );
    expect(within(footerNav).getByRole('link', { name: 'Contacts' })).toHaveAttribute(
      'href',
      './docs/usd8.html#contact',
    );
    expect(within(footerNav).getByRole('link', { name: 'Legal' })).toHaveAttribute(
      'href',
      './docs/legal.html',
    );
    expect(within(footerNav).getByRole('link', { name: 'Transparency' }).compareDocumentPosition(
      within(footerNav).getByRole('link', { name: 'Contacts' }),
    ) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(footerNav).getByRole('link', { name: 'Contacts' }).compareDocumentPosition(
      within(footerNav).getByRole('link', { name: 'Legal' }),
    ) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('combines DeFi insurance and the cover pool on one page without product navigation', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    expect(screen.queryByRole('navigation', { name: 'USD8 products' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Free Protection Score', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Earn free protection score every block by holding USD8 or sUSD8.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'File Claims', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Use your protection score to file a claim if a protected token drops more than 20% against its underlying asset.', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cover Pools', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'About Cover Pools' })).toBeInTheDocument();
    expect(screen.getByText(/the pool backs protected tokens: if one drops more than 20%/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'wstETH Cover Pool' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'White Hat Economy', level: 2 })).toBeInTheDocument();
    expect(screen.getByText(/The White Hat Economy will launch once USD8 holds a meaningful amount of protected tokens acquired through the claim process\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Learn More' })).toHaveAttribute('href', './docs/white-hat-economy.html');
  });

  it('advances cover-pool earnings locally until the reward period ends', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(20_000));
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        pools={[{
          id: 'wsteth',
          name: 'wstETH Cover Pool',
          assetSymbol: 'wstETH',
          shareSymbol: 'USD8-cp-wstETH',
          earnings: '1',
          earningsExact: '1',
          earningsPerSecond: '0.2',
          earningsSnapshotTimestampMilliseconds: 20_000,
          earningsPeriodFinishMilliseconds: 22_000,
          hasEarnings: true,
        }]}
      />,
    );

    const earnings = screen.getByText('Your Earnings').nextElementSibling;
    expect(earnings).toHaveTextContent('1.0 USD8');

    act(() => vi.advanceTimersByTime(1_000));
    expect(earnings).toHaveTextContent('1.2 USD8');

    // The period ends 2s after the snapshot, so accrual stops there.
    act(() => vi.advanceTimersByTime(2_000));
    expect(earnings).toHaveTextContent('1.4 USD8');
  });

  it('renders the cover-pool design directly below insurance', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    expect(screen.getByRole('heading', { name: 'Cover Pools' })).toBeInTheDocument();
    expect(screen.getByText(/if a protected token suffers a loss, pool deposits may be used to pay claims/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'risks involved' })).toHaveAttribute('href', './docs/cover-pools.html');
    expect(screen.getByText('wstETH Cover Pool')).toBeInTheDocument();
  });

  it('renders a usd8-tinted cover pool as a yellow card with the USD8 logo', () => {
    const preview = { ...POOLS[0], id: 'msloss', name: 'msLOSS Cover Pool', tint: 'usd8' };
    render(<USD8Landing wallet={wallet} pools={[...POOLS, preview]} />);

    const card = screen.getByRole('region', { name: 'msLOSS Cover Pool' });
    expect(card).toHaveClass('cover-pool-card--usd8');
    expect(card.querySelector('header img')).toHaveAttribute('src', usd8Logo);
    expect(screen.getByRole('region', { name: 'wstETH Cover Pool' })).not.toHaveClass('cover-pool-card--usd8');
  });

  it('renders the USD8 cover pool with its logo and green tint', () => {
    render(<USD8Landing wallet={wallet} pools={[...POOLS, USD8_POOL]} />);

    const usd8Pool = screen.getByRole('region', { name: 'USD8 Cover Pool' });
    expect(usd8Pool).toHaveClass('cover-pool-card--green');
    expect(usd8Pool.querySelector('header img')).toHaveAttribute('src', usd8Logo);
    expect(within(usd8Pool).getByText('Uncapped')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'wstETH Cover Pool' })).not.toHaveClass('cover-pool-card--green');
  });

  it('shows capacity as a whole percentage instead of a progress bar', () => {
    render(<USD8Landing wallet={wallet} pools={[{ ...POOLS[0], capacityPercent: 87.6 }]} />);

    const pool = screen.getByRole('region', { name: 'wstETH Cover Pool' });
    expect(within(pool).getByLabelText('88% capacity filled')).toBeInTheDocument();
    expect(pool.querySelector('.landing-capacity')).toBeInTheDocument();
    expect(within(pool).getByText('88%')).toBeInTheDocument();
    expect(pool.querySelector('.landing-capacity i')).toBeNull();
  });

  it('keeps the combined page after a remount without persisting a product tab', () => {
    const { unmount } = render(<USD8Landing wallet={wallet} pools={POOLS} />);
    expect(window.localStorage.getItem('usd8-active-product')).toBeNull();

    unmount();
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    expect(screen.getByRole('heading', { name: 'Free Protection Score' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cover Pools' })).toBeInTheDocument();
  });

  it('uses the wstETH artwork on the cover-pool card', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    const poolCard = screen.getByRole('heading', { name: 'wstETH Cover Pool' }).closest('section');
    expect(poolCard.querySelector('img')).toHaveAttribute('src', coverWsteth);
  });

  it('lays the pool stats out in one row: APY, TVL, capacity, deposit, earnings', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    const poolCard = screen.getByRole('heading', { name: 'wstETH Cover Pool' }).closest('section');
    const stats = poolCard.querySelector('.cover-pool-stats');
    expect(stats).not.toBeNull();
    expect([...stats.children].map((item) => item.querySelector('span').childNodes[0].textContent.trim()))
      .toEqual(['30D APY', 'TVL', 'Pool Filled', 'Your Deposit', 'Your Earnings']);
    expect(stats.children[2]).toHaveClass('cover-pool-capacity-metric');
    expect(poolCard.querySelector('.cover-pool-actions').children).toHaveLength(3);
  });

  it('keeps wallet actions clickable and explains blockers beside each clicked action', () => {
    const onUsd8Action = vi.fn();
    const onFileClaim = vi.fn();
    const onPoolAction = vi.fn();
    render(
      <USD8Landing
        wallet={wallet}
        pools={POOLS}
        onUsd8Action={onUsd8Action}
        onFileClaim={onFileClaim}
        onPoolAction={onPoolAction}
        insuredTokenStates={{ usd8: { enabled: true, maxCoverageBps: '8000' } }}
      />,
    );

    const mint = screen.getByRole('button', { name: 'Mint' });
    const redeem = screen.getByRole('button', { name: 'Redeem' });
    const claimButtons = screen.getAllByRole('button', { name: /file claim/i });
    for (const button of [mint, redeem, ...claimButtons]) {
      expect(button).toBeEnabled();
      fireEvent.click(button);
      expect(availabilityTooltip(button)).toHaveTextContent('Connect your wallet to continue.');
    }

    expect(onUsd8Action).not.toHaveBeenCalled();
    expect(onFileClaim).not.toHaveBeenCalled();

    expect(screen.queryByRole('button', { name: 'Start Cooldown' })).not.toBeInTheDocument();
    for (const action of ['Deposit', 'Withdraw', 'Withdraw Earnings']) {
      const button = screen.getByRole('button', { name: action });
      expect(button).toBeEnabled();
      fireEvent.click(button);
      expect(availabilityTooltip(button)).toHaveTextContent('Connect your wallet to continue.');
    }
    expect(onPoolAction).not.toHaveBeenCalled();
  });

  it('writes every button label in literal Title Case', () => {
    render(<USD8Landing wallet={wallet} pools={[POOLS[0], USD8_POOL]} />);

    const minorWords = new Set(['to', 'of', 'in', 'vs', 'for', 'and', 'or', 'with', 'a', 'the', 'per']);
    for (const button of screen.getAllByRole('button')) {
      const words = button.textContent.trim().split(/\s+/).filter((word) => /^[a-z]/i.test(word));
      for (const word of words) {
        if (!minorWords.has(word)) expect(word[0], button.textContent).toMatch(/[A-Z]/);
      }
    }
  });

  it('shows zero for disconnected wallet scores', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    for (const label of screen.getAllByText('Score Earned')) {
      expect(label.nextElementSibling).toHaveTextContent('0');
    }
  });

  it('shows the front-page USD8 balance as a static whole number', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        balances={{ usd8: '1,234.5678', savings: '0' }}
      />,
    );

    const usd8Card = screen.getByRole('heading', { name: 'USD8' }).closest('article');
    expect(within(usd8Card).getByText('Your Balance').nextElementSibling).toHaveTextContent('1235');
    expect(within(usd8Card).getByText('Your Balance').nextElementSibling).not.toHaveTextContent('1234.5678');
  });

  it('formats pool deposits with the same balance formatter as the asset cards', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={[{ ...POOLS[0], deposit: '0.4' }, { ...USD8_POOL, deposit: '1234.56' }]}
      />,
    );

    const deposit = (name) => within(screen.getByRole('region', { name })).getByText('Your Deposit').nextElementSibling;
    // USD8 reads as a whole number, exactly like the USD8 card balance.
    expect(deposit('USD8 Cover Pool')).toHaveTextContent(/^1235 USD8$/);
    // wstETH keeps a fixed two-decimal width so small positions stay visible.
    expect(deposit('wstETH Cover Pool')).toHaveTextContent(/^0\.40 wstETH$/);
  });

  it('shows a deposit too small for two decimals with its first significant digits', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={[{ ...POOLS[0], deposit: '0.000123456789' }, { ...USD8_POOL, deposit: '0.0042' }]}
      />,
    );

    const deposit = (name) => within(screen.getByRole('region', { name })).getByText('Your Deposit').nextElementSibling;
    expect(deposit('wstETH Cover Pool')).toHaveTextContent(/^0\.00012 wstETH$/);
    expect(deposit('USD8 Cover Pool')).toHaveTextContent(/^0\.0042 USD8$/);
  });

  it('shows a spinner instead of a dash when the pool deposit is unavailable', () => {
    render(<USD8Landing wallet={{ ...wallet, connected: true }} pools={[{ ...POOLS[0], deposit: '—' }]} />);

    const deposit = within(screen.getByRole('region', { name: 'wstETH Cover Pool' })).getByText('Your Deposit').nextElementSibling;
    expect(within(deposit).getByRole('status', { name: 'Loading your deposit' })).toBeInTheDocument();
    expect(deposit).not.toHaveTextContent('—');
  });

  it('floors scores to one decimal and groups thousands without abbreviating them', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        score={{
          grossEarnedScore: '7123.99',
          availableScore: '7123456.99',
          usd8Score: '7123.699',
          sUsd8Score: '1234567.899',
        }}
      />,
    );

    expect(screen.getByText('Your Protection Score').parentElement).toHaveTextContent('7123.9');
    expect(screen.getByText('Your Available Score').parentElement).toHaveTextContent('7123456.9');
    const usd8Card = screen.getByRole('heading', { name: 'USD8' }).closest('article');
    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(within(usd8Card).getByText('Score Earned').nextElementSibling).toHaveTextContent('7123.6');
    expect(within(savingsCard).getByText('Score Earned').nextElementSibling).toHaveTextContent('1234567.8');
  });

  it('shows how much score is still in cooldown under the available score', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        score={{
          grossEarnedScore: '10', availableScore: '6', scoreSpent: '1',
          grossScorePerSecond: '0', maturingScorePerSecond: '0',
          snapshotTimestampMilliseconds: Date.now(),
        }}
        scoreMaturitySeconds={604800}
      />,
    );
    expect(screen.getByText(/^\+.* available in /)).toHaveTextContent('+3.0 available in 7 days');
  });

  it('moves available score along the maturing schedule after the snapshot (new depositor)', () => {
    // Snapshot 2 h old: nothing matured at the cutoff, deposit matured 30 min
    // (150 blocks) after it, earning 1 per second. Total grew 7200 s at 1/s.
    const anchor = Date.now() - 7_200_000;
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        score={{
          grossEarnedScore: '3600', availableScore: '0', maturedGrossEarnedScore: '0', scoreSpent: '0',
          grossScorePerSecond: '1', maturingScorePerSecond: '0',
          snapshotTimestampMilliseconds: anchor, maturingAnchorMilliseconds: anchor,
          maturingSchedule: [{ fromBlock: '1000', scorePerSecond: '0' }, { fromBlock: '1150', scorePerSecond: '1' }],
        }}
      />,
    );
    // Available = (7200 − 1800) s at 1/s; cooldown = 3600 + 7200 − 5400.
    const metric = screen.getByText('Your Available Score').closest('div');
    expect(Number(metric.querySelector('strong').textContent)).toBeGreaterThanOrEqual(5400);
    expect(Number(metric.querySelector('strong').textContent)).toBeLessThan(5410);
    expect(screen.getByText(/^\+.* available /).textContent).toMatch(/^\+540\d/);
  });

  it('hides the cooldown note when nothing is cooling down', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        score={{
          grossEarnedScore: '10', availableScore: '9', scoreSpent: '1',
          grossScorePerSecond: '0', maturingScorePerSecond: '0',
          snapshotTimestampMilliseconds: Date.now(),
        }}
      />,
    );
    expect(screen.queryByText(/^\+.* available /)).toBeNull();
  });

  it('shows numeric zero for absent connected-wallet scores', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        score={null}
        scoreStatus="error"
      />,
    );

    const total = screen.getByText('Your Protection Score').parentElement.querySelector('strong');
    const available = screen.getByText('Your Available Score').parentElement.querySelector('strong');
    expect(total).toHaveTextContent('0');
    expect(available).toHaveTextContent(total.textContent);
    expect(available).not.toHaveTextContent('—');
  });

  it('advances total, available, USD8, and sUSD8 score locally every second', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(20_000));
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        score={{
          snapshotTimestamp: 20,
          grossEarnedScore: '128600',
          grossScorePerSecond: '0.2',
          availableScore: '96400',
          maturingScorePerSecond: '0.1',
          usd8Score: '84200',
          usd8ScorePerSecond: '0.1',
          sUsd8Score: '44400',
          sUsd8ScorePerSecond: '0.1',
        }}
      />,
    );

    const total = screen.getByText('Your Protection Score').parentElement;
    const available = screen.getByText('Your Available Score').parentElement;
    const usd8Card = screen.getByRole('heading', { name: 'USD8' }).closest('article');
    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(total).toHaveTextContent('128600.0');
    expect(available).toHaveTextContent('96400.0');
    expect(within(usd8Card).getByText('Score Earned').nextElementSibling).toHaveTextContent('84200.0');
    expect(within(savingsCard).getByText('Score Earned').nextElementSibling).toHaveTextContent('44400.0');

    act(() => vi.advanceTimersByTime(1_000));

    expect(total).toHaveTextContent('128600.2');
    expect(available).toHaveTextContent('96400.1');
    expect(within(usd8Card).getByText('Score Earned').nextElementSibling).toHaveTextContent('84200.1');
    expect(within(savingsCard).getByText('Score Earned').nextElementSibling).toHaveTextContent('44400.1');
  });


  it('adds only enough decimals for each score to visibly advance every second', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(20_000));
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        score={{
          snapshotTimestamp: 20,
          grossEarnedScore: '12.9',
          grossScorePerSecond: '0.000231481481481481',
          availableScore: '12.9',
          maturingScorePerSecond: '0.023148148148148148',
          usd8Score: '12.9',
          usd8ScorePerSecond: '0.1',
          sUsd8Score: '12.9',
          sUsd8ScorePerSecond: '0',
        }}
        scoreStatus="ready"
        balances={{ usd8: '20', savings: '0' }}
        savingsVault={{ apy: '3.24%' }}
      />,
    );

    const total = screen.getByText('Your Protection Score').parentElement;
    const available = screen.getByText('Your Available Score').parentElement;
    const usd8Card = screen.getByRole('heading', { name: 'USD8' }).closest('article');
    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(total).toHaveTextContent('12.9000');
    expect(available).toHaveTextContent('12.90');
    expect(within(usd8Card).getByText('Score Earned').nextElementSibling).toHaveTextContent('12.9');
    expect(within(savingsCard).getByText('Score Earned').nextElementSibling).toHaveTextContent('12.9');

    act(() => vi.advanceTimersByTime(1_000));

    expect(total).toHaveTextContent('12.9002');
    expect(available).toHaveTextContent('12.92');
    expect(within(usd8Card).getByText('Score Earned').nextElementSibling).toHaveTextContent('13.0');
  });

  it('states the deployment\'s configured score maturity instead of a fixed seven days', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} scoreMaturitySeconds={3_600} />);
    expect(screen.getByRole('tooltip', { name: /available to use after 1 hour,/i })).toBeInTheDocument();
    expect(screen.queryByText(/seven days/i)).toBeNull();
  });

  it('leads each card with the earning rate (large number, small unit) and leaves coverage to the insured-token table', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} scoreRatesPerTokenPerDay={{ usd8: '3', savings: '0.1' }} savingsVault={{ apy: '4.1%' }} />);
    const usd8Card = screen.getByRole('heading', { name: 'USD8' }).closest('article');
    const rate = usd8Card.querySelector('.insurance-asset-rate');
    expect(rate.previousElementSibling.tagName).toBe('HEADER');
    expect(rate).toHaveTextContent(/^Protection Score Rate\?/);
    const value = rate.querySelector('.insurance-asset-rate-value strong');
    expect(value).toHaveTextContent('3 per USD8 per day');
    expect(value.querySelector('small')).toHaveTextContent('per USD8 per day');
    // Insured is not shown on the cards: coverage lives in the insured-token table.
    expect(usd8Card).not.toHaveTextContent('Insured');
    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(savingsCard).not.toHaveTextContent('Insured');
  });

  it('shows the sUSD8 7D APY with a 7D label, falling back to the plain APY without one', () => {
    const { unmount } = render(<USD8Landing wallet={wallet} pools={POOLS} savingsVault={{ apy: '4.1%', apy7d: '10.3%' }} />);
    let savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(savingsCard).toHaveTextContent('7D APY');
    expect(savingsCard).toHaveTextContent('10.3%');
    expect(savingsCard).not.toHaveTextContent('4.1%');
    unmount();
    render(<USD8Landing wallet={wallet} pools={POOLS} savingsVault={{ apy: '4.1%' }} />);
    savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(savingsCard).not.toHaveTextContent('7D APY');
    expect(savingsCard).toHaveTextContent('4.1%');
  });

  it('flags the USD8 card, and only the USD8 card, with the private beta boost', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);
    const usd8Card = screen.getByRole('heading', { name: 'USD8' }).closest('article');
    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    const flag = within(usd8Card).getByText('3x for private beta');
    expect(flag).toHaveClass('insurance-asset-flag');
    // Sits beside the USD8 earning rate value, in the earning-rate block.
    expect(flag.closest('.insurance-asset-rate-value')).not.toBeNull();
    expect(flag.closest('.insurance-asset-rate')).toBe(within(usd8Card).getByRole('button', { name: 'About score rate' }).closest('.insurance-asset-rate'));
    expect(within(savingsCard).queryByText('3x for private beta')).toBeNull();
  });

  it('states that all code is open sourced in the footer, with the data time when known', () => {
    const { rerender } = render(<USD8Landing wallet={wallet} pools={POOLS} />);
    expect(screen.getByText('All code open sourced')).toHaveClass('landing-data-freshness');
    rerender(<USD8Landing wallet={wallet} pools={POOLS} updatedAt={new Date(2026, 9, 17, 14, 5).getTime()} />);
    expect(document.querySelector('.landing-data-freshness').textContent).toMatch(/^All code open sourced\. Data as of \d{1,2}[:.]05/);
  });

  it('shows the live on-chain score rate per token per day, with a spinner while it loads', () => {
    const { rerender } = render(<USD8Landing wallet={wallet} pools={POOLS} scoreRatesLoading />);
    const usd8Card = screen.getByRole('heading', { name: 'USD8' }).closest('article');
    expect(within(usd8Card).getByRole('status', { name: 'Loading score rate' })).toBeInTheDocument();

    rerender(<USD8Landing wallet={wallet} pools={POOLS} scoreRatesPerTokenPerDay={{ usd8: '3', savings: '0.25' }} />);
    const rates = screen.getAllByRole('button', { name: 'About score rate' });
    expect(rates[0].closest('.insurance-asset-rate')).toHaveTextContent('3 per USD8 per day');
    // sUSD8 vault not deployed yet: the card shows the planned 0.1, not the chain value.
    expect(rates[1].closest('.insurance-asset-rate')).toHaveTextContent('0.1 per sUSD8 per day');
    expect(screen.getByRole('tooltip', {
      name: 'You get 3 score per day for every USD8 you hold. Rewarded every block.',
    })).toBeInTheDocument();
  });

  it('opens sUSD8 Deposit and Withdraw and reads the on-chain score rate once the vault exists', () => {
    const onSavingsAction = vi.fn();
    render(<USD8Landing wallet={{ ...wallet, connected: true }} pools={POOLS} savingsAvailable
      scoreRatesPerTokenPerDay={{ usd8: '3', savings: '0.25' }} scoreRatesLoading={false}
      balances={{ savings: '42.5', savingsAssets: '45.25' }} savingsVault={{ apy: '0.0%' }}
      onSavingsAction={onSavingsAction} />);
    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(within(savingsCard).queryByRole('button', { name: 'Coming Soon' })).not.toBeInTheDocument();
    expect(within(savingsCard).getByText('0.0%')).toBeInTheDocument();
    expect(within(savingsCard).getByRole('button', { name: 'About score rate' }).closest('.insurance-asset-rate'))
      .toHaveTextContent('0.25 per sUSD8 per day');
    fireEvent.click(within(savingsCard).getByRole('button', { name: 'Deposit' }));
    fireEvent.click(within(savingsCard).getByRole('button', { name: 'Withdraw' }));
    expect(onSavingsAction.mock.calls).toEqual([['deposit'], ['withdraw']]);
  });

  it('keeps sUSD8 Deposit and Withdraw behind Connect Wallet while disconnected', () => {
    const onSavingsAction = vi.fn();
    render(<USD8Landing wallet={wallet} pools={POOLS} savingsAvailable onSavingsAction={onSavingsAction} />);
    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    fireEvent.click(within(savingsCard).getByRole('button', { name: 'Deposit' }));
    expect(onSavingsAction).not.toHaveBeenCalled();
  });

  it('explains score and pool metrics with question-mark tooltips', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} scoreMaturitySeconds={604_800}
      scoreRatesPerTokenPerDay={{ usd8: '1', savings: '0.1' }} />);

    expect(screen.getByRole('button', { name: 'About total protection score' })).toHaveTextContent('?');
    const scoreRateHelp = screen.getAllByRole('button', { name: 'About score rate' });
    expect(scoreRateHelp).toHaveLength(2);
    expect(scoreRateHelp[0].closest('.insurance-asset-rate')).toHaveTextContent('1 per USD8 per day');
    expect(scoreRateHelp[1].closest('.insurance-asset-rate')).toHaveTextContent('0.1 per sUSD8 per day');
    expect(screen.getByRole('tooltip', {
      name: 'You get 1 score per day for every USD8 you hold. Rewarded every block.',
    })).toBeInTheDocument();
    expect(screen.getByRole('tooltip', {
      name: 'You get 0.1 score per day for every sUSD8 you hold. Rewarded every block.',
    })).toBeInTheDocument();
    expect(screen.getByRole('tooltip', {
      name: 'Your total protection score earned across all holdings. Score updates may be delayed by around 13–19 minutes while Ethereum blocks finalize.',
    })).toBeInTheDocument();
    expect(screen.getByRole('tooltip', { name: /score becomes available to use after 7 days, minus any score already spent on claims/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'About available score' })).toHaveTextContent('?');

    expect(screen.getByRole('button', { name: 'About 30-day APY for wstETH Cover Pool' })).toHaveTextContent('?');
    expect(screen.getByRole('tooltip', { name: /treasury yield[\s\S]*kept small compared with USD8's supply/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'About your earnings in wstETH Cover Pool' })).toHaveTextContent('?');
    expect(screen.getByRole('tooltip', {
      name: 'Earnings are paid in USD8, not wstETH. Earnings are not exposed to claims and can be withdrawn at any time.',
    })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'About how full wstETH Cover Pool is' })).toHaveTextContent('?');
  });

  it('does not say paid in USD8, not USD8 on the USD8 cover pool', () => {
    render(<USD8Landing wallet={wallet} pools={[...POOLS, USD8_POOL]} />);
    expect(screen.getByRole('tooltip', {
      name: 'Earnings are paid in USD8. Earnings are not exposed to claims and can be withdrawn at any time.',
    })).toBeInTheDocument();
    expect(screen.getByRole('tooltip', {
      name: 'Earnings are paid in USD8, not wstETH. Earnings are not exposed to claims and can be withdrawn at any time.',
    })).toBeInTheDocument();
    expect(screen.queryByText(/not USD8/)).toBeNull();
  });
});

describe('Free insurance table', () => {
  it('renders only currently listed tokens and uses exact onchain coverage BPS', () => {
    render(
      <USD8Landing
        wallet={wallet}
        pools={POOLS}
        insuredTokenStates={{
          usd8: { enabled: true, maxCoverageBps: '7550' },
          'test-msloss': { enabled: false, maxCoverageBps: '0' },
        }}
      />,
    );

    const table = screen.getByRole('table', { name: 'Protected tokens' });
    expect(within(table).getByRole('button', { name: 'File claim for usd8' })).toBeInTheDocument();
    expect(within(table).getByText('75.5%')).toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: 'File claim for test-msloss' })).not.toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: 'File claim for curve-scrvusd' })).not.toBeInTheDocument();
  });

  it('retains a delisted active-incident token for claim finalization without inventing coverage', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        insuredTokenStates={{ 'test-msloss': { enabled: false, maxCoverageBps: '0' } }}
        incident={{
          tokenId: 'test-msloss',
          phaseDeadlineMilliseconds: Date.now() + 86_400_000,
          phaseWindowMilliseconds: 86_400_000,
          root: `0x${'11'.repeat(32)}`,
        }}
      />,
    );

    const action = screen.getByRole('button', { name: /for test-msloss$/i });
    expect(action.closest('tr')).toHaveTextContent('—');
  });

  it('fails closed instead of showing static coverage when insurance state is missing', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    const table = screen.getByRole('table', { name: 'Protected tokens' });
    expect(screen.getByRole('button', { name: 'About protected token' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'About max coverage' })).toBeInTheDocument();
    expect(screen.getByText(/asset eligible for a claim after a covered loss incident/i)).toBeInTheDocument();
    expect(within(table).queryAllByText('80%')).toHaveLength(0);
    expect(within(table).queryByRole('button', { name: /file claim for/i })).not.toBeInTheDocument();
    expect(screen.getByText(/current onchain maximum reimbursement for each listed token/i)).toBeInTheDocument();
    expect(screen.getByText(/actual payout depends on the user's protection score and cover pool limits/i)).toBeInTheDocument();
  });

  it('uses the insured-token sUSD8 artwork for the savings vault card', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(savingsCard.querySelector('img')).toHaveAttribute('src', sUsd8Logo);
  });

  it('shows the connected wallet savings balance and Morpho APY on the savings card', () => {
    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        balances={{ savings: '42.5', savingsAssets: '45.25' }}
        savingsVault={{ balance: '$76.94M', apy: '3.24%' }}
      />,
    );

    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(within(savingsCard).getByText('Your Balance (USD8)')).toBeInTheDocument();
    expect(within(savingsCard).getByText('45')).toBeInTheDocument();
    expect(within(savingsCard).queryByText('42.5')).not.toBeInTheDocument();
    expect(within(savingsCard).queryByText('$76.94M')).not.toBeInTheDocument();
    expect(within(savingsCard).queryByText(/USDC/)).not.toBeInTheDocument();
    expect(within(savingsCard).getByText('3.24%')).toBeInTheDocument();
    expect(within(savingsCard).getByRole('button', { name: 'Coming Soon' })).toBeInTheDocument();
    expect(within(savingsCard).queryByRole('link')).not.toBeInTheDocument();
    expect(within(savingsCard).queryByText('Go to Morpho')).not.toBeInTheDocument();
    expect(within(savingsCard).queryByRole('button', { name: 'Deposit' })).not.toBeInTheDocument();
    expect(within(savingsCard).queryByRole('button', { name: 'Withdraw' })).not.toBeInTheDocument();
  });

  it('scrolls to the cover pools when opened from a /#cover-pools link', () => {
    const scrollIntoView = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    window.history.replaceState({}, '', '/#cover-pools');
    try {
      render(<USD8Landing wallet={wallet} pools={POOLS} />);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.contexts[0]).toHaveAttribute('id', 'cover-pools');
    } finally {
      window.history.replaceState({}, '', '/');
      Element.prototype.scrollIntoView = original;
    }
  });

  it('spins on the cover pool APY while its read is pending and shows a static dash only after it fails', () => {
    const pending = POOLS.map(pool => ({ ...pool, tvl: '$1000', apy: null, apy7d: null, apyPending: true }));
    const { rerender } = render(<USD8Landing wallet={wallet} pools={pending} poolLoading={false} />);
    const poolCard = screen.getByRole('region', { name: 'wstETH Cover Pool' });
    expect(within(poolCard).getByRole('status', { name: 'Loading pool data' })).toBeInTheDocument();
    expect(within(poolCard).queryByText('—')).not.toBeInTheDocument();
    rerender(<USD8Landing wallet={wallet} pools={pending.map(pool => ({ ...pool, apyPending: false }))} poolLoading={false} />);
    expect(within(poolCard).queryByRole('status', { name: 'Loading pool data' })).not.toBeInTheDocument();
    expect(within(poolCard).getByText('—')).toBeInTheDocument();
  });

  it('uses spinning icons instead of temporary dashes for APY and pool metrics', () => {
    render(
      <USD8Landing
        wallet={wallet}
        pools={POOLS}
        savingsVault={{ apy: '—' }}
      />,
    );

    const poolCard = screen.getByRole('region', { name: 'wstETH Cover Pool' });
    const savingsCard = screen.getByRole('heading', { name: 'USD8 Protected Savings (sUSD8)' }).closest('article');
    expect(within(poolCard).getAllByRole('status', { name: 'Loading pool data' })).toHaveLength(2);
    expect(within(savingsCard).getByRole('status', { name: 'Loading APY' })).toBeInTheDocument();
    expect(within(poolCard).queryByText('—')).not.toBeInTheDocument();
    expect(within(savingsCard).queryByText('—')).not.toBeInTheDocument();
  });

  it('reuses the insured-token rows without exposing contract addresses', () => {
    render(
      <USD8Landing
        wallet={wallet}
        pools={POOLS}
        insuredTokenStates={{ usd8: { enabled: true, maxCoverageBps: '8000' } }}
      />,
    );

    const table = screen.getByRole('table', { name: 'Protected tokens' });
    expect(within(table).getByText('Max Coverage')).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'Claim' })).toBeInTheDocument();
    expect(within(table).getAllByRole('button', { name: /file claim/i }).length).toBeGreaterThan(0);
    expect(within(table).queryByText('Address')).not.toBeInTheDocument();
    expect(within(table).queryByText(/0x[a-f0-9]{40}/i)).not.toBeInTheDocument();
  });

  it('shows the active token claim phase and live days remaining on its action', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-15T00:00:00Z'));
    const now = Date.now();

    render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        incident={{
          tokenId: 'test-msloss',
          phaseDeadlineMilliseconds: now + (2 * 24 + 23) * 60 * 60 * 1_000,
          phaseWindowMilliseconds: 3 * 24 * 60 * 60 * 1_000,
          root: `0x${'00'.repeat(32)}`,
        }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Claim Open (2d 23h left) for test-msloss' }))
      .toHaveTextContent('Claim Open (2d 23h left)');
    expect(screen.queryByRole('button', { name: /file claim for/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Claim Open (2d 23h left) for test-msloss' }))
      .toHaveClass('dashboard-table-action-button--claim-status');
  });

  it('shows minutes rather than zero hours for accelerated incident phases', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-15T00:00:00Z'));
    render(<USD8Landing wallet={{ ...wallet, connected: true }} pools={POOLS}
      incident={{ tokenId: 'test-msloss', phaseWindowMilliseconds: 660_000,
        phaseDeadlineMilliseconds: Date.now() + 660_000, root: `0x${'00'.repeat(32)}` }} />);
    expect(screen.getByRole('button', { name: 'Claim Open (11m left) for test-msloss' })).toBeInTheDocument();
  });

  it('moves the active token action through settlement and payout phases', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-15T00:00:00Z'));
    const now = Date.now();
    const common = {
      tokenId: 'test-msloss',
      phaseWindowMilliseconds: 3 * 24 * 60 * 60 * 1_000,
    };
    const { rerender } = render(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        incident={{
          ...common,
          phaseDeadlineMilliseconds: now - 24 * 60 * 60 * 1_000,
          root: `0x${'00'.repeat(32)}`,
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Settle Claims (2d 0h left) for test-msloss' })).toBeInTheDocument();

    rerender(
      <USD8Landing
        wallet={{ ...wallet, connected: true }}
        pools={POOLS}
        incident={{
          ...common,
          phaseDeadlineMilliseconds: now - 24 * 60 * 60 * 1_000,
          root: `0x${'11'.repeat(32)}`,
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Finalize Payout (2d 0h left) for test-msloss' })).toBeInTheDocument();
  });

  it('omits Lido stETH from the insured-token list', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);

    const table = screen.getByRole('table', { name: 'Protected tokens' });
    expect(within(table).queryByText('Lido stETH')).not.toBeInTheDocument();
  });
});

describe('cover pool APY window', () => {
  const WEEK = 7 * 86_400;
  const renderPool = extra => render(<USD8Landing wallet={wallet} scoreStatus="ready"
    pools={[{ ...POOLS[0], apy: '10.0%', apyWindowSeconds: 30 * 86_400, apy7d: '14.0%', apy7dWindowSeconds: WEEK, ...extra }]} />);

  it('defaults to 7D and lets the user switch windows', () => {
    renderPool();
    expect(screen.getByRole('group', { name: 'APY window for wstETH Cover Pool' })).toHaveTextContent('7D 30D APY');
    expect(screen.getByText('14.0%')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '7D' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: '30D' }));
    expect(screen.getByRole('button', { name: '7D' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('10.0%')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '30D' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'About 30-day APY for wstETH Cover Pool' })).toBeInTheDocument();
  });

  it('defaults to 7D even when the 30D figure is higher', () => {
    const { unmount } = renderPool({ apy7d: '8.0%' });
    expect(screen.getByRole('button', { name: '7D' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('8.0%')).toBeInTheDocument();
    unmount();
    renderPool({ apy7d: '10.0%' });
    expect(screen.getByRole('button', { name: '7D' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers the switch for a young pool', () => {
    renderPool({ apy7dWindowSeconds: 2 * 86_400, apyWindowSeconds: 2 * 86_400 });
    expect(screen.getByRole('button', { name: '7D' })).toBeInTheDocument();
  });

  it('draws a capacity ring after the percentage', () => {
    const { container } = render(<USD8Landing wallet={wallet} pools={[{ ...POOLS[0], capacityPercent: 40 }]} />);
    const cell = container.querySelector('.landing-capacity--value');
    expect(cell.firstChild.textContent).toBe('40%');
    const [filled, total] = cell.querySelector('.percent-ring-arc').getAttribute('stroke-dasharray').split(' ').map(Number);
    expect(filled / total).toBeCloseTo(0.4, 3);
  });

  it('offers no choice when either figure is unavailable', () => {
    renderPool({ apy7d: null });
    expect(screen.queryByRole('button', { name: '7D' })).toBeNull();
    expect(screen.getByText('30D APY')).toBeInTheDocument();
  });

  it('keeps the system dashboard out of the footer (reachable by URL only)', () => {
    render(<USD8Landing wallet={wallet} pools={POOLS} />);
    const footer = screen.getByRole('navigation', { name: 'Footer' });
    expect(within(footer).queryByRole('link', { name: 'System Dashboard' })).toBeNull();
  });
});
