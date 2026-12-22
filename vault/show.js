// Show pages inside the Vault: the stage plays its film silently, clips preview on hover and open in the player,
// cast cards flip, and the jump bar follows the section you are on.
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const big = () => innerWidth * devicePixelRatio > 1500;

/* sound */
let ac, out, noise;
function wake() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
}
function env(g, t, p, a, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, p, d, { type = 'sine', to, at = 0 } = {}) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, p, .002, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
function hiss(f, p, d, { q = 1, at = 0 } = {}) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.value = f; env(g, t, p, .002, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + d + .05); }
const fx = {
  tap() { hiss(2600, .4, .025, { q: 1.4 }); tone(1500, .1, .045, { type: 'triangle' }); tone(160, .35, .06, { to: 80 }); },
  flip(back) { hiss(1400, .22, .16, { q: .7 }); tone(back ? 640 : 480, .08, .12, { type: 'triangle', to: back ? 420 : 720 }); tone(120, .25, .07, { to: 70, at: .12 }); },
};

/* the stage film */
const stage = $('.stage'), sv = stage?.querySelector('video');
let held = false, seen = true;
function runStage() { if (!sv || still || held || !seen) return; if (!sv.src) { sv.src = stage.dataset.video; sv.addEventListener('playing', () => stage.classList.add('playing'), { once: true }); } sv.play().catch(() => {}); }
if (stage) new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? runStage() : sv.pause(); }, { threshold: .2 }).observe(stage);

/* player */
let live;
function stopPreview() { if (!live) return; live.pause(); live.parentElement.classList.remove('on'); live = null; }
function watch(src) {
  stopPreview(); held = true; sv?.pause();
  const v = $('#pv'); v.src = src.replace('%', big() ? 1080 : 720); $('#player').showModal(); v.play().catch(() => {});
}
$('#player').addEventListener('close', () => { held = false; runStage(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { wake(); fx.tap(); goWatch(b.dataset.v); } });

/* hover previews */
if (!touch && !still) $$('.clip[data-p]').forEach(c => {
  const v = c.querySelector('video'); let t;
  c.addEventListener('pointerenter', () => { t = setTimeout(() => {
    if ($('dialog[open]')) return; stopPreview(); if (!v.src) v.src = c.dataset.p; v.currentTime = 0; live = v;
    v.play().then(() => v === live && c.classList.add('on')).catch(() => {});
  }, 200); });
  c.addEventListener('pointerleave', () => { clearTimeout(t); if (live === v) stopPreview(); });
});

/* cast cards flip */
$$('.who').forEach(w => w.addEventListener('click', () => {
  const open = w.getAttribute('aria-expanded') !== 'true';
  w.setAttribute('aria-expanded', open); wake(); fx.flip(open);
}));

/* jump bar follows the section you are on */
const links = $$('.jump a'), secs = links.map(a => $(a.hash));
let on = -1;
function spy() {
  const y = innerHeight * .4; let i = -1;
  secs.forEach((s, k) => { if (s.getBoundingClientRect().top < y) i = k; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = secs.length - 1;
  if (i !== on) { on = i; links.forEach((a, k) => a.toggleAttribute('aria-current', k === i)); }
}
let r; addEventListener('scroll', () => { if (!r) r = requestAnimationFrame(() => { r = 0; spy(); }); }, { passive: true });
links.forEach((a, k) => a.addEventListener('click', e => { e.preventDefault(); wake(); fx.tap(); secs[k].scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); history.replaceState(null, '', a.hash); }));
spy();
})();
