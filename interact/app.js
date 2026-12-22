// The Reality Dial. `p` is the dial position: 0 sketch, 1 anime, 2 clay, 3 soft 3D, 4 real.
(() => {
const S3 = 'https://yourailens.s3.ap-south-1.amazonaws.com/website';
const STOPS = [
  { n: 'sketch', label: 'Sketch',  line: ['We draw', 'it'] },
  { n: 'anime',  label: 'Anime',   line: ['We ink', 'it'] },
  { n: 'clay',   label: 'Clay',    line: ['We mould', 'it'] },
  { n: 'soft',   label: 'Soft 3D', line: ['We render', 'it'] },
  { n: 'real',   label: 'Real',    line: ['We make it', 'Real'] },
];
const REAL = 4, STEP = 42, HOLD_MS = 1250;
const $ = id => document.getElementById(id);
const body = document.body, stage = $('stage'), view = $('view'), ray = $('ray'), dial = $('dial'), core = $('core'), slider = $('slider');
const layers = [...view.children];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = calm || navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '');
const tall = matchMedia('(max-aspect-ratio: 74/100)');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const inReal = () => body.classList.contains('real');

/* ---------- dial art ---------- */
const polar = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
{
  let t = '';
  for (let k = 0; k <= 24; k++) {
    const a = -84 + k * 7, big = k % 6 === 0, [x1, y1] = polar(a, 238), [x2, y2] = polar(a, big ? 224 : 230);
    t += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${k >= 21 ? '#7d93ff' : '#fff'}" stroke-opacity="${big ? 1 : .45}" stroke-width="${big ? 4 : 2}"/>`;
  }
  $('ticks').innerHTML = t;
  const C = 2 * Math.PI * 197;
  $('labels').innerHTML = STOPS.map((s, i) => `<text class="${i === REAL ? 'r' : ''}"><textPath href="#arc" startOffset="${((180 + (i - 2) * STEP) / 360 * C).toFixed(1)}">${s.label}</textPath></text>`).join('');
  // knurled grip: 72 teeth
  let d = '';
  for (let k = 0; k < 288; k++) { const r = [168, 168, 161, 161][k % 4], [x, y] = polar(k * 1.25, r); d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  $('knurl').innerHTML = `<path d="${d}Z" fill="#4b505b"/><circle r="154" fill="#24272e"/>`;
  STOPS.forEach((s, i) => {
    const b = document.createElement('button'), [x, y] = polar((i - 2) * STEP, 42);
    b.style.left = 50 + x + '%'; b.style.top = 50 + y + '%'; b.tabIndex = -1; b.setAttribute('aria-label', s.label);
    b.onclick = () => { if (!moved) goTo(i); };
    $('stops').append(b);
  });
}
const labels = [...document.querySelectorAll('.ring text')];

/* ---------- sound: all synthesised, nothing to download ---------- */
let ac, out, noiseBuf, soundOn = true;
try { soundOn = localStorage.getItem('yail-sound') !== 'off'; } catch {}
function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = soundOn ? .8 : 0;
  const comp = ac.createDynamicsCompressor(); out.connect(comp).connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function env(g, t, peak, a, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, peak, dur, { type = 'sine', to, at = 0, a = .001 } = {}) {
  if (!ac || !soundOn) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, peak, a, dur); o.connect(g).connect(out); o.start(t); o.stop(t + a + dur + .05);
}
function hiss(f, peak, dur, { q = 1, type = 'bandpass', to, at = 0, a = .001 } = {}) {
  if (!ac || !soundOn) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, peak, a, dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + a + dur + .05);
}
const fx = {
  tick() { hiss(5200, .16, .014, { q: 2 }); tone(2900 + Math.random() * 250, .035, .02); },
  detent() { hiss(2600, .7, .03, { q: 1.4 }); tone(1850, .16, .05, { type: 'triangle' }); tone(3470, .07, .09); tone(170, .5, .07, { to: 80 }); navigator.vibrate?.(9); },
  arrive(i) {
    if (i === 0) [0, .08, .15].forEach((t, k) => hiss(3200 + k * 700, .13, .07, { q: .8, at: .04 + t, a: .02, to: 5200 }));
    if (i === 1) { hiss(900, .22, .28, { to: 7500, q: 1.2, at: .03, a: .05 }); tone(1760, .06, .5, { at: .12 }); tone(2640, .04, .6, { at: .12 }); }
    if (i === 2) { hiss(420, .5, .16, { type: 'lowpass', to: 130, at: .03, a: .02 }); tone(190, .22, .15, { to: 95, at: .04, a: .02 }); }
    if (i === 3) [523, 784, 1047].forEach((f, k) => tone(f, .11, .22, { at: .04 + k * .055, to: f * 1.02 }));
  },
  knock() { hiss(1500, .5, .03, { q: 3 }); tone(1240, .15, .09); tone(330, .4, .07, { to: 210 }); },
  clunk() {
    tone(105, 1, .75, { to: 34 }); tone(62, .8, 1.1, { to: 30 }); hiss(1300, 1, .07, { q: .6 }); hiss(260, .9, .3, { type: 'lowpass', to: 60 });
    [412, 987, 1630, 2710].forEach((f, k) => tone(f, .11 / (k + 1), .9 - k * .15, { type: 'triangle' }));
    hiss(5000, .14, 1.1, { to: 900, at: .05, a: .05, q: .5 });
  },
};
// rising hum while REAL is being held
let hum;
function humSet(c) {
  if (!ac || !soundOn || c <= 0) { if (hum) { const h = hum; hum = null; h.g.gain.setTargetAtTime(0, ac.currentTime, .04); h.o.forEach(o => o.stop(ac.currentTime + .3)); } return; }
  if (!hum) {
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 7; g.gain.value = 0;
    const o = [1, 1.007, 2.01].map(() => { const x = ac.createOscillator(); x.type = 'sawtooth'; x.connect(f); x.start(); return x; });
    f.connect(g).connect(out); hum = { g, f, o };
  }
  const t = ac.currentTime; hum.o.forEach((o, i) => o.frequency.setTargetAtTime((46 + 105 * c * c) * [1, 1.007, 2.01][i], t, .03));
  hum.f.frequency.setTargetAtTime(140 + 2600 * c * c, t, .03); hum.g.gain.setTargetAtTime(.05 + .24 * c, t, .03);
}
const soundBtn = $('sound');
const showSound = () => soundBtn.setAttribute('aria-pressed', soundOn);
showSound();
soundBtn.onclick = () => {
  soundOn = !soundOn; wake(); showSound(); if (out) out.gain.value = soundOn ? .8 : 0;
  try { localStorage.setItem('yail-sound', soundOn ? 'on' : 'off'); } catch {}
  const v = vids[REAL]; if (v) v.muted = !soundOn; if (soundOn) fx.detent();
};
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);

