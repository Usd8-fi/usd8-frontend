import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FileClaimDialog from './FileClaimDialog.jsx';

const appStyles = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

describe('FileClaimDialog', () => {
  it.each([60, 15])('renders a %s-minute phase without day or hour clamps', (minutes) => {
    render(<FileClaimDialog token="sGHO" availableScore="1000" claimStatus={{ id: '1', incident: {
      phaseDeadlineMilliseconds: Date.now() + 10 * 60_000,
      phaseWindowMilliseconds: minutes * 60_000,
      root: `0x${'00'.repeat(32)}`,
    } }} />);
    expect(screen.getByRole('progressbar', { name: 'Claim Open progress' })).toHaveAttribute('aria-valuetext', '10 minutes left');
    expect(screen.getByText(minutes === 60 ? '1-2 hours' : '15-30 minutes')).toBeInTheDocument();
    expect(screen.getByText(minutes === 60 ? '1 hour' : '15 minutes')).toBeInTheDocument();
  });
  it.each(['300', '50400', null])('uses the actual holding block window %s for token and boosters', (blocks) => {
    render(<FileClaimDialog token="sGHO" availableScore="1000" minHoldingRequiredBlocks={blocks} />);
    for (const label of ['About protected token amount', 'About boosters to escrow']) {
      fireEvent.pointerEnter(screen.getByRole('button', { name: label }).closest('.dashboard-help'));
      const tooltip = screen.getAllByRole('tooltip').find(node => node.classList.contains('dashboard-help-tooltip--visible'));
      expect(tooltip).toHaveTextContent(blocks ? `${Number(blocks).toLocaleString('en-US')} blocks` : 'Holding window unavailable');
      expect(tooltip).not.toHaveTextContent('7 days');
      fireEvent.pointerLeave(screen.getByRole('button', { name: label }).closest('.dashboard-help'));
    }
  });
  it('uses the input-row gap above every popup final action', () => {
    expect(appStyles).toMatch(/\.usd8-dialog-submit-row \{[^}]*margin-top: 72px;/);
    expect(appStyles).toMatch(/\.usd8-dialog-submit-row--withdraw \{[^}]*margin-top: 72px;/);
    expect(appStyles).toMatch(/\.file-claim-submit-row \{[^}]*margin-top: 72px;/);
    expect(appStyles).toMatch(/\.claim-status-actions \{[^}]*padding-top: 72px;/);
  });

  it('keeps the modal internally scrollable when the browser is shorter than the form', () => {
    expect(appStyles).toMatch(/\.file-claim-dialog \{[\s\S]*max-height: calc\(100vh - 56px\);[\s\S]*overflow-y: auto;/);
  });

  it('renders help tooltips outside the scrolling modal so they cannot be clipped', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '345' }]}
        availableScore="128600"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'File claim for sGHO' });
    const trigger = screen.getByRole('button', { name: 'About claim bond' });
    fireEvent.pointerEnter(trigger.closest('.dashboard-help'));
    const tooltip = screen.getByRole('tooltip', {
      name: 'A 10 USD8 anti-spam bond is required to file. It will not be returned if you are not eligible for a claim.',
    });

    expect(dialog).not.toContainElement(tooltip);
    expect(tooltip).toHaveClass('dashboard-help-tooltip--floating', 'dashboard-help-tooltip--visible');
    expect(appStyles).toMatch(/\.dashboard-help-tooltip--floating \{[\s\S]*position: fixed;[\s\S]*z-index: 2000;/);
  });

  it('locks the claim to the token chosen from the insured-token table', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[
          { id: 'usd8', symbol: 'USD8', balance: '12.456789', iconSrc: '/usd8.svg' },
          { id: 'aave-sgho', symbol: 'sGHO', balance: '345.123456', iconSrc: '/sgho.svg' },
        ]}
        availableScore="128600"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const title = screen.getByRole('heading', { name: 'File a Claim' });
    expect(within(title).getByRole('img', { name: 'sGHO' })).toHaveAttribute('src', '/sgho.svg');
    expect(screen.queryByRole('combobox', { name: 'Protected token' })).not.toBeInTheDocument();
    expect(screen.getByText('sGHO Amount')).toBeInTheDocument();
    expect(screen.getByLabelText('Protected sGHO amount')).toHaveValue('345.123456');
    expect(screen.queryByRole('button', { name: /Use full sGHO balance/ })).not.toBeInTheDocument();
    // Loss size is a personal cap, not a share of anything, so no percentage is offered.
    expect(screen.getByText(/345.12 available/).closest('small')).toHaveTextContent(
      '345.12 available.',
    );
    expect(screen.getByText(/345.12 available/).closest('small'))
      .not.toHaveTextContent('of all token claims');
  });

  it('explains the price-drop requirement below the claim title', () => {
    render(
      <FileClaimDialog
        token="test-msloss"
        insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '500' }]}
        availableScore="128600"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const title = screen.getByRole('heading', { name: 'File a Claim' });
    const learnMore = screen.getByRole('link', { name: 'Learn More' });
    const requirement = learnMore.closest('.file-claim-requirement');
    expect(requirement).toHaveTextContent(
      'msLOSS must lose more than 20% of its value against its underlying, '
      + 'measured between its TWAP price immediately before and after the drop. Learn More.',
    );
    expect(learnMore).toHaveAttribute('href', './docs/defi-insurance.html');
    expect(title.nextElementSibling).toBe(requirement);
    expect(requirement).toHaveClass('file-claim-requirement');
    expect(appStyles).toMatch(/\.file-claim-requirement \{[^}]*margin: 24px 0 0;[^}]*color: #fff;[^}]*font-weight: 400;/);
  });

  it('uses wide primary inputs and aligned compact secondary fields', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '345', iconSrc: '/sgho.svg' }]}
        availableScore="2344322"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Protected sGHO amount').closest('.file-claim-field')).toHaveClass('file-claim-field--primary');
    expect(screen.getByLabelText('Protection Score to Spend').closest('.file-claim-field')).toHaveClass('file-claim-field--primary');
    expect(screen.getByLabelText('Boosters to Escrow').closest('.file-claim-field')).toHaveClass('file-claim-field--compact');
    expect(appStyles).toMatch(/\.file-claim-form-grid \{[\s\S]*grid-template-columns: 350px minmax\(160px, 1fr\);[\s\S]*column-gap: 64px;/);
    expect(appStyles).toMatch(/\.file-claim-field--primary input \{\s*width: 282px;/);
    expect(appStyles).toMatch(/\.file-claim-field--compact input \{\s*width: 160px;/);
    expect(appStyles).toMatch(/\.file-claim-title img \{[\s\S]*width: 34px;[\s\S]*height: 34px;/);
  });

  it('defaults claim inputs to their maximums without available-value links', () => {
    const onSubmit = vi.fn();
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '345' }]}
        availableScore="2344322"
        availableBoosters="12"
        claimTotals={{ insuredTokenAmount: '9655', scoreCommitted: '91428558' }}
        claimBond="10 USD8"
        claimBondAvailable="12.456789"
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    for (const label of [
      'About protected token amount',
      'About claim bond',
      'About protection score to spend',
      'About boosters to escrow',
    ]) {
      expect(screen.getByRole('button', { name: label })).toHaveTextContent('?');
    }
    expect(screen.getByRole('tooltip', {
      name: /Boosters must meet the same pre-incident holding requirement as the protected token/,
    })).toBeInTheDocument();

    expect(screen.getByLabelText('Protection Score to Spend')).toHaveValue('2344322');
    expect(screen.getByLabelText('Boosters to Escrow')).toHaveValue(12);
    const claimBondField = screen.getByText('Claim Bond').closest('.file-claim-field');
    const claimBondAvailable = claimBondField.querySelector('small');
    expect(claimBondAvailable).toHaveTextContent('12.45 available');
    expect(within(claimBondAvailable).queryByRole('button')).not.toBeInTheDocument();
    expect(appStyles).toMatch(/\.file-claim-form-grid \{[^}]*grid-template-columns: 350px minmax\(160px, 1fr\);/);
    expect(appStyles).toMatch(/\.file-claim-field--bond small \{[^}]*white-space: nowrap;/);
    expect(appStyles).toContain('.file-claim-field--primary input');
    expect(appStyles).toContain('width: 282px;');
    expect(screen.queryByRole('button', { name: /Use full sGHO balance/ })).not.toBeInTheDocument();
    expect(screen.getByText(/345.00 available/).closest('small')).toHaveTextContent(
      '345.00 available.',
    );
    expect(screen.queryByRole('button', { name: /Use full protection score/ })).not.toBeInTheDocument();
    expect(screen.getByText(/2344322.00 available/).closest('small')).toHaveTextContent(
      '2344322.00 available',
    );
    expect(screen.queryByRole('button', { name: /Use all boosters/ })).not.toBeInTheDocument();
    expect(screen.getByText('12.00 available')).toBeInTheDocument();

    expect(screen.queryByRole('combobox', { name: 'Approximate incident age' })).not.toBeInTheDocument();

    fireEvent.submit(screen.getByRole('button', { name: 'File Claim' }).closest('form'));
    expect(onSubmit).toHaveBeenCalledWith({
      token: 'aave-sgho',
      amount: '345',
      scoreToSpend: '2344322',
      boosterAmount: '12',
    });
    expect(screen.getByText('10 USD8')).toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('truncates insurance-score inputs to two decimal places', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '345' }]}
        availableScore="131239.805234839977557855"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const score = screen.getByLabelText('Protection Score to Spend');
    expect(score).toHaveAttribute('type', 'text');
    expect(score).toHaveValue('131239.80');
    fireEvent.change(score, { target: { value: '131239.8999' } });
    expect(score).toHaveValue('131239.89');
    fireEvent.change(score, { target: { value: '131 239.8999' } });
    expect(score).toHaveValue('131239.89');
  });

  it('reads spaces and thousands commas in claim inputs and refuses to guess 1,000', () => {
    const onSubmit = vi.fn();
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '5000' }]}
        availableScore="200000"
        availableBoosters="0"
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    const amount = screen.getByLabelText('Protected sGHO amount');
    const score = screen.getByLabelText('Protection Score to Spend');
    const submit = screen.getByRole('button', { name: 'File Claim' });
    fireEvent.change(amount, { target: { value: '1,000' } });
    expect(amount).toHaveValue('1,000');
    fireEvent.click(submit);
    expect(document.getElementById(submit.getAttribute('aria-describedby')))
      .toHaveTextContent('Unclear amount. Type 1000 or 1.000.');
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(amount, { target: { value: '1 000,5' } });
    fireEvent.change(score, { target: { value: '131,239.8999' } });
    expect(score).toHaveValue('131,239.8999');
    fireEvent.submit(submit.closest('form'));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ amount: '1000.5', scoreToSpend: '131239.89' }));
  });

  it('explains that an ineligible claimant loses the anti-spam claim bond', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        availableScore="1"
        claimBond="10 USD8"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole('tooltip', {
      name: 'A 10 USD8 anti-spam bond is required to file. It will not be returned if you are not eligible for a claim.',
    })).toBeInTheDocument();
  });

  it('explains missing required fields on the file-claim button', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '1' }]}
        availableScore="128600"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const submit = screen.getByRole('button', { name: 'File Claim' });
    fireEvent.change(screen.getByLabelText('Protected sGHO amount'), { target: { value: '' } });
    expect(screen.getByLabelText('Protected sGHO amount')).toHaveValue('');
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    expect(document.getElementById(submit.getAttribute('aria-describedby')))
      .toHaveTextContent('Enter the sGHO amount you want to claim for.');

    fireEvent.change(screen.getByLabelText('Protected sGHO amount'), { target: { value: '1' } });
    expect(document.getElementById(submit.getAttribute('aria-describedby'))).toBeNull();
  });

  it('prevents claiming more insured tokens than the wallet balance', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '345.123456789' }]}
        availableScore="128600"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Protected sGHO amount'), { target: { value: '345.1234567891' } });
    const submit = screen.getByRole('button', { name: 'File Claim' });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    expect(document.getElementById(submit.getAttribute('aria-describedby')))
      .toHaveTextContent('The sGHO amount exceeds your available balance.');
  });

  it('shows claim submission failures in the shared toast and clears them when the user edits an input', () => {
    const onClearStatus = vi.fn();
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '345' }]}
        availableScore="128600"
        statusMessage="No qualifying 20% price drop was detected."
        statusTone="warning"
        onClearStatus={onClearStatus}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const submit = screen.getByRole('button', { name: 'File Claim' });
    const warning = screen.getByRole('alert');
    expect(submit.closest('.file-claim-submit-row')).not.toContainElement(warning);
    expect(warning).toHaveTextContent('No qualifying 20% price drop was detected.');
    expect(warning).toHaveClass('wallet-notice');

    fireEvent.change(screen.getByLabelText('Protected sGHO amount'), { target: { value: '2' } });
    expect(onClearStatus).toHaveBeenCalledOnce();
  });

  it('shows a spinner while the TEE verifies the price drop', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '345' }]}
        availableScore="128600"
        statusMessage="Verifying incident in the TEE. First claim may take several minutes."
        statusTone="loading"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const status = screen.getByLabelText('Claim submission status');
    expect(status).toHaveTextContent('Verifying incident in the TEE. First claim may take several minutes.');
    expect(status.querySelector('.usd8-spinner')).toBeInTheDocument();
  });

  it('does not ask for incident timing when joining an already-open incident', () => {
    const onSubmit = vi.fn();
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '345' }]}
        availableScore="128600"
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.queryByRole('combobox', { name: 'Approximate incident age' })).not.toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Protected sGHO amount'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'File Claim' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.not.objectContaining({ incidentAgeHours: expect.anything() }));
  });

  it('keeps score entry visually active and validates no available score on submit', () => {
    render(
      <FileClaimDialog
        token="aave-sgho"
        availableScore="0"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const scoreInput = screen.getByLabelText('Protection Score to Spend');
    expect(scoreInput).toBeEnabled();
    fireEvent.change(scoreInput, { target: { value: '12' } });
    expect(scoreInput).toHaveValue('12');
    expect(screen.queryByRole('button', { name: /Use full protection score/ })).not.toBeInTheDocument();
    expect(scoreInput.closest('.file-claim-field').querySelector('small')).toHaveTextContent('0 available');
    expect(screen.queryByText('No available protection score to spend.')).not.toBeInTheDocument();
    expect(appStyles).not.toMatch(/\.file-claim-field input:disabled/);
    const submit = screen.getByRole('button', { name: 'File Claim' });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    expect(screen.getByRole('alert')).toHaveTextContent('You do not have any available protection score to spend.');
  });

  it('shows the active claim amounts, lifecycle, and cancellation action', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-02T00:00:00Z'));
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    const onClose = vi.fn();
    render(
      <FileClaimDialog
        token="aave-sgho"
        insuredTokens={[{ id: 'aave-sgho', symbol: 'sGHO', balance: '400' }]}
        availableScore="128600"
        boosterBoostBps={100}
        claimStatus={{
          id: '42',
          stage: 'Claim Open',
          stageIndex: 0,
          daysLeft: 2,
          cancellable: true,
          insuredTokenAmount: '345',
          bondAmount: '10',
          scoreToSpend: '2344322',
          insuredTokenClaimPercentage: '3.4%',
          scoreCommitmentPercentage: '2.5%',
          boosterAmount: '2',
          phaseWindowDays: 3,
          incident: {
            phaseDeadlineMilliseconds: Date.now() + (2 * 24 + 23) * 60 * 60 * 1_000,
            phaseWindowMilliseconds: 3 * 86_400_000,
            root: `0x${'00'.repeat(32)}`,
          },
        }}
        onClose={onClose}
        onCancel={onCancel}
        onSubmit={onSubmit}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Claim Status for sGHO' });
    expect(appStyles).not.toMatch(/\.file-claim-dialog--status\s*\{/);
    expect(appStyles).toMatch(/\.file-claim-status \{[\s\S]*?margin-top: 76px;/);
    expect(appStyles).toMatch(/\.claim-status-metrics \{[\s\S]*?grid-template-columns: 320px 180px;[\s\S]*?column-gap: 48px;[\s\S]*?row-gap: 72px;/);
    expect(appStyles).toMatch(/\.claim-status-metrics div \{[\s\S]*?gap: 18px;/);
    expect(appStyles).toMatch(/\.claim-status-metrics strong \{[\s\S]*?font: inherit;[\s\S]*?font-size: var\(--font-large\);/);
    expect(appStyles).toMatch(/\.claim-status-step strong \{[\s\S]*?font: inherit;/);
    expect(appStyles).toMatch(/\.claim-status-step-bar \{[\s\S]*?height: 3px;/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close claim status' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(within(dialog).getByRole('heading', { name: 'Your Claim Status' })).toBeInTheDocument();
    expect(within(dialog).getByText('Protected Token Escrowed')).toBeInTheDocument();
    expect(within(dialog).getByText('345 sGHO')).toBeInTheDocument();
    expect(within(dialog).getByText('Claim Bond Escrowed')).toBeInTheDocument();
    expect(within(dialog).getByText('10 USD8')).toBeInTheDocument();
    expect(within(dialog).getByText('Protection Score to Spend')).toBeInTheDocument();
    expect(within(dialog).getByText('2344322')).toBeInTheDocument();
    expect(within(dialog).getByText(
      'Effective protection score after boosters 2391208.44, 3% of all score committed',
    )).toHaveClass('claim-status-score-summary');
    expect(appStyles).toMatch(/\.claim-status-score-summary \{[\s\S]*?max-width: 100%;[\s\S]*?overflow-wrap: anywhere;/);
    expect(appStyles).not.toMatch(/\.claim-status-score-summary \{[^}]*white-space: nowrap;/);
    expect(within(dialog).getByText('Boosters Escrowed')).toBeInTheDocument();
    expect(within(dialog).getByText('2')).toBeInTheDocument();
    expect(within(dialog).getByText('Status - waiting for others to join in the claim.')).toBeInTheDocument();
    expect(within(dialog).getByText('Claim Open')).toBeInTheDocument();
    expect(within(dialog).getByText('Settle')).toBeInTheDocument();
    expect(within(dialog).getByText('Payout')).toBeInTheDocument();
    expect(within(dialog).getByText('2 days 23 hours left')).toBeInTheDocument();
    expect(within(dialog).getByText('3 days')).toBeInTheDocument();
    expect(within(dialog).getByText('3-6 days')).toBeInTheDocument();
    const progress = within(dialog).getByRole('progressbar', { name: 'Claim Open progress' });
    expect(progress).toHaveAttribute('aria-valuenow', '1');
    act(() => vi.advanceTimersByTime(86_400_000));
    expect(progress).toHaveAttribute('aria-valuenow', '34');
    expect(within(dialog).getByText('1 day 23 hours left')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel Claim' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('offers settlement to an account with no claim once filing has closed', () => {
    const onSettle = vi.fn();
    const onSubmit = vi.fn();
    render(<FileClaimDialog
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '400' }]}
      availableScore="128600"
      incident={{
        phaseDeadlineMilliseconds: Date.now() - 1_000,
        phaseWindowMilliseconds: 86_400_000,
        root: `0x${'00'.repeat(32)}`,
      }}
      onClose={vi.fn()}
      onSettle={onSettle}
      onSubmit={onSubmit}
    />);

    expect(screen.getByRole('heading', { name: 'Incident Status' })).toBeInTheDocument();
    expect(screen.getByText('Status - waiting for settlement, anyone can settle.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Protected msLOSS amount')).not.toBeInTheDocument();
    expect(screen.queryByText('Claim Bond')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Settle All Claims' }));
    expect(onSettle).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['claim-open', 1, `0x${'00'.repeat(32)}`, 'Status - waiting for others to join in the claim.'],
    ['settlement-open', -1, `0x${'00'.repeat(32)}`, 'Status - waiting for settlement'],
    ['settlement-expired', -2, `0x${'00'.repeat(32)}`, 'Status - settlement window closed, please withdraw your escrow.'],
    ['settlement-pending', 1, `0x${'11'.repeat(32)}`, 'Status - settled, window open for potential disputes'],
    ['payout-open', -1, `0x${'11'.repeat(32)}`, 'Status - Payout window open, please finalize ASAP.'],
    ['payout-expired', -2, `0x${'11'.repeat(32)}`, 'Status - Payout window closed, please withdraw your escrow.'],
  ])('describes the %s lifecycle stage beside Status', (_state, deadlineOffset, root, expected) => {
    const phaseWindowMilliseconds = 3_600_000;
    render(<FileClaimDialog
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '400' }]}
      availableScore="1"
      claimStatus={{
        id: '42', insuredTokenAmount: '345', bondAmount: '10', scoreToSpend: '100',
        scoreCommitmentPercentage: '100%', boosterAmount: '0',
        incident: {
          phaseDeadlineMilliseconds: Date.now() + deadlineOffset * phaseWindowMilliseconds,
          phaseWindowMilliseconds,
          root,
        },
      }}
      onClose={vi.fn()}
    />);

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it('still shows the filing form to an account with no claim while filing is open', () => {
    render(<FileClaimDialog
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '400' }]}
      availableScore="128600"
      incident={{
        phaseDeadlineMilliseconds: Date.now() + 86_400_000,
        phaseWindowMilliseconds: 86_400_000,
        root: `0x${'00'.repeat(32)}`,
      }}
      onClose={vi.fn()}
      onSettle={vi.fn()}
      onSubmit={vi.fn()}
    />);

    expect(screen.getByRole('heading', { name: 'File a Claim' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Settle All Claims' })).not.toBeInTheDocument();
  });

  it.each([
    ['settlement-open', 'Settle All Claims', 'onSettle'],
    ['settlement-expired', 'Return Tokens', 'onReturnTokens'],
    ['payout-open', 'Accept Payout', 'onAcceptPayout'],
    ['payout-expired', 'Cancel Payout and Return Tokens', 'onCancelPayout'],
  ])('renders the correct %s transaction action, disabled while one is pending', (state, label, callbackName) => {
    const callbacks = {
      onSettle: vi.fn(),
      onReturnTokens: vi.fn(),
      onAcceptPayout: vi.fn(),
      onCancelPayout: vi.fn(),
    };
    const root = state.startsWith('payout') ? `0x${'11'.repeat(32)}` : `0x${'00'.repeat(32)}`;
    const deadline = Date.now() - 1_000;
    const phaseWindow = state.endsWith('expired') ? 1 : 86_400_000;
    const dialog = (actionPending) => (<FileClaimDialog
      actionPending={actionPending}
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '400' }]}
      availableScore="1"
      claimStatus={{
        id: '42', insuredTokenAmount: '345', bondAmount: '10', scoreToSpend: '2344322',
        insuredTokenClaimPercentage: '3%', scoreCommitmentPercentage: '2%', boosterAmount: '2',
        payoutUsd: '$2,003.10', payoutVsLoss: '76%', payoutDetails: [{ amount: '1.2', symbol: 'wstETH', usd: '$1,233.20' }],
        incident: { phaseDeadlineMilliseconds: deadline, phaseWindowMilliseconds: phaseWindow, root },
      }}
      onClose={vi.fn()}
      {...callbacks}
    />);
    const { rerender } = render(dialog(true));
    expect(screen.getByRole('button', { name: label })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(callbacks[callbackName]).not.toHaveBeenCalled();
    rerender(dialog(false));
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(callbacks[callbackName]).toHaveBeenCalledOnce();
    if (state === 'payout-open') {
      expect(screen.getByText('Total Payout USD Value')).toBeInTheDocument();
      expect(screen.getByText('$2,003.10')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel Payout and Return Tokens' })).toBeInTheDocument();
    }
    // finalizeClaim rejects acceptance past phaseDeadline + phaseWindow.
    if (state !== 'payout-open') {
      expect(screen.queryByRole('button', { name: 'Accept Payout' })).toBeNull();
    }
  });

  it.each([
    [true, 'Will be fully refunded'],
    [false, 'Will not be refunded: conditions not met'],
  ])('tells the claimant whether the bond is refunded (eligible=%s)', (payoutEligible, text) => {
    render(<FileClaimDialog
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '400' }]}
      availableScore="1"
      claimStatus={{
        id: '42', insuredTokenAmount: '345', bondAmount: '10', scoreToSpend: '2344322',
        insuredTokenClaimPercentage: '3%', scoreCommitmentPercentage: '2%', boosterAmount: '0',
        payoutEligible, payoutUsd: '$2,003.10', payoutVsLoss: '76%', payoutDetails: [],
        incident: { phaseDeadlineMilliseconds: Date.now() - 1_000, phaseWindowMilliseconds: 86_400_000, root: `0x${'11'.repeat(32)}` },
      }}
      onClose={vi.fn()}
    />);
    expect(screen.getByText('Claim Bond Escrowed').parentElement).toHaveTextContent(text);
  });

  it('describes eligible escrowed boosters as taken into account', () => {
    render(<FileClaimDialog
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '400' }]}
      availableScore="1"
      claimStatus={{
        id: '42', insuredTokenAmount: '200', bondAmount: '10', scoreToSpend: '2000',
        scoreCommitmentPercentage: '31.7%', boosterAmount: '5', boostersToBurn: '5',
        payoutUsd: '$6,401.87', payoutVsLoss: '2.3%', payoutDetails: [],
        incident: {
          phaseDeadlineMilliseconds: Date.now() - 1_000,
          phaseWindowMilliseconds: 86_400_000,
          root: `0x${'11'.repeat(32)}`,
        },
      }}
      onClose={vi.fn()}
    />);

    const dialog = screen.getByRole('dialog', { name: 'Claim Status for msLOSS' });
    expect(within(dialog).getByText('5 taken into account')).toBeInTheDocument();
    expect(within(dialog).queryByText('5 can be used')).toBeNull();
  });

  it('renders finished stages as complete with no time remaining', () => {
    const phaseWindow = 3_600_000;
    // Settlement never produced a root and both windows have elapsed.
    const deadline = Date.now() - 8 * 86_400_000;
    render(<FileClaimDialog
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '3500' }]}
      availableScore="257.56"
      claimStatus={{
        id: '1', insuredTokenAmount: '1500', bondAmount: '10', scoreToSpend: '257.56',
        insuredTokenClaimPercentage: '100%', scoreCommitmentPercentage: '100%', boosterAmount: '0',
        phaseWindowDays: 1,
        incident: {
          phaseDeadlineMilliseconds: deadline,
          phaseWindowMilliseconds: phaseWindow,
          root: `0x${'00'.repeat(32)}`,
        },
      }}
      onClose={vi.fn()}
      onReturnTokens={vi.fn()}
    />);

    const dialog = screen.getByRole('dialog', { name: 'Claim Status for msLOSS' });
    expect(within(dialog).getByText('257.56')).toBeInTheDocument();
    expect(within(dialog).getByText('100% of all score committed')).toBeInTheDocument();
    expect(within(dialog).queryByText(/Effective protection score after boosters/)).not.toBeInTheDocument();

    // "Claim Closed" is behind the active stage: filled bar, nothing left to wait for.
    const closed = within(dialog).getByRole('progressbar', { name: 'Claim Closed progress' });
    expect(closed).toHaveAttribute('aria-valuenow', '100');
    expect(closed.parentElement).toHaveClass('claim-status-step--complete');
    expect(within(dialog).getByText('0 days 0 hours left')).toBeInTheDocument();
    expect(within(dialog).getByText('0 minutes left')).toBeInTheDocument();
    // The future payout stage keeps its nominal duration and stays unfilled.
    expect(within(dialog).getByText('1 hour')).toBeInTheDocument();
    expect(within(dialog).queryByRole('progressbar', { name: 'Payout progress' })).toBeNull();
    expect(appStyles).toMatch(/\.claim-status-step--complete \.claim-status-step-bar/);
  });

  it('simulates the payout under File Claim from the live pools and claims', async () => {
    vi.useRealTimers();
    const loadEstimateInputs = vi.fn(() => Promise.resolve({
      tokenUsdWad: 10n ** 18n, insuredDecimals: 18, payoutBps: 5000, feeShareBps: 2000,
    }));
    render(
      <FileClaimDialog
        token="test-msloss"
        insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '5000', address: '0x00000000000000000000000000000000000000aa', maxCoverageBps: '8000' }]}
        availableScore="1000"
        availableBoosters="5"
        boosterBoostBps={100}
        claimTotals={{ scoreCommitted: '9450', claimerScores: ['6000', '3450'] }}
        claimPools={[{ id: 'usd8-pool', symbol: 'USD8', asset: '0x00000000000000000000000000000000000000bb', balance: 10_000n * 10n ** 18n, price: 100_000_000n, priceDecimals: 8, assetDecimals: 18 }]}
        referenceBlock="123"
        loadEstimateInputs={loadEstimateInputs}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole('status', { name: 'Loading payout estimate' })).toBeInTheDocument();
    // Pools $10,000 x 50% payout x 80% after fee = $4,000 budget; boosted score
    // 1000 x 1.05 = 1050 of 10,500 total = 10% -> $400, under the 80% loss cap.
    expect(await screen.findByText('$400.00')).toBeInTheDocument();
    expect(screen.getByText('$400.00').parentElement).toHaveTextContent('Total Value $400.00');
    expect(screen.getByText('400 USD8')).toBeInTheDocument();
    expect(screen.getByText(/Simulation based on the current cover pools and claims/)).toBeInTheDocument();
    // Pie legend: 1000 x 1.05 boosted = 1050 of 10,500.
    expect(screen.getByText('You: 1050 (10%)')).toBeInTheDocument();
    expect(screen.getByText('2 other claimers: 9450 (90%)')).toBeInTheDocument();
    expect(loadEstimateInputs).toHaveBeenCalledWith(expect.objectContaining({
      insuredToken: '0x00000000000000000000000000000000000000aa', referenceBlock: '123',
    }));

    // Less claimed value: the 80% loss cap now binds (100 x 80% = $80).
    fireEvent.change(screen.getByRole('textbox', { name: 'Protection Score to Spend' }), { target: { value: '450' } });
    // 450 x 1.05 = 472.5 of 9,922.5 -> the pie follows the typed score.
    expect(screen.getByText('You: 472.5 (4.8%)')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: 'Protection Score to Spend' }), { target: { value: '1000' } });
    fireEvent.change(screen.getByLabelText(/msLOSS amount/i), { target: { value: '100' } });
    expect(screen.getByText('$80.00')).toBeInTheDocument();
    expect(screen.getByText('80 USD8')).toBeInTheDocument();
  });

  it('says the estimate is unavailable when prices cannot be read', async () => {
    vi.useRealTimers();
    render(
      <FileClaimDialog
        token="test-msloss"
        insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '5000', address: '0x00000000000000000000000000000000000000aa', maxCoverageBps: '8000' }]}
        availableScore="1000"
        loadEstimateInputs={() => Promise.reject(new Error('offline'))}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    expect(await screen.findByText('Estimate unavailable')).toBeInTheDocument();
    expect(screen.queryByText(/Maximum payout weight/)).toBeNull();
  });

  it('spins for payout figures while the settlement loads, then shows them', () => {
    const incident = {
      phaseDeadlineMilliseconds: Date.now() - 1_000,
      phaseWindowMilliseconds: 3_600_000,
      root: `0x${'11'.repeat(32)}`,
    };
    const base = {
      id: '56', insuredTokenAmount: '1000', bondAmount: '10', scoreToSpend: '2000',
      scoreCommitmentPercentage: '66.6%', boosterAmount: '0', incident,
    };
    const { rerender } = render(<FileClaimDialog
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '4000' }]}
      availableScore="1"
      payoutLoading
      claimStatus={{ ...base, payoutUsd: null, payoutVsLoss: null, payoutDetails: [] }}
      onClose={vi.fn()}
    />);

    // Unknown, not unavailable: never show a dash while the artifact is in flight.
    expect(screen.getByRole('status', { name: 'Loading payout value' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Loading payout comparison' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Loading payout details' })).toBeInTheDocument();
    expect(screen.getByText('Total Payout USD Value').parentElement).not.toHaveTextContent('—');

    rerender(<FileClaimDialog
      token="test-msloss"
      insuredTokens={[{ id: 'test-msloss', symbol: 'msLOSS', balance: '4000' }]}
      availableScore="1"
      claimStatus={{
        ...base,
        payoutUsd: '$663.52',
        payoutVsLoss: '80.0%',
        payoutDetails: [{ amount: '0.0829', symbol: 'wstETH', usd: '' }],
      }}
      onClose={vi.fn()}
    />);

    expect(screen.queryByRole('status', { name: 'Loading payout value' })).toBeNull();
    expect(screen.getByText('$663.52')).toBeInTheDocument();
    expect(screen.getByText('80.0%')).toBeInTheDocument();
  });
});
