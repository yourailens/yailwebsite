// By the numbers: two-digit mechanical counters. They roll into place when you reach them, and you can drag one to spin it.
(() => {
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- sound: a counter click per digit, a clunk when a zero lands ---------- */
let ac, out, lastTick = 0;
function au() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.createDynamicsCompressor()).connect(ac.destination);
}
function tone(f, p, d, { type = 'sine', to, at = 0 } = {}) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .05);
}
const tick = () => { const n = performance.now(); if (n - lastTick < 28) return; lastTick = n; tone(1900 + Math.random() * 500, .045, .02, { type: 'square' }); tone(420, .05, .03, { type: 'triangle' }); };
const clunk = () => { tone(180, .35, .14, { to: 70 }); tone(1300, .08, .05, { type: 'triangle' }); navigator.vibrate?.(12); };
const giggle = () => [0, .11, .22, .33].forEach((at, i) => tone(620 + i * 40 + (i % 2) * 90, .07, .09, { type: 'triangle', at, to: 760 + i * 30 }));
// the page may not have heard a click yet; the first touch anywhere wakes the sound
addEventListener('pointerdown', au, { once: true, capture: true });

/* ---------- the drums ---------- */
const meters = [...document.querySelectorAll('.meter')].map(el => {
  const box = el.querySelector('.drums'), strips = [];
  for (let i = 0; i < 2; i++) {
    const d = document.createElement('div'), s = document.createElement('div'); d.className = 'drum'; s.className = 'strip';
    s.innerHTML = Array.from({ length: 11 }, (_, k) => `<span>${k % 10}</span>`).join('');
    d.append(s); box.append(d); strips.push(s);
  }
  return { el, strips, to: +el.dataset.to, from: +el.dataset.from, v: +el.dataset.from, shown: -1, anim: 0, rolled: false };
});
// odometer maths: the tens drum only turns while the ones drum goes from 9 to 0
function paint(m) {
  const v = Math.max(0, m.v), ones = v % 10, tens = Math.floor(v / 10) + Math.max(0, ones - 9);
  m.strips[1].style.transform = `translateY(${(-ones * 1.18).toFixed(3)}em)`;
  m.strips[0].style.transform = `translateY(${(-(tens % 10) * 1.18).toFixed(3)}em)`;
  const whole = Math.round(v); if (whole !== m.shown) { if (m.shown >= 0) tick(); m.shown = whole; }
}
function roll(m, to, ms, then) {
  cancelAnimationFrame(m.anim); const from = m.v, t0 = performance.now(), d = calm ? 1 : ms;
  (function f(n) {
    const t = clamp((n - t0) / d), e = t < 1 ? 1 - Math.pow(1 - t, 3) : 1; m.v = from + (to - from) * e; paint(m);
    if (t < 1) m.anim = requestAnimationFrame(f); else { m.v = to; paint(m); then?.(); }
  })(t0);
}
meters.forEach(paint);

/* ---------- the red-haired girl sits on the board and laughs at the zeros ---------- */
const red = $('red'), say = $('red-say');
let lolT;
function laugh(text) {
  red.classList.remove('lol', 'talk', 'count'); void red.offsetWidth; say.textContent = text; red.classList.add('lol', 'talk'); giggle();
  clearTimeout(lolT); lolT = setTimeout(() => red.classList.remove('lol', 'talk'), 2400);
}
function landed(m) {
  m.el.classList.toggle('done', m.to === 0);
  if (m.to !== 0) return; clunk();
  if (meters.filter(x => x.to === 0).every(x => x.rolled && Math.round(x.v) === 0)) laugh(m === meters[3] ? 'Zero. Zilch.' : 'Nobody. Nada.');
}

/* ---------- roll in once, when the board comes into view ---------- */
new IntersectionObserver((es, io) => {
  if (!es[0].isIntersecting) return; io.disconnect();
  red.classList.add('count');
  setTimeout(() => red.classList.remove('count'), calm ? 0 : 2600);
  meters.forEach((m, i) => setTimeout(() => { m.rolled = true; roll(m, m.to, 1500 + i * 260, () => landed(m)); }, i * 180));
}, { threshold: .55 }).observe($('board'));

/* ---------- drag a counter up or down to spin it; let go and it rolls back to the truth ---------- */
meters.forEach(m => {
  let drag = null;
  m.el.addEventListener('pointerdown', e => {
    au(); e.preventDefault(); cancelAnimationFrame(m.anim); m.el.setPointerCapture(e.pointerId); m.el.classList.add('held'); m.el.classList.remove('done');
    drag = { y: e.clientY, v: m.v, id: e.pointerId };
  });
  m.el.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    m.v = clamp(drag.v + (drag.y - e.clientY) / 9, 0, 99); paint(m);
  });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return; drag = null; m.el.classList.remove('held');
    const far = Math.abs(m.v - m.to); m.rolled = true;
    roll(m, m.to, clamp(500 + far * 28, 500, 1800), () => landed(m));
  };
  m.el.addEventListener('pointerup', up); m.el.addEventListener('pointercancel', up);
});
})();