/* ---------- pictures and clips ---------- */
const vids = [];
const imgUrl = i => `img/${STOPS[i].n}${tall.matches ? '-tall' : ''}.avif`;
const ready = [true]; 
async function loadStill(i) {
  if (ready[i]) return; const im = new Image(); im.src = imgUrl(i);
  try { await im.decode(); } catch {} layers[i].style.backgroundImage = `url(${imgUrl(i)})`; ready[i] = true;
}
function clip(i) {
  if (vids[i]) return vids[i];
  const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.loop = true; v.preload = 'auto'; v.tabIndex = -1;
  v.src = i === REAL ? `${S3}/dial/v1/real-${innerWidth * devicePixelRatio > 1500 && !tall.matches ? 1080 : 720}.mp4` : `${S3}/dial/v2/${STOPS[i].n}.mp4`;
  layers[i].append(v); return vids[i] = v;
}
async function play(i) {
  if (lite && i !== REAL) return;
  const v = clip(i); v.currentTime = 0;
  if (i === REAL) v.muted = !(soundOn && ac);
  try { await v.play(); } catch { v.muted = true; try { await v.play(); } catch { return; } }
  if (base !== i) { v.pause(); return; }
  const show = () => { if (base === i) v.classList.add('on'); };
  v.requestVideoFrameCallback ? v.requestVideoFrameCallback(show) : show();
}
function rest(i) { const v = vids[i]; if (v) { v.pause(); v.classList.remove('on'); } }
// she knocks on the glass three times in the sketch clip
let knockT = 0;
function knocks() {
  const v = vids[0]; if (!v || base !== 0 || v.paused) return;
  const t = v.currentTime; for (const k of [2.5, 2.88, 3.25]) if (knockT < k && t >= k && t - knockT < .5) fx.knock(); knockT = t;
}

