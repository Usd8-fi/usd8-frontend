import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startEdgeGlow } from './edgeGlow.js';

const waves = vi.hoisted(() => []);
vi.mock('distortion-waves', () => ({
  WaveController: class {
    debug = { running: false };
    constructor(frame) { this.frame = frame; waves.push(this); }
    update = vi.fn();
    play = vi.fn(() => { this.debug.running = true; });
    destroy = vi.fn();
  },
}));

let stop;
beforeEach(() => {
  waves.length = 0;
  stop = startEdgeGlow();
  render(
    <>
      <span className="action-button-shell"><button type="button" className="landing-wallet-button">Connect</button></span>
      <button type="button" className="landing-explainer-cover"><span>Watch</span></button>
      <section className="cover-pool-card">
        <button type="button">7D</button>
        <span className="action-button-shell"><button type="button">Deposit</button></span>
        <span className="action-button-shell"><button type="button">Withdraw</button></span>
      </section>
      <div data-testid="shell"><table><tbody><tr><td><button type="button" className="dashboard-action-button">Simulate Claim</button></td></tr></tbody></table></div>
      <div role="dialog">
        <button type="button">×</button>
        <button type="button" className="usd8-dialog-submit">Mint</button>
      </div>
    </>,
  );
});
afterEach(() => stop());

const roll = (name, pointerType = 'mouse') => fireEvent(screen.getByText(name),
  Object.assign(new MouseEvent('pointerover', { bubbles: true }), { pointerType }));
const settle = () => new Promise((resolve) => { setTimeout(resolve, 20); });

it.each([
  ['a popup', 'Mint', () => screen.getByRole('dialog')],
  ['a cover pool', 'Deposit', () => document.querySelector('.cover-pool-card')],
  ['the row of a token', 'Simulate Claim', () => screen.getByTestId('shell')],
  ['the video cover', 'Watch', () => document.querySelector('.landing-explainer-cover')],
  ['a button on its own', 'Connect', () => document.querySelector('.action-button-shell')],
])('lights the edge of %s', async (_, name, host) => {
  roll(name);
  await waitFor(() => expect(waves[0]?.play).toHaveBeenCalledWith({ source: screen.getByText(name).closest('button') }));
  expect(waves[0].frame.parentElement).toBe(host());
  expect(waves[0].update).toHaveBeenCalledWith(expect.objectContaining({ capture: false, waveStyle: expect.objectContaining({ pull: 0, amplitude: 0 }) }));
});

it('plays on every rollover, fading out the glow already on that card', async () => {
  const plays = () => waves.reduce((sum, wave) => sum + wave.play.mock.calls.length, 0);
  const lit = () => [...document.querySelectorAll('.cover-pool-card > .edge-glow:not(.edge-glow-out)')];
  for (const [n, name] of ['Deposit', 'Withdraw', 'Deposit', 'Withdraw', 'Deposit'].entries()) {
    roll(name);
    await waitFor(() => expect(plays()).toBe(n + 1));
    expect(lit()).toHaveLength(1);
  }
  expect(waves).toHaveLength(3);

  roll('Deposit');   // still on the same button
  await settle();
  expect(plays()).toBe(5);
  roll('7D');        // off it and back
  roll('Deposit');
  await waitFor(() => expect(plays()).toBe(6));
});

it('leaves the glow of one card alone when another lights up', async () => {
  roll('Deposit');
  await waitFor(() => expect(waves[0]?.play).toHaveBeenCalledTimes(1));
  roll('Mint');
  await waitFor(() => expect(waves[1]?.play).toHaveBeenCalledTimes(1));
  expect(waves[0].frame.className).toBe('edge-glow');
});

it('leaves out small controls and fingers', async () => {
  roll('7D');
  roll('×');
  roll('Mint', 'touch');
  await settle();
  expect(waves).toHaveLength(0);
});

it('clears up when it stops', async () => {
  roll('Mint');
  await waitFor(() => expect(waves).toHaveLength(1));
  stop();
  expect(waves[0].destroy).toHaveBeenCalled();
  expect(document.querySelector('.edge-glow')).toBeNull();
});
