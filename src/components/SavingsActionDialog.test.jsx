import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SavingsActionDialog, savingsQuote } from './TransactionDialogs.jsx';

const ONE = 10n ** 18n;

function renderDialog(props = {}) {
  const onSubmit = vi.fn();
  const onClose = vi.fn();
  render(<SavingsActionDialog mode="deposit" sharePrice={ONE} usd8Balance="10" shareBalance="4"
    onClose={onClose} onSubmit={onSubmit} {...props} />);
  return { onSubmit, onClose };
}

describe('savingsQuote', () => {
  it('converts both ways at the share price and truncates', () => {
    const price = ONE * 3n / 2n; // 1.5 USD8 per sUSD8
    expect(savingsQuote('deposit', '3', price)).toBe('2');
    expect(savingsQuote('withdraw', '2', price)).toBe('3');
    expect(savingsQuote('deposit', '1', price)).toBe('0.666666');
    expect(savingsQuote('deposit', '1', null)).toBeNull();
    expect(savingsQuote('deposit', 'abc', price)).toBeNull();
  });
});

describe('SavingsActionDialog', () => {
  it('deposits USD8 for sUSD8, prefilled with the wallet balance', () => {
    const { onSubmit } = renderDialog();
    expect(screen.getByRole('dialog', { name: 'Deposit to sUSD8' })).toBeInTheDocument();
    expect(screen.getByLabelText('USD8 amount')).toHaveValue('10');
    expect(screen.getByLabelText('sUSD8 output')).toHaveTextContent('10');
    expect(screen.getByText(/^10(\.0+)? available$/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Deposit' }));
    expect(onSubmit).toHaveBeenCalledWith('deposit', '10');
  });

  it('withdraws sUSD8 shares for USD8', () => {
    const { onSubmit } = renderDialog({ mode: 'withdraw', sharePrice: ONE * 2n });
    expect(screen.getByRole('dialog', { name: 'Withdraw from sUSD8' })).toBeInTheDocument();
    expect(screen.getByLabelText('sUSD8 amount')).toHaveValue('4');
    expect(screen.getByLabelText('USD8 output')).toHaveTextContent('8');
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
    expect(onSubmit).toHaveBeenCalledWith('withdraw', '4');
  });

  it('refuses more than the wallet holds and sends nothing', () => {
    const { onSubmit } = renderDialog();
    fireEvent.change(screen.getByLabelText('USD8 amount'), { target: { value: '10.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Deposit' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('The USD8 amount exceeds your available balance.')).toBeInTheDocument();
  });

  it('waits for the share price before submitting', () => {
    const { onSubmit } = renderDialog({ sharePrice: null });
    expect(screen.getByLabelText('sUSD8 output')).toHaveTextContent('—');
    fireEvent.click(screen.getByRole('button', { name: 'Deposit' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('says there is nothing to withdraw with no sUSD8', () => {
    renderDialog({ mode: 'withdraw', shareBalance: '0' });
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
    expect(screen.getByText('You do not have any sUSD8 available to withdraw.')).toBeInTheDocument();
  });

  it('closes only with the close button, not an outside click or Escape', () => {
    const { onClose } = renderDialog();
    fireEvent.mouseDown(document.querySelector('.usd8-dialog-backdrop'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Close deposit to sUSD8' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