/* ---------- position ---------- */
let p = 0, target = 0, vel = 0, dragging = false, raw = 0, pushing = 0, holding = false, auto = false, charge = 0, shown = -1, base = 0, moved = false, lastFine = 0, settleAt = 0, px = 0, py = 0;
const measure = () => { const r = dial.getBoundingClientRect(); px = r.left + r.width / 2; py = r.top + r.height / 2; };

function setStyle(i) {
  if (shown === i) return; shown = i; body.dataset.style = i;
  labels.forEach((l, k) => l.classList.toggle('on', k === i));
  const [a, b] = STOPS[i].line, h = $('line'); h.children[0].textContent = a; h.children[1].textContent = b; h.children[1].className = i === REAL ? 'real' : 'it';
  slider.setAttribute('aria-valuenow', i); slider.setAttribute('aria-valuetext', STOPS[i].label);
  document.querySelector('meta[name=theme-color]').content = i ? '#0a0e1c' : '#e9e9e7';
}
function paint() {
  // which picture is underneath, which one is sweeping in, and how far
  let under, over = -1, f = 0;
  if (inReal() && p > REAL - .02) under = REAL;
  else if (charge > 0) { under = clamp(Math.round(Math.min(p, 3)), 0, 3); over = REAL; f = charge; }
  else { const q = clamp(p, 0, REAL); under = Math.min(Math.floor(q + .0005), REAL); f = q - under; if (f > .004 && under < REAL && !(under === 3 && !inReal())) over = under + 1; }
  if (over >= 0 && !ready[over]) over = -1;
  layers.forEach((l, i) => {
    l.style.visibility = i === under || i === over ? 'visible' : 'hidden'; l.style.zIndex = i === over ? 2 : 1;
    if (i !== over) l.style.clipPath = '';
  });
  if (over >= 0) {
    const R = innerWidth + innerHeight, ang = -112 + 224 * f, pts = [`${px}px ${py}px`];
    for (let a = -180; a < ang; a += 22) { const [x, y] = polar(a, R * 1.6); pts.push(`${px + x}px ${py + y}px`); }
    const [x, y] = polar(ang, R * 1.6); pts.push(`${px + x}px ${py + y}px`);
    layers[over].style.clipPath = `polygon(${pts.join()})`;
    ray.style.cssText = `visibility:visible;transform:translate(${px}px,calc(${py}px - 100%)) rotate(${ang}deg)`;
  } else ray.style.visibility = 'hidden';
  const a = (p - 2) * STEP + (charge ? Math.sin(performance.now() / 14) * charge * 1.2 : 0);
  $('knurl').style.transform = $('pointer').style.transform = `rotate(${a}deg)`;
  $('charge').style.strokeDasharray = `${charge * 100} 100`; $('charge').style.visibility = charge > 0 || inReal() ? 'visible' : 'hidden';
  const z = 1 + charge * charge * .07 + kick; const sh = calm ? 0 : charge * charge * 3.5;
  view.style.transform = z !== 1 || sh ? `translate(${(Math.random() - .5) * sh}px,${(Math.random() - .5) * sh}px) scale(${z})` : '';
}
let kick = 0;
function settle(i) {          // dial has come to rest on a stop
  if (base !== i) { rest(base); base = i; }
  play(i);
  if (i >= 1 && !lite) clip(REAL);
}
function clunk() {
  charge = 0; holding = false; auto = false; pushing = 0; dragging = false; stage.classList.remove('grab'); core.classList.remove('down'); humSet(0);
  p = target = raw = REAL; vel = 0; kick = calm ? 0 : .09; const old = base; base = REAL;
  body.classList.add('real'); setStyle(REAL); fx.clunk(); navigator.vibrate?.([14, 30, 70]);
  $('flash').animate([{ opacity: .75 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
  play(REAL); rest(old); clearTimeout(settleT); settleT = setTimeout(() => body.classList.add('settled'), 2600);
}
let settleT;
function leaveReal() { clearTimeout(settleT); body.classList.remove('real', 'settled'); measure(); requestAnimationFrame(measure); setTimeout(measure, 650); }
function goTo(i) {
  if (i === REAL) { if (!inReal()) { target = 3; auto = true; kickLoop(); } return; }
  auto = false; if (inReal()) leaveReal(); target = i; dragging = false; kickLoop();
}

let running = false, last = 0;
function kickLoop() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
function loop(now) {
  const dt = Math.min(40, now - last); last = now;
  if (dragging) {
    // magnet near each stop, and a stiff spring past Soft 3D
    let q = clamp(raw, -.25, REAL); if (q < 0) q *= .35;
    if (inReal()) { if (q < REAL - .3) leaveReal(); else q = REAL; }
    if (!inReal() && q > 3) q = 3 + .3 * Math.tanh((q - 3) * 1.4);
    else { const i = Math.floor(q), f = q - i; q = i + f - Math.sin(f * 2 * Math.PI) * .11; }
    p += (q - p) * (1 - Math.exp(-dt / 22));
  } else {
    const k = 420, c = 27, h = dt / 1000; for (let s = 0; s < 4; s++) { vel += (-(p - target) * k - vel * c) * h / 4; p += vel * h / 4; }
  }
  const near = !dragging && Math.abs(p - target) < .002 && Math.abs(vel) < .02;
  if (near) { p = target; vel = 0; }

  // charge towards REAL
  const pressing = !inReal() && (holding || (auto && near) || now < pushing || (dragging && raw > 3.35));
  charge = clamp(charge + (pressing ? dt / HOLD_MS : -dt / 380), 0, 1);
  if (inReal()) charge = 0;
  humSet(charge); core.classList.toggle('down', charge > 0 && pressing);
  if (charge >= 1) { clunk(); }
  if (kick) { kick *= Math.exp(-dt / 130); if (kick < .0005) kick = 0; }

  if (!inReal()) {
    const fine = Math.round(p * 6); if (fine !== lastFine) { lastFine = fine; fine % 6 ? fx.tick() : fx.detent(); }
    const s = clamp(Math.round(p), 0, 3); if (s !== shown) setStyle(s);
  }
  if (near && !inReal() && charge === 0 && settleAt !== target + 1) { settleAt = target + 1; fx.arrive(target); settle(target); }
  if (!near) settleAt = 0;
  paint();
  if (!near || dragging || charge > 0 || holding || kick || auto || now < pushing) requestAnimationFrame(loop); else running = false;
}

/* ---------- hands ---------- */
let mode, lx, la, pid;
const angleAt = e => Math.atan2(e.clientY - py, e.clientX - px) * 180 / Math.PI;
stage.addEventListener('pointerdown', e => {
  if (e.button || e.target.closest('.btn,.sound')) return;
  moved = false; measure(); hint(); auto = false;
  if (e.target === core) { if (inReal()) return; holding = true; pid = e.pointerId; core.setPointerCapture(pid); fx.detent(); kickLoop(); return; }
  mode = Math.hypot(e.clientX - px, e.clientY - py) < dial.offsetWidth / 2 ? 'turn' : 'swipe';
  pid = e.pointerId; lx = e.clientX; la = angleAt(e); raw = p; dragging = true; mode0 = [e.clientX, e.clientY];
});
let mode0 = [0, 0];
addEventListener('pointermove', e => {
  if (!dragging || e.pointerId !== pid) return;
  if (!moved) { if (Math.hypot(e.clientX - mode0[0], e.clientY - mode0[1]) < 5) return; moved = true; stage.classList.add('grab'); kickLoop(); }
  if (mode === 'turn') { const a = angleAt(e); let d = a - la; if (d > 180) d -= 360; if (d < -180) d += 360; la = a; raw += d / STEP; }
  else { raw += (e.clientX - lx) / Math.max(150, innerWidth * .17); lx = e.clientX; }
  raw = clamp(raw, -.5, REAL + .4);
});
function release(e) {
  if (e.pointerId !== pid) return;
  if (holding) { holding = false; kickLoop(); }
  if (dragging) { dragging = false; stage.classList.remove('grab'); if (moved) { target = inReal() ? REAL : clamp(Math.round(p), 0, 3); kickLoop(); } }
}
addEventListener('pointerup', release); addEventListener('pointercancel', release);
stage.addEventListener('contextmenu', e => e.preventDefault());

let wAcc = 0, wT;
stage.addEventListener('wheel', e => {
  e.preventDefault(); hint(); measure(); if (dragging) return;
  const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 30 : 1);
  if (!inReal() && target === 3 && d > 0) { if (Math.abs(p - 3) < .05) { pushing = performance.now() + 170; kickLoop(); } return; }
  wAcc += d; clearTimeout(wT); wT = setTimeout(() => wAcc = 0, 180);
  if (Math.abs(wAcc) > 70) { const s = Math.sign(wAcc); wAcc = -s * 60; if (inReal()) { if (s < 0 && body.classList.contains('settled')) goTo(3); } else goTo(clamp(target + s, 0, 3)); }
}, { passive: false });

const keyHold = on => { if (inReal()) return; holding = on; kickLoop(); };
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key, onBtn = document.activeElement?.closest?.('.nav,.after,.sound');
  if (k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); hint(); measure(); if (inReal()) return; if (target >= 3) { if (!holding && !e.repeat) auto = false; keyHold(true); } else if (!e.repeat) goTo(target + 1); }
  if (k === 'ArrowLeft' || k === 'ArrowDown') { e.preventDefault(); hint(); if (e.repeat) return; goTo(inReal() ? 3 : clamp(target - 1, 0, 3)); }
  if ((k === ' ' || k === 'Enter') && !onBtn) { e.preventDefault(); hint(); measure(); keyHold(true); }
});
addEventListener('keyup', () => { if (holding) keyHold(false); });
addEventListener('blur', () => { holding = false; pushing = 0; });
let hinted = false; function hint() { if (hinted) return; hinted = true; dial.classList.remove('wiggle'); clearTimeout(wig); $('hint').querySelector('.h1').style.display = 'none'; }

