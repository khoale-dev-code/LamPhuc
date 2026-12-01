/** Native horizontal gestures + smooth vertical-wheel translation.
 * The global Lenis instance skips the rail via data-lenis-prevent.
 */
export function installHorizontalWheel(rail: HTMLElement) {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let target = rail.scrollLeft;
  let lastTime = 0;
  const limit = () => Math.max(0, rail.scrollWidth - rail.clientWidth);
  const clamp = (value: number) => Math.max(0, Math.min(limit(), value));
  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    target = rail.scrollLeft;
  };
  function tick(time: number) {
    const elapsed = lastTime ? Math.min(50, time - lastTime) : 16.67;
    lastTime = time;
    target = clamp(target);
    const current = rail.scrollLeft;
    const distance = target - current;
    if (Math.abs(distance) < 1) {
      rail.scrollLeft = target;
      frame = 0;
      lastTime = 0;
      return;
    }
    // Time-based interpolation: behaves similarly on 60Hz and 120Hz displays.
    const blend = 1 - Math.exp(-elapsed / 115);
    const step = Math.sign(distance) * Math.max(1, Math.abs(distance * blend));
    rail.scrollLeft = clamp(current + (Math.abs(step) > Math.abs(distance) ? distance : step));
    frame = requestAnimationFrame(tick);
  }
  function wheel(event: WheelEvent) {
    if (event.ctrlKey || event.metaKey || limit() <= 1) { stop(); return; }
    // Trackpad swipe, tilt-wheel and shift+wheel: keep the browser's native horizontal inertia.
    if (event.deltaX !== 0 && Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
      stop();
      return;
    }
    if (!event.deltaY || !event.cancelable) { stop(); return; }
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
    const delta = event.deltaY * unit;
    if (preference.matches) {
      stop();
      rail.scrollLeft = clamp(rail.scrollLeft + delta);
      return;
    }
    if (!frame) target = rail.scrollLeft;
    target = clamp(target + delta);
    if (!frame) frame = requestAnimationFrame(tick);
  }
  const updatePreference = () => {
    stop();
    rail.dataset.wheelMode = preference.matches ? 'instant' : 'smooth';
  };
  updatePreference();
  rail.addEventListener('wheel', wheel, { passive: false });
  rail.addEventListener('pointerdown', stop, { passive: true });
  rail.addEventListener('touchstart', stop, { passive: true });
  rail.addEventListener('keydown', stop);
  preference.addEventListener('change', updatePreference);
  return {
    stop,
    destroy() {
      stop();
      rail.removeEventListener('wheel', wheel);
      rail.removeEventListener('pointerdown', stop);
      rail.removeEventListener('touchstart', stop);
      rail.removeEventListener('keydown', stop);
      preference.removeEventListener('change', updatePreference);
      delete rail.dataset.wheelMode;
    },
  };
}
