// Rolling the mouse over an action button lights the edge of what the button belongs to, in
// colour (libraries.dev/waves): its popup, its token's row, its card, or else the button itself.
// The cover of the explainer video is button and card in one.

const BUTTONS = [
  '.action-button-shell > button', '.usd8-dialog-submit', '.dashboard-action-button', '.landing-gold-button',
  '.landing-wallet-button', '.private-beta-button', '.wallet-notice-connect', '.landing-explainer-cover',
].join();
const AROUND = '.wallet-notice, [role="dialog"], tr, .insurance-asset-card, .cover-pool-card, .landing-explainer-cover';

const STYLE = {
  // Off: everything that bends, blurs or pulls, sweeps across or throws sparks.
  pull: 0, inhale: 0, gatherGlow: 0, gatherDots: 0, amplitude: 0, swell: 0, aberration: 0, blur: 0, strength: 0, particleCount: 0, rimPulse: 0,
  // A thin, soft light along the edge.
  rimWidth: 9, rimSoftness: 150, rimUnevenness: 0.5, hairlineOpacity: 0.3,
  // Seconds. It climbs at twice the library's speed, then fades.
  anticipation: 0.1, travel: 1.14, linger: -0.175, rimFade: 2, hairlineLinger: 0.235, hairlineFade: 1.5, particleLife: 0,
};
const STRENGTH = 0.38;
// Yellow swallows the colours: a yellow card needs more of them, and a lone yellow button
// gets a halo, which lies this many pixels around and behind it.
const ON_YELLOW = 0.8;
const HALO = 9;
// So one can fade out while the next lights up.
const MOST = 3;

function createGlow(WaveController) {
  const frame = document.createElement('div');
  frame.className = 'edge-glow';
  frame.setAttribute('aria-hidden', 'true');
  const wave = new WaveController(frame, frame);
  return { frame, wave, around: null };
}

// Lays the frame over an element, inside something that scrolls along with it.
function light({ frame, wave }, around, button) {
  const alone = !around.matches(AROUND);
  const host = around.matches('tr') ? around.closest('table').parentElement : alone ? around.parentElement : around;
  const { left, top, width, height } = around.getBoundingClientRect();
  const more = alone ? HALO : 0;
  frame.classList.remove('edge-glow-out');
  frame.classList.toggle('edge-glow-halo', alone);
  Object.assign(frame.style, {
    left: 0, top: 0, width: `${width + 2 * more}px`, height: `${height + 2 * more}px`, borderRadius: alone ? `${HALO}px` : getComputedStyle(around).borderRadius,
  });
  host.append(frame);
  const start = frame.getBoundingClientRect();
  frame.style.left = `${left - more - start.left}px`;
  frame.style.top = `${top - more - start.top}px`;
  wave.update({
    capture: false,   // without a picture of what is under it, the library draws the colour alone
    waveStyle: {
      ...STYLE,
      ...(alone && { rimUnevenness: 0 }),
      rimStrength: alone ? 1 : around.matches('.cover-pool-card--usd8') ? ON_YELLOW : STRENGTH,
    },
    onFinish: () => frame.remove(),
  });
  wave.play({ source: button });
}

/// Listens on the whole page; returns the function that stops it. The library loads when the
/// mouse first comes near a button, and does nothing under reduced motion.
export function startEdgeGlow() {
  const glows = [];
  let loading;
  let over = null;   // the button under the mouse

  const move = async ({ target, pointerType }) => {
    if (pointerType === 'touch' || !target.closest) return;
    const button = target.closest(BUTTONS);
    if (button || target.closest(AROUND)) loading ??= import('distortion-waves').catch(() => null);   // decoration only
    if (button === over) return;
    over = button;
    if (!button || button.disabled) return;
    const library = await loading;
    if (!library || over !== button || !button.isConnected) return;

    const around = button.closest(AROUND) ?? button;
    // Every rollover plays: a new glow starts while the one already there fades out.
    for (const glow of glows) if (glow.around === around) glow.frame.classList.add('edge-glow-out');
    const free = glows.findIndex((glow) => !glow.wave.debug.running);
    const glow = free < 0 && glows.length < MOST ? createGlow(library.WaveController)
      : glows.splice(Math.max(free, 0), 1)[0];   // an idle one, or else the oldest
    glows.push(glow);
    glow.around = around;
    light(glow, around, button);
  };

  document.addEventListener('pointerover', move);
  return () => {
    document.removeEventListener('pointerover', move);
    for (const { frame, wave } of glows) { wave.destroy(); frame.remove(); }
  };
}
