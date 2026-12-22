// The 4K section: a resolution dial that sharpens the poster from 240p to 4K, then plays the promo inline with sound.
(() => {
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sec = $('uhd'), cv = $('uhd-canvas'), cx = cv.getContext('2d'), range = $('uhd-range'), screen = $('uhd-screen');
const NAMES = ['240p', '480p', '720p', '1080p', '4K'], WIDE = [22, 44, 110, 300, 1280];
const steps = [...$('uhd-steps').children];

/* ---------- sound ---------- */
let ac, out;
function au() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination); }
function tone(f, p, d, { type = 'sine', to, at = 0 } = {}) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .05);
}
const tick = i => { tone(500 + i * 260, .16, .07, { type: 'triangle' }); tone(160, .25, .08, { to: 90 }); navigator.vibrate?.(6); };
const shine = () => { [880, 1320, 1760, 2640].forEach((f, i) => tone(f, .1, .35, { at: i * .05 })); };

/* ---------- the picture ---------- */
const img = new Image(); img.src = 'home/uhd.webp';
const small = document.createElement('canvas'), sx = small.getContext('2d');
let v = 0, lastStep = 0, ready = false;
function draw() {
  if (!ready) return;
  const k = Math.min(3.999, v), i = Math.floor(k), f = k - i;
  const w = v >= 4 ? 1280 : Math.round(WIDE[i] * Math.pow(WIDE[i + 1] / WIDE[i], f * f * f));
  if (w >= 1280) { cx.imageSmoothingEnabled = true; cx.drawImage(img, 0, 0, 1280, 720); return; }
  const h = Math.max(1, Math.round(w * 9 / 16)); small.width = w; small.height = h;
  sx.imageSmoothingEnabled = true; sx.drawImage(img, 0, 0, w, h);
  cx.imageSmoothingEnabled = false; cx.drawImage(small, 0, 0, w, h, 0, 0, 1280, 720);
}
function set(x, sound = true) {
  v = Math.max(0, Math.min(4, x)); range.value = v; sec.style.setProperty('--v', v);
  const s = Math.round(v); $('uhd-res').textContent = NAMES[Math.floor(v + .02)] ?? '4K';
  steps.forEach((el, i) => el.classList.toggle('on', i <= Math.floor(v + .02)));
  const st = Math.floor(v + .02);
  if (st !== lastStep) { if (sound) { tick(st); if (st === 4) shine(); } lastStep = st; }
  const sharp = v >= 3.98; sec.classList.toggle('sharp', sharp);
  $('uhd-play-say').textContent = sharp ? 'Play with sound' : 'Slide to 4K';
  draw();
}
img.decode().then(() => { ready = true; draw(); }).catch(() => {});

let glideT;
function glide(to, ms = 500, then) {
  cancelAnimationFrame(glideT); const from = v, t0 = performance.now();
  const step = n => { const p = calm ? 1 : Math.min(1, (n - t0) / ms), e = 1 - Math.pow(1 - p, 3); set(from + (to - from) * e); if (p < 1) glideT = requestAnimationFrame(step); else then?.(); };
  glideT = requestAnimationFrame(step);
}
range.addEventListener('pointerdown', () => { au(); cancelAnimationFrame(glideT); sec.classList.remove('hint'); });
range.addEventListener('input', () => set(+range.value));
range.addEventListener('change', () => glide(Math.round(v), 260));
range.addEventListener('keydown', e => { if (['ArrowRight', 'ArrowUp'].includes(e.key)) { e.preventDefault(); au(); glide(Math.min(4, Math.round(v) + 1), 260); } if (['ArrowLeft', 'ArrowDown'].includes(e.key)) { e.preventDefault(); au(); glide(Math.max(0, Math.round(v) - 1), 260); } });

/* ---------- play inline ---------- */
let frame;
$('uhd-play').addEventListener('click', () => {
  au(); document.getElementById('studiofilm')?.pause();
  const go = () => {
    frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/HYqvkOjs8Mg?autoplay=1&rel=0&modestbranding=1&playsinline=1&vq=hd2160&enablejsapi=1';
    frame.title = 'Art Through the Lens of AI'; frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; frame.allowFullscreen = true;
    screen.appendChild(frame); sec.classList.add('on');
  };
  if (v < 3.98) glide(4, 650, () => setTimeout(go, 250)); else go();
});
new IntersectionObserver(([e]) => {
  if (!e.isIntersecting && frame) frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
  if (e.isIntersecting && !sec.dataset.hi && v === 0) { sec.dataset.hi = 1; sec.classList.add('hint'); }
}, { threshold: .4 }).observe(sec);
set(0, false);
})();
