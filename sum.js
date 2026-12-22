// The second section's extras: the girl in the blue hoodie, the summary that lights up, and the length dial.
(() => {
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- sound: synthesised, like on Interact ---------- */
let ac, out;
function au() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.createDynamicsCompressor()).connect(ac.destination);
}
function tone(f, p, d, { type = 'sine', to, at = 0 } = {}) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .05);
}
const fx = {
  tick() { tone(2600 + Math.random() * 300, .05, .025, { type: 'triangle' }); navigator.vibrate?.(3); },
  stop() { tone(1500, .14, .06, { type: 'triangle' }); tone(160, .4, .09, { to: 80 }); navigator.vibrate?.(10); },
  boop() { tone(520, .22, .12, { to: 880 }); tone(1040, .1, .16, { at: .07, to: 1320 }); },
};

/* ---------- the girl: leans toward the pointer, hops when poked, starts the film ---------- */
const pal = $('pal'), bubble = $('bubble'), deck = $('studio'), land = $('sum');
const lines = () => !deck.classList.contains('playing') ? 'Psst. Press play.' : deck.classList.contains('loud') ? 'Told you. Pause?' : 'Better with the sound on.';
let talkT;
const say = (text, ms = 2400) => { bubble.textContent = text; pal.classList.add('talk'); clearTimeout(talkT); talkT = setTimeout(() => pal.classList.remove('talk'), ms); };
if (!calm) land.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const r = pal.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2);
  pal.style.setProperty('--lean', (clamp(dx / innerWidth, -.6, .6) * 9).toFixed(2) + 'deg');
});
land.addEventListener('pointerleave', () => pal.style.setProperty('--lean', '0deg'));
const pose = () => pal.classList.toggle('up', pal.matches(':hover') || deck.classList.contains('playing'));
pal.addEventListener('pointerenter', () => { bubble.textContent = lines(); pal.classList.add('up'); });
pal.addEventListener('pointerleave', pose);
pal.addEventListener('click', () => {
  au(); fx.boop();
  pal.classList.remove('hop'); void pal.offsetWidth; pal.classList.add('hop', 'up');
  const playing = deck.classList.contains('playing'), loud = deck.classList.contains('loud');
  const go = !(playing && loud);
  if (!loud) $('studio-sound').click(); else $('studio-play').click();
  say(go ? 'Here we go!' : 'Paused. Come back soon.');
  if (go) setTimeout(() => deck.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }), calm ? 0 : 380);
});
new MutationObserver(() => { pose(); pal.setAttribute('aria-label', deck.classList.contains('playing') && deck.classList.contains('loud') ? 'Pause the studio film' : 'Play the studio film with sound'); }).observe(deck, { attributeFilter: ['class'] });

/* ---------- the summary: each word lights up as the line scrolls through the screen ---------- */
const line = $('sum-title'), words = [];
(function split(node) {
  for (const n of [...node.childNodes]) {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) f.append(p); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; f.append(s); words.push(s); } });
      n.replaceWith(f);
    } else split(n);
  }
})(line);
const marks = [...line.querySelectorAll('b, em')];
let lit = -1;
function light() {
  const r = line.getBoundingClientRect(), vh = innerHeight;
  const p = calm ? 1 : clamp((vh * .88 - r.top) / (r.height + vh * .38));
  const n = Math.round(p * words.length);
  if (n === lit) return; lit = n;
  words.forEach((w, i) => w.classList.toggle('on', i < n));
  marks.forEach(m => m.classList.toggle('on', [...m.querySelectorAll('.w')].every(w => w.classList.contains('on'))));
}
let ask = false;
addEventListener('scroll', () => { if (!ask) { ask = true; requestAnimationFrame(() => { ask = false; light(); }); } }, { passive: true });
addEventListener('resize', light); light();

/* ---------- the length dial: six seconds to forty-five minutes, with a detent at each format ---------- */
const STOPS = [
  ['6 sec', 'Bumper', 'Done before the skip button shows up.', 6],
  ['15 sec', 'Reel', 'One thumb, one stop.', 15],
  ['30 sec', 'TV spot', 'Prime time, no film crew.', 30],
  ['60 sec', 'Brand ad', 'A whole story in a minute.', 60],
  ['3 min', 'Brand film', 'Room for a world and the people in it.', 180],
  ['5 min 12 sec', 'Our studio film', 'Our showtime film. Go on, press play.', 312],
  ['45 min', 'YAILIANS, our feature', 'Aliens attack Bangalore. All 45 minutes of it.', 2700],
];
const box = $('len'), dial = $('len-dial'), bars = $('len-bars'), head = $('len-head');
const N = innerWidth < 600 ? 32 : 56, cells = [];
for (let i = 0; i < N; i++) {
  const b = document.createElement('i'), t = i / (N - 1);
  b.style.setProperty('--h', (22 + 78 * Math.pow(t, .8) * (.82 + .18 * Math.sin(i * 1.7) * Math.sin(i * .43))).toFixed(1) + '%');
  bars.insertBefore(b, head); cells.push(b);
}
let shown = -1, lastBar = -1, held = false, anim = 0;
function draw(v, sound) {
  const f = v / 6, k = Math.round(f * (N - 1));
  head.style.setProperty('--x', (f * 100).toFixed(2) + '%');
  if (k !== lastBar) { if (sound && lastBar >= 0) fx.tick(); cells.forEach((c, i) => { c.classList.toggle('on', i <= k); c.classList.toggle('tip', i === k); }); lastBar = k; }
  const s = Math.round(v);
  if (s !== shown) {
    shown = s; const [t, name, note] = STOPS[s];
    $('len-time').textContent = t; $('len-name').textContent = name; $('len-note').textContent = note;
    dial.setAttribute('aria-valuetext', `${t}, ${name}`);
    if (sound) { fx.stop(); say(note, 2600); }
  }
}
function glide(to, sound = true) {           // spring the head onto a format
  cancelAnimationFrame(anim); const from = +dial.value, t0 = performance.now(), d = calm ? 1 : 420;
  (function f(n) { const t = clamp((n - t0) / d), e = 1 - Math.pow(1 - t, 3), v = from + (to - from) * e; dial.value = v; draw(v, sound); if (t < 1) anim = requestAnimationFrame(f); })(t0);
}
dial.addEventListener('pointerdown', () => { au(); held = true; box.classList.add('held'); cancelAnimationFrame(anim); });
dial.addEventListener('input', () => { au(); draw(+dial.value, true); });
const letGo = () => { if (!held) return; held = false; box.classList.remove('held'); glide(Math.round(+dial.value)); };
dial.addEventListener('pointerup', letGo); dial.addEventListener('pointercancel', letGo); dial.addEventListener('change', () => { held = true; letGo(); });
dial.addEventListener('keydown', e => {
  const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d) return;
  e.preventDefault(); au(); glide(clamp(Math.round(+dial.value) + d, 0, 6));
});
// the two lengths named in the summary move the dial to that end
line.querySelectorAll('b[data-to]').forEach(b => {
  const go = () => { au(); glide(+b.dataset.to); };
  b.addEventListener('click', go); b.addEventListener('mouseenter', () => glide(+b.dataset.to, !!ac));
});
draw(+dial.value, false);
})();
