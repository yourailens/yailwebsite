// The reaction cam: four films in a grid, and the red-haired girl with her popcorn reacting to whichever one you point at.
// Click a film to watch it full screen with sound; she tosses popcorn when you come back.
(() => {
const $ = id => document.getElementById(id);
const S3 = 'https://yourailens.s3.ap-south-1.amazonaws.com/website';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const big = () => innerWidth * (devicePixelRatio || 1) > 1500;
const FILMS = [
  { name: 'Montage', tag: 'Reel', len: '1:02', poster: 'home/wk-montage.webp', prev: `${S3}/hero/v3/trailer-1120.mp4`, full: () => `${S3}/hero/v3/trailer-${big() ? 1920 : 1120}.mp4`, face: 'wow', line: 'Wait. WHAT.' },
  { name: 'The Mattress Ad', tag: 'Ad film', len: '0:30', poster: 'home/wk-the-mattress-ad.webp', slug: 'the-mattress-ad', face: 'yawn', line: 'Yawn. Kidding, it is great.' },
  { name: 'Power Changes Everything', tag: 'Ad film', len: '0:49', poster: 'home/wk-power-changes-everything.webp', slug: 'power-changes-everything', face: 'pumped', line: 'Let us gooo!' },
  { name: 'Extra Fries', tag: 'Ad film', len: '0:52', poster: 'home/wk-extra-fries.webp', slug: 'extra-fries', face: 'laugh', line: 'His face. HIS FACE.' },
];
FILMS.forEach(f => { if (f.slug) { f.prev = `${S3}/films/${f.slug}/v1-720.mp4`; f.full = () => `${S3}/films/${f.slug}/v1-${big() ? 1080 : 720}.mp4`; } });

/* ---------- sound ---------- */
let ac, out;
function au() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.createDynamicsCompressor()).connect(ac.destination); }
function tone(f, p, d, { type = 'sine', to, at = 0 } = {}) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .05);
}
const fx = {
  pop(at = 0) { tone(900 + Math.random() * 500, .12, .04, { type: 'triangle', to: 400, at }); },
  react(k) { ({ wow: () => { tone(500, .12, .35, { to: 900 }); }, yawn: () => { tone(380, .1, .6, { to: 180 }); }, pumped: () => { tone(660, .12, .1); tone(990, .12, .14, { at: .08 }); }, laugh: () => { [0, .1, .2].forEach(a => tone(720 - a * 300, .1, .08, { at: a })); } })[k]?.(); },
  pick() { tone(880, .14, .1); tone(1320, .12, .16, { at: .07 }); navigator.vibrate?.(8); },
};
addEventListener('pointerdown', au, { once: true, capture: true });

/* ---------- the grid ---------- */
const sec = $('work'), grid = $('tiles'), cam = $('cam'), say = $('cam-say');
const faces = Object.fromEntries([...cam.querySelectorAll('.face')].map(i => [i.dataset.f, i]));
const tiles = FILMS.map((f, i) => {
  const b = document.createElement('button'); b.className = 'tile'; b.type = 'button';
  b.setAttribute('aria-label', `Watch ${f.name} with sound`);
  b.innerHTML = `<span class="mount"><img src="${f.poster}" alt="" width="960" height="540" loading="lazy" decoding="async"><video muted loop playsinline preload="none"></video><span class="tag">${f.tag}</span><span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span></span><span class="name"><b>${f.name}</b><em>${f.len}</em></span>`;
  grid.appendChild(b); return b;
});

/* ---------- her face ---------- */
let talkT;
function show(k) { Object.entries(faces).forEach(([n, img]) => img.classList.toggle('on', n === k)); cam.classList.remove('bop'); void cam.offsetWidth; cam.classList.add('bop'); }
const talk = (t, ms = 2200) => { say.textContent = t; cam.classList.add('talk'); clearTimeout(talkT); talkT = setTimeout(() => cam.classList.remove('talk'), ms); };

/* ---------- point at a film ---------- */
let cur = -1, seen = false, backT;
function peek(i) {
  if (i === cur) return; cur = i; clearTimeout(backT);
  tiles.forEach((t, k) => t.classList.toggle('on', k === i)); grid.classList.toggle('peek', i >= 0);
  if (i >= 0) { const f = FILMS[i]; show(f.face); fx.react(f.face); talk(f.line, 1800); }
  else backT = setTimeout(() => show('base'), 350);
  preview();
}
function preview() {
  tiles.forEach((t, k) => { const v = t.querySelector('video'); if (k === cur && seen && !document.hidden && !calm) { if (!v.src) v.src = FILMS[k].prev; v.play().then(() => v.classList.add('on')).catch(() => {}); } else { v.pause(); v.classList.remove('on'); } });
}
tiles.forEach((t, i) => {
  t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') peek(i); });
  let touchPick = false;
  t.addEventListener('pointerdown', e => { touchPick = e.pointerType !== 'mouse' && cur !== i; });
  t.addEventListener('focus', () => { if (!touchPick) peek(i); });
  t.addEventListener('click', () => { if (touchPick) { touchPick = false; peek(i); return; } peek(i); watch(i); }); // on touch, first tap picks, second tap watches
});
grid.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') peek(-1); });
if (!calm) sec.addEventListener('pointermove', e => { const r = cam.getBoundingClientRect(); cam.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); cam.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });

/* ---------- popcorn ---------- */
const corn = $('corn');
function toss(n = 14) {
  if (calm) return;
  for (let k = 0; k < n; k++) {
    const i = document.createElement('i'), s = 8 + Math.random() * 8;
    i.style.cssText = `--s:${s}px;--x:${(Math.random() - .5) * 260}px;--y:${-120 - Math.random() * 180}px;--r:${(Math.random() - .5) * 720}deg;--t:${.9 + Math.random() * .5}s;animation-delay:${k * 25}ms`;
    corn.appendChild(i); setTimeout(() => i.remove(), 1800); fx.pop(k * .025);
  }
}

/* ---------- full screen with sound, no download ---------- */
const view = $('booth-view'), screen = $('booth-screen');
function watch(i) {
  const f = FILMS[i]; au(); fx.pick(); document.getElementById('studiofilm')?.pause();
  return goWatch(f.slug || 'montage');
  const v = document.createElement('video'); v.src = f.full(); v.controls = true; v.playsInline = true; v.autoplay = true; v.poster = f.poster;
  v.setAttribute('controlsList', 'nodownload noplaybackrate noremoteplayback'); v.disablePictureInPicture = true;
  v.addEventListener('contextmenu', e => e.preventDefault()); screen.replaceChildren(v);
  tiles.forEach(t => t.querySelector('video').pause());
  view.showModal(); v.play().catch(() => {}); view.requestFullscreen?.().catch(() => {});
}
$('booth-close').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); view.close(); });
view.addEventListener('close', () => { screen.replaceChildren(); show('pumped'); toss(); talk('Encore! Pick another.', 2400); setTimeout(() => { if (cur < 0) show('base'); }, 1600); preview(); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && view.open) view.close(); });

new IntersectionObserver(([e]) => {
  seen = e.isIntersecting; preview();
  if (seen && !sec.dataset.hi) { sec.dataset.hi = 1; setTimeout(() => talk('Pick something. I have popcorn.', 2800), 500); }
}, { threshold: .35 }).observe(sec);
document.addEventListener('visibilitychange', preview);
})();
