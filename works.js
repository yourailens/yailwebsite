// Our films: the girl's popcorn loop, four small film cards, and a dial like the Interact page's.
// Turn the dial (or tap a card) to put one film in the spotlight; it plays silently.
// Hold the dial's centre to watch that film full screen with sound (no download).
(() => {
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const big = innerWidth * (devicePixelRatio || 1) > 1500;
const cards = [...document.querySelectorAll('.vcard.mini')], snack = $('snack-vid');
const LABELS = ['Future', 'West', 'Power', 'Fries'];
const N = cards.length, STEP = 50, HOLD_MS = 900;
const dial = $('hd-dial'), core = $('hd-core'), slider = $('hd-slider');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const polar = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
const angOf = i => (i - (N - 1) / 2) * STEP;

/* ---------- dial art ---------- */
{
  let t = '';
  for (let k = 0; k <= 30; k++) {
    const a = angOf(0) - 15 + k * 6.5, bigT = k % 5 === 0, [x1, y1] = polar(a, 238), [x2, y2] = polar(a, bigT ? 224 : 231);
    t += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#fff" stroke-opacity="${bigT ? .9 : .4}" stroke-width="${bigT ? 4 : 2}"/>`;
  }
  $('hd-ticks').innerHTML = t;
  const C = 2 * Math.PI * 197;
  $('hd-labels').innerHTML = LABELS.map((l, i) => `<text><textPath href="#hdarc" startOffset="${((180 + angOf(i)) / 360 * C).toFixed(1)}">${l}</textPath></text>`).join('');
  let d = '';
  for (let k = 0; k < 288; k++) { const r = [168, 168, 161, 161][k % 4], [x, y] = polar(k * 1.25, r); d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  $('hd-knurl').innerHTML = `<path d="${d}Z" fill="#4b505b"/><circle r="154" fill="#24272e"/>`;
}
const labels = [...dial.querySelectorAll('.hd-ring text')];

/* ---------- sound ---------- */
let ac, out, noise;
function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
}
function env(g, t, p, a, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, p, d, { type = 'sine', to, at = 0 } = {}) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, p, .002, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
function hiss(f, p, d, { q = 1, at = 0 } = {}) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.value = f; env(g, t, p, .002, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + d + .05); }
const fx = {
  tick() { hiss(5200, .14, .014, { q: 2 }); tone(2900 + Math.random() * 250, .03, .02); },
  detent() { hiss(2600, .6, .03, { q: 1.4 }); tone(1850, .14, .05, { type: 'triangle' }); tone(170, .45, .07, { to: 80 }); navigator.vibrate?.(9); },
  clunk() { tone(105, .9, .6, { to: 34 }); hiss(1300, .8, .07, { q: .6 }); [412, 987, 1630].forEach((f, k) => tone(f, .1 / (k + 1), .7, { type: 'triangle' })); },
};
let hum;
function humSet(c) {
  if (!ac) return;
  if (!hum) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 60; g.gain.value = 0; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; o.connect(f).connect(g).connect(out); o.start(); hum = { o, g }; }
  hum.g.gain.setTargetAtTime(c * .14, ac.currentTime, .04); hum.o.frequency.setTargetAtTime(60 + c * 90, ac.currentTime, .05);
}
addEventListener('pointerdown', wake, { capture: true });