/* ---------- start a project, watch the film ---------- */
const pause = () => { const v = vids[base]; if (v) v.pause(); };
const resume = () => { if (document.querySelector('dialog[open]')) return; const v = vids[base]; if (v?.classList.contains('on')) v.play().catch(() => {}); };
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'), f = e.target.closest('[data-film]'), d = e.target.closest('dialog');
  if (o) { pause(); $(o.dataset.open).showModal(); }
  else if (f) { pause(); goWatch(f.dataset.film); }
  else if (d && e.target.closest('.close')) d.close();
});
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', resume));
document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
$('form').addEventListener('submit', e => {
  e.preventDefault();
  location.href = `mailto:imagine@yailstudios.com?subject=${encodeURIComponent('Make this real: ' + $('who').value)}&body=${encodeURIComponent($('idea').value + '\n\n' + $('who').value)}`;
});

/* ---------- start ---------- */
measure(); setStyle(0); settleAt = 1; paint();
addEventListener('resize', () => { measure(); paint(); });
tall.addEventListener('change', () => STOPS.forEach((_, i) => { if (ready[i] && i) { ready[i] = false; loadStill(i); } }));
setInterval(knocks, 40);
let wig;
const go = async () => {
  for (let i = 1; i <= REAL; i++) await loadStill(i);
  if (base === 0 && !inReal()) play(0);
  if (!calm && !hinted) wig = setTimeout(() => {          // one nudge to say "this turns"
    if (hinted) return; dial.classList.add('wiggle'); const r = a => $('knurl').style.transform = $('pointer').style.transform = `rotate(${a}deg)`;
    r(-66); setTimeout(() => !hinted && r(-84), 300); setTimeout(() => dial.classList.remove('wiggle'), 650);
  }, 900);
  if (!lite) setTimeout(() => [1, 2, 3].forEach(clip), 1500);
};
document.readyState === 'complete' ? go() : addEventListener('load', go);
})();
