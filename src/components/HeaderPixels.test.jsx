import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HeaderPixels from './HeaderPixels.jsx';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function stubGraphics({ reducedMotion = false } = {}) {
  const gl = new Proxy({ drawArrays: vi.fn(), uniform3f: vi.fn(), getAttribLocation: () => 0, getProgramParameter: () => true }, {
    get: (target, key) => target[key] ?? (() => ({})),
  });
  let next;
  const frames = vi.fn((callback) => { next = callback; return 1; });
  let onSeen;
  vi.stubGlobal('WebGLRenderingContext', class {});
  vi.stubGlobal('requestAnimationFrame', frames);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('IntersectionObserver', class { constructor(callback) { onSeen = callback; } observe() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl);
  vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(1440);
  vi.spyOn(HTMLCanvasElement.prototype, 'clientHeight', 'get').mockReturnValue(546);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 1440, height: 546 });
  return { gl, frames, frame: (ms) => next(performance.now() + ms), seen: (isIntersecting) => onSeen([{ isIntersecting }]) };
}

describe('header pixel background', () => {
  it('leaves the plain CSS gradient when the browser has no WebGL', () => {
    const { container } = render(<HeaderPixels />);
    expect(container.querySelector('.landing-top-band')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('canvas')).not.toHaveAttribute('data-ready');
  });

  it('draws one still frame when the visitor prefers reduced motion', () => {
    const { gl, frames } = stubGraphics({ reducedMotion: true });
    const { container } = render(<HeaderPixels />);
    expect(container.querySelector('canvas')).toHaveAttribute('data-ready');
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(frames).not.toHaveBeenCalled();
  });

  it('stops animating while the header is scrolled out of view', () => {
    const { frames, seen } = stubGraphics();
    render(<HeaderPixels />);
    expect(frames).toHaveBeenCalledTimes(1);
    seen(false);
    expect(frames).toHaveBeenCalledTimes(1);
    seen(true);
    expect(frames).toHaveBeenCalledTimes(2);
  });

  // Where the last frame put the glow, and how hot it was.
  function glowAfterMove({ frame, gl }, pointerType) {
    render(<HeaderPixels />);
    fireEvent(window, Object.assign(new MouseEvent('pointermove', { clientX: 720, clientY: 273 }), { pointerType }));
    frame(40);
    return gl.uniform3f.mock.calls.at(-1).slice(1);
  }

  it('heats the pixels near the mouse', () => {
    const [x, y, heat] = glowAfterMove(stubGraphics(), 'mouse');
    expect([x, y]).toEqual([0.5, 0.5]);
    expect(heat).toBeGreaterThan(0.1);
  });

  it('ignores a finger, which is scrolling the page', () => {
    expect(glowAfterMove(stubGraphics(), 'touch')[2]).toBe(0);
  });
});