/* ---------- spotlight, on an endless row ---------- */
// The four cards are copied once before and once after, so there is always a film on both sides.
// When the row settles on a copy, it jumps silently to the same film in the middle set.
const row = $('minis');
const orig = [...row.children];
orig.forEach((li, k) => li.querySelector('.vcard').dataset.i = k);
const before = orig.map(li => li.cloneNode(true)), after = orig.map(li => li.cloneNode(true));
[...before, ...after].forEach(li => { li.setAttribute('aria-hidden', 'true'); li.querySelector('.vcard').tabIndex = -1; });
row.prepend(...before); row.append(...after);
const all = [...row.querySelectorAll('.vcard')];
const setW = () => orig[0].offsetLeft - before[0].offsetLeft;
const mid = () => row.scrollLeft + row.clientWidth / 2;
const centreOf = li => li.offsetLeft + li.offsetWidth / 2;
const nearestLi = () => { let best = null, bd = 1e9; [...row.children].forEach(li => { const d = Math.abs(centreOf(li) - mid()); if (d < bd) { bd = d; best = li; } }); return best; };
let cur = -1, seen = false, fromScroll = false, focusEl = null;
function spot(i, quiet) {
  i = clamp(i, 0, N - 1); if (i === cur && !fromScroll) return; const changed = i !== cur; cur = i;
  all.forEach(c => c.classList.toggle('on', +c.dataset.i === i));
  labels.forEach((l, k) => l.classList.toggle('on', k === i));
  slider.setAttribute('aria-valuenow', i + 1); slider.setAttribute('aria-valuetext', cards[i].getAttribute('aria-label').replace('Watch ', '').replace(' with sound', ''));
  if (!quiet && changed) fx.detent();
  if (!fromScroll) {
    // go to the nearest copy of this film
    let best = null, bd = 1e9; all.filter(c => +c.dataset.i === i).forEach(c => { const d = Math.abs(centreOf(c.parentElement) - mid()); if (d < bd) { bd = d; best = c; } });
    focusEl = best; row.scrollTo({ left: centreOf(best.parentElement) - row.clientWidth / 2, behavior: quiet || calm ? 'auto' : 'smooth' });
  }
  preview();
}
function preview() {
  all.forEach(c => {
    const v = c.querySelector('video');
    if (c === focusEl && seen && !calm && !document.hidden && !view.open) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  });
}
{
  let st;
  row.addEventListener('scroll', () => {
    clearTimeout(st); st = setTimeout(() => {
      let li = nearestLi(); const k = [...row.children].indexOf(li), n = orig.length;
      if (k < n || k >= 2 * n) {            // landed on a copy: jump to the middle set without animation
        const jump = k < n ? setW() : -setW();
        row.style.scrollSnapType = 'none'; row.scrollLeft += jump; row.style.scrollSnapType = '';
        li = orig[k % n];
      }
      focusEl = li.querySelector('.vcard'); const i = +focusEl.dataset.i;
      if (!dragging) { fromScroll = true; if (i !== cur) glide(i); spot(i); fromScroll = false; }
    }, 140);
  }, { passive: true });
  addEventListener('resize', () => { if (focusEl) row.scrollLeft = centreOf(focusEl.parentElement) - row.clientWidth / 2; });
}

