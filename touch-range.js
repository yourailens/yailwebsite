// Sliders you can drag with a finger from anywhere on them. iPhones only react when the tiny handle itself is touched.
(() => {
'use strict';
document.querySelectorAll('input[type=range]').forEach(input => {
  const area = input.closest('label') || input;
  let x0 = 0, y0 = 0, mode = '';                       // '' = not decided yet, 'drag', 'scroll'
  const set = x => {
    const r = input.getBoundingClientRect(), lo = +input.min, hi = +input.max, st = +input.step || 1;
    const v = lo + Math.min(1, Math.max(0, (x - r.left) / r.width)) * (hi - lo);
    input.value = lo + Math.round((v - lo) / st) * st;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  area.style.touchAction = input.style.touchAction = 'pan-y';   // up and down still scrolls the page
  area.addEventListener('touchstart', e => {
    if (e.touches.length > 1) { mode = 'scroll'; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; mode = '';
  }, { passive: true });
  area.addEventListener('touchmove', e => {
    if (mode === 'scroll') return;
    const t = e.touches[0], dx = Math.abs(t.clientX - x0), dy = Math.abs(t.clientY - y0);
    if (!mode) { if (dx < 5 && dy < 5) return; mode = dx >= dy ? 'drag' : 'scroll'; if (mode === 'scroll') return; }
    if (e.cancelable) e.preventDefault();
    set(t.clientX);
  }, { passive: false });
  area.addEventListener('touchend', e => {
    if (mode === 'scroll') return;
    if (e.cancelable) e.preventDefault();              // a tap counts too, and must not press anything else
    set(e.changedTouches[0].clientX); mode = '';
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, { passive: false });
  area.addEventListener('touchcancel', () => { if (mode === 'drag') input.dispatchEvent(new Event('change', { bubbles: true })); mode = ''; });
});
})();