/* ---------- dial motion ---------- */
let p = 0, raw = 0, dragging = false, la = 0, pid = null, moved = false, lastTick = 0;
const knurl = $('hd-knurl'), pointer = $('hd-pointer'), chargeEl = $('hd-charge');
function paint(jit = 0) { const a = angOf(0) + p * STEP + jit; knurl.style.transform = pointer.style.transform = `rotate(${a}deg)`; }
function centre() { const r = dial.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
const angleAt = e => { const [cx, cy] = centre(); return Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI; };
let anim;
function glide(to) {
  cancelAnimationFrame(anim);
  const from = p, t0 = performance.now(), dur = calm ? 1 : 260;
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); p = from + (to - from) * e; paint(); if (k < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
}
function goTo(i) { i = clamp(i, 0, N - 1); glide(i); spot(i); }

dial.addEventListener('pointerdown', e => {
  if (e.target === core) return;
  wake(); dragging = true; moved = false; pid = e.pointerId; dial.setPointerCapture(pid); la = angleAt(e); raw = p; dial.classList.add('grab'); cancelAnimationFrame(anim);
});
dial.addEventListener('pointermove', e => {
  if (!dragging || e.pointerId !== pid) return;
  const a = angleAt(e); let d = a - la; if (d > 180) d -= 360; if (d < -180) d += 360; la = a;
  raw += d / STEP; if (Math.abs(d) > .5) moved = true;
  p = clamp(raw, -.25, N - 1 + .25); paint();
  const now = performance.now(); if (Math.abs(d) > .3 && now - lastTick > 45) { fx.tick(); lastTick = now; }
  const near = Math.round(clamp(p, 0, N - 1)); if (near !== cur) spot(near);
});
function release(e) {
  if (!dragging || (e && e.pointerId !== pid)) return; dragging = false; dial.classList.remove('grab');
  if (!moved && e) { const a = angleAt(e); /* a tap on the ring: jump towards the nearest label */ const rel = a + 90; let best = 0, bd = 1e9; for (let i = 0; i < N; i++) { let dd = Math.abs(((rel - angOf(i)) + 540) % 360 - 180); if (dd < bd) { bd = dd; best = i; } } goTo(best); return; }
  goTo(Math.round(clamp(p, 0, N - 1)));
}
dial.addEventListener('pointerup', release); dial.addEventListener('pointercancel', release);
slider.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); wake(); goTo((cur + 1) % N); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); wake(); goTo((cur + N - 1) % N); }
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); watch(cur); }
});
all.forEach(c => c.addEventListener('click', () => { const i = +c.dataset.i; if (cur === i && c === focusEl) watch(i); else { wake(); focusEl = c; cur = -1; glide(i); fromScroll = false; spotEl(c); } }));
function spotEl(c) { const i = +c.dataset.i; spot(i); focusEl = c; row.scrollTo({ left: centreOf(c.parentElement) - row.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); preview(); }

/* ---------- hold the centre ---------- */
let charge = 0, holding = false, raf = 0, last = 0;
function chargeLoop(now) {
  const dt = Math.min(50, now - (last || now)); last = now;
  charge = clamp(charge + (holding ? dt / HOLD_MS : -dt / 300), 0, 1);
  chargeEl.style.strokeDasharray = `${charge * 100} 100`; humSet(charge);
  paint(calm ? 0 : Math.sin(now / 14) * charge * 1.4);
  if (charge >= 1) { holding = false; charge = 0; chargeEl.style.strokeDasharray = '0 100'; humSet(0); core.classList.remove('down'); fx.clunk(); paint(); watch(cur); raf = 0; return; }
  if (charge > 0 || holding) raf = requestAnimationFrame(chargeLoop); else { raf = 0; paint(); }
}
const startHold = () => { wake(); holding = true; core.classList.add('down'); fx.detent(); last = 0; if (!raf) raf = requestAnimationFrame(chargeLoop); };
const endHold = () => { holding = false; core.classList.remove('down'); };
core.addEventListener('pointerdown', e => { e.preventDefault(); core.setPointerCapture(e.pointerId); startHold(); });
core.addEventListener('pointerup', endHold); core.addEventListener('pointercancel', endHold);
core.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); startHold(); } });
core.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') endHold(); });
core.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- full screen with sound ---------- */
const view = $('works-view'), screen = $('works-screen');
function watch(i) {
  const c = cards[i]; if (!c) return;
  return goWatch(c.dataset.full);
  const v = document.createElement('video');
  v.src = big ? c.dataset.full : c.querySelector('video').dataset.src; v.poster = c.dataset.poster;
  v.controls = true; v.playsInline = true; v.autoplay = true;
  v.setAttribute('controlsList', 'nodownload noplaybackrate noremoteplayback'); v.disablePictureInPicture = true;
  v.addEventListener('contextmenu', ev => ev.preventDefault());
  screen.replaceChildren(v); view.showModal(); preview(); v.play().catch(() => {});
}
$('works-close').addEventListener('click', () => view.close());
view.addEventListener('close', () => { screen.replaceChildren(); preview(); });

/* ---------- only play while on screen ---------- */
// Safari forgets the starting position while the page is still laying out: put the row back until somebody moves it
let touched = false;
['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(t => row.addEventListener(t, () => { touched = true; }, { passive: true }));
dial.addEventListener('pointerdown', () => { touched = true; });
function settle() {
  if (touched || cur < 0) return;
  const li = orig[cur], want = centreOf(li) - row.clientWidth / 2; focusEl = li.querySelector('.vcard');
  if (Math.abs(row.scrollLeft - want) > 3) { row.style.scrollSnapType = 'none'; row.scrollLeft = want; requestAnimationFrame(() => { row.style.scrollSnapType = ''; }); }
}
addEventListener('load', () => { settle(); setTimeout(settle, 400); });
new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) settle(); }, { rootMargin: '300px 0px' }).observe(row);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; preview(); }, { threshold: .25 }).observe(row);
if (snack) new IntersectionObserver(([e]) => { e.isIntersecting && !calm ? snack.play().catch(() => {}) : snack.pause(); }, { threshold: .2 }).observe(snack);
document.addEventListener('visibilitychange', preview);

paint(); spot(0, true);
})();
