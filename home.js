// Homepage: giant letters and the hanging sign, then the studio player below.
(() => {
const S3 = 'https://yourailens.s3.ap-south-1.amazonaws.com/website';
const $ = id => document.getElementById(id), body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-aspect-ratio: 1/1)');
const lite = calm || navigator.connection?.saveData;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
let z = 0, past = false;
const hero = $('hero'), stage = $('stage'), rig = $('rig'), sign = $('sign'), land = $('highlights');

/* ---------- scroll: a plain page, the hero just scrolls away ---------- */
let vw, vh;
function measure() { vw = stage.clientWidth; vh = stage.clientHeight; }
function paint() {
  past = scrollY > hero.offsetHeight - 80;
  z = clamp(scrollY / Math.max(1, vh));
  body.classList.toggle('page', past);
  document.querySelector('meta[name=theme-color]').content = past ? '#f4f7ff' : '#d5dfff';
}
/* ---------- the sign: a pendulum you can push, grab and throw ---------- */
let ang = calm ? 0 : 3.5, spin = 0, drop = calm ? 0 : 1, fall = 0, swinging = false, last = 0, grab = null, px = 0, pt = 0, sy = scrollY;
function hang() {
  const up = drop; rig.style.visibility = up >= 1 ? 'hidden' : '';
  rig.style.transform = `translateY(${(-up * 115).toFixed(2)}%) rotate(${ang.toFixed(3)}deg)`;
}
const crew = $('crew'), hand = matchMedia('(max-width:820px),(pointer:coarse)').matches && !navigator.connection?.saveData;
const pics = hand && window.CastPics?.(crew, Object.assign(['home/crew-calm.webp', 'home/crew-fall-a.webp', 'home/crew-fall-b.webp'], { a: 1900, b: 5900 }));
const cast = pics || (lite ? null : window.Cast?.(crew, ['home/crew-calm.mp4', 'home/crew-fall.mp4'], 16 / 9));
if (calm && pics) pics.once();
let idle = 0, shove = 0;   // the first fall comes as the sign lands
const fit = () => cast?.size(crew.offsetWidth);
const act = () => { if (cast?.scene()) { idle = rnd(14, 18); spin += spin < 0 ? -5 : 5; } };
const rnd = (a, b) => a + Math.random() * (b - a);
const awake = () => z < .35 && !past && !document.hidden && !document.querySelector('dialog[open]');
function swing(n) {
  const dt = Math.min(.033, (n - last) / 1000 || .016); last = n;
  if (drop || fall) { fall += (-drop * 90 - fall * 13) * dt; drop += fall * dt; if (Math.abs(drop) < .002 && Math.abs(fall) < .01) drop = fall = 0; }
  if (!grab) { spin += (-ang * 15 - spin * .85) * dt; ang = clamp(ang + spin * dt, -5.5, 5.5); }
  if (cast && cast.draw(dt) && Math.abs(drop) < .12 && (idle -= dt) < 0) act();
  hang(); swinging = awake() && (!!cast || !!grab || !!drop || Math.abs(ang) > .02 || Math.abs(spin) > .05); if (swinging) requestAnimationFrame(swing); else { cast?.pause(); if (!grab && !drop) { ang = spin = 0; hang(); } }
}
const wake = () => { if (!calm && !swinging && awake()) { swinging = true; last = performance.now(); cast?.play(); requestAnimationFrame(swing); } };
const push = v => { if (calm) return; spin = clamp(spin + v, -20, 20); shove = Math.abs(v) + shove * .8; wake(); if (shove > 5 && !drop) { shove = 0; act(); } };
const over = e => { const r = sign.getBoundingClientRect(), t = cast ? crew.offsetWidth * .18 : 14; return z < .2 && e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - t && e.clientY < r.bottom + 14; };
stage.addEventListener('pointermove', e => {
  const dt = Math.max(8, e.timeStamp - pt), v = (e.clientX - px) / dt; px = e.clientX; pt = e.timeStamp;
  if (grab) { const a = clamp(grab.a - (e.clientX - grab.x) / grab.len * 57.3, -5.5, 5.5); spin = clamp(mix(spin, (a - ang) / dt * 1000, .5), -20, 20); ang = a; return; }
  if (e.pointerType !== 'mouse') return; const on = over(e); stage.style.cursor = on ? 'grab' : '';
  if (on && dt < 90) push(-clamp(v, -3, 3) * .7);
});
stage.addEventListener('pointerdown', e => {
  if (calm || !over(e) || e.target.closest('button,a')) return; const r = sign.getBoundingClientRect();
  if (e.pointerType !== 'mouse') return push(e.clientX < r.left + r.width / 2 ? -13 : 13);
  e.preventDefault(); grab = { x: e.clientX, a: ang, len: r.bottom + vh * .45 }; stage.setPointerCapture(e.pointerId); stage.style.cursor = 'grabbing'; push(0);
});
const letGo = () => { if (grab) { grab = null; stage.style.cursor = ''; push(0); act(); } };
stage.addEventListener('pointerup', letGo); stage.addEventListener('pointercancel', letGo);
document.addEventListener('visibilitychange', wake); document.addEventListener('close', () => setTimeout(wake), true);
addEventListener('scroll', () => { const d = scrollY - sy; sy = scrollY; if (z < .3) push(clamp(d, -60, 60) * .025); }, { passive: true });

let tick = false; const ask = () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; paint(); }); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', () => { measure(); fit(); ask(); });
$('go').onclick = () => land.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });

/* ---------- work, cast, brief, player ---------- */
const FILMS = [
  ['wild-wild-west', 'Wild Wild West', 'A standoff at the petrol pump. Both of them draw their phones.'],
  ['bengaluru-tech-summit', 'Bengaluru Tech Summit', 'A robot lands in Bengaluru and goes to the summit like everyone else.'],
  ['extra-fries', 'Extra Fries', 'He locks himself in the bathroom to finish his fries in peace.'],
  ['pickleball', 'Pickleball', 'A paddle launch, played like a superpower.'],
  ['yailians', 'YAILIANS', 'The trailer for our first 45-minute film. Aliens attack Bangalore.'],
  ['done-and-dusted', 'Done &amp; Dusted', 'Something is living in the dust. She has a vacuum cleaner.'],
  ['fluidity-of-colors', 'Fluidity of Colors', 'One dancer, one very large brush, every colour in the tin.'],
  ['fine-sugar', 'Fine Sugar', 'It looks like a deal going wrong. It’s just sugar.'],
  ['power-changes-everything', 'Power Changes Everything', 'One power bank at a festival makes a lot of new friends.'],
  ['the-mattress-ad', 'The Mattress Ad', 'The curtains, the blender, the shouting. She sleeps through all of it.'],
  ['the-cast-of-yail', 'The Cast of YAIL', 'A sitcom about six people and one floor above a cafe.'],
  ['love-at-first-bite', 'Love at First Bite', 'Vampires brush too.', 720],
  ['ice-age-good-taste', 'Ice Age, Good Taste', 'A diamond, as found.', 720],
  ['let-it-dry', 'Let it Dry', 'Lipstick between rounds.', 720],
  ['sweet-interrogation', 'Sweet Interrogation', 'He’ll talk for chocolate.', 720],
  ['dinner-settled', 'Dinner Settled', 'She wanted broccoli.', 720],
  ['space-colony', 'Action on a Space Colony', 'A bad day off-world.', 720],
];

const filmSrc = n => {
  const only = FILMS.find(x => x[0] === n)?.[3];
  return `${S3}/films/${n}/v1-${only || (innerWidth * devicePixelRatio > 1500 ? 1080 : 720)}.mp4`;
};
const hold = () => { studio?.pause(); };
const carry = () => {
  if (document.hidden || document.querySelector('dialog[open]')) return;
  paint(); playVisible();
};
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'), f = e.target.closest('[data-film]'), d = e.target.closest('dialog'), jump = e.target.closest('a[href^="#"]');
  if (o) { const id = o.dataset.open; $('menu').close(); hold(); $(id).showModal(); }
  else if (f) {
    hold(); goWatch(f.dataset.film);
  }
  else if (d && e.target.closest('.close')) d.close();
  else if (jump) $('menu').close();
});
$('player').addEventListener('close', () => { const v = $('pv'); v.pause(); v.removeAttribute('src'); v.load(); });
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', carry));
document.addEventListener('visibilitychange', () => document.hidden ? hold() : carry());
$('form').addEventListener('submit', e => {
  e.preventDefault();
  location.href = `mailto:imagine@yailstudios.com?subject=${encodeURIComponent('Make this real: ' + $('who').value)}&body=${encodeURIComponent($('idea').value + '\n\n' + $('who').value)}`;
});

/* ---------- studio film player: custom controls, no download ---------- */
const studioBox = $('studio'), studio = $('studiofilm'), seek = $('studio-seek');
const LONG = 311.7, len = () => studio.duration || LONG, mmss = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;
let studioWant = false, studioHeard = false, seeking = false, studioSeen = false;
studio.controls = false;
studio.setAttribute('controlsList', 'nodownload noplaybackrate noremoteplayback');
document.addEventListener('contextmenu', e => { if (e.target.closest('#studio, #studiofilm')) e.preventDefault(); });
studio.addEventListener('dragstart', e => e.preventDefault());
function loadStudio() {
  if (!studio.src) studio.src = `${S3}/films/studio-film/v1-${innerWidth * devicePixelRatio > 1500 ? 1080 : 720}.mp4`;
}
function drawSeek(t) {
  seek.style.setProperty('--p', t / len() * 100 + '%');
  $('studio-time').textContent = `${mmss(t)} / ${mmss(len())}`;
  seek.setAttribute('aria-valuetext', `${mmss(t)} of ${mmss(len())}`);
}
function studioSync() {
  const run = studioWant && studioSeen && !document.hidden && !document.querySelector('dialog[open]');
  if (run) { loadStudio(); studio.play().catch(() => { studioWant = false; studioSync(); }); }
  else studio.pause();
  studioBox.classList.toggle('playing', studioWant);
  studioBox.classList.toggle('loud', !studio.muted);
  $('studio-play').setAttribute('aria-label', studioWant ? 'Pause the studio film' : 'Play the studio film');
  $('studio-hit').setAttribute('aria-label', studioWant ? 'Pause the studio film' : 'Play the studio film');
  $('studio-sound').setAttribute('aria-pressed', !studio.muted);
  $('studio-sound').setAttribute('aria-label', studio.muted ? 'Turn sound on' : 'Turn sound off');
}
function toggleStudio() { studioWant = !studioWant; if (studioWant) loadStudio(); studioSync(); }
$('studio-play').onclick = $('studio-hit').onclick = studio.onclick = toggleStudio;
$('studio-sound').onclick = () => {
  studio.muted = !studio.muted;
  if (!studio.muted) studioHeard = studioWant = true;
  studioSync();
};
studio.addEventListener('timeupdate', () => { if (!seeking) { seek.value = studio.currentTime / len() * 1000; drawSeek(studio.currentTime); } });
studio.addEventListener('loadedmetadata', () => drawSeek(studio.currentTime));
studio.addEventListener('ended', () => { studioWant = false; studioSync(); });
seek.addEventListener('input', () => { seeking = true; const t = seek.value / 1000 * len(); drawSeek(t); });
seek.addEventListener('change', () => { loadStudio(); studio.currentTime = Math.min(seek.value / 1000 * len(), len() - .1); seeking = false; });
seek.addEventListener('keydown', e => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d) { e.preventDefault(); loadStudio(); studio.currentTime = Math.min(len() - .1, Math.max(0, studio.currentTime + d)); } });
$('studio-full').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (studioBox.requestFullscreen) studioBox.requestFullscreen().catch(() => {});
  else if (studio.webkitEnterFullscreen) studio.webkitEnterFullscreen();
};
document.addEventListener('fullscreenchange', () => { $('studio-full').setAttribute('aria-label', document.fullscreenElement ? 'Leave full screen' : 'Full screen'); });
drawSeek(0);

function playVisible() { studioSync(); }
const watch = (el, set) => new IntersectionObserver(([e]) => { set(e.isIntersecting && e.intersectionRatio > .2); playVisible(); }, { threshold: [0, .2, .5] }).observe(el);
watch(studioBox, v => studioSeen = v);
/* the film starts on its own (muted, as browsers require) and plays whenever it is on screen; sound is one tap away */
if (!lite) { studioWant = true; addEventListener('load', () => { loadStudio(); studio.preload = 'auto'; studioSync(); }, { once: true }); }

/* ---------- start ---------- */
measure(); fit(); paint();
const art = new Image(); art.src = `home/sign-${wide.matches ? 'wide' : 'tall'}.avif`; art.decode().catch(() => {}).then(() => push(0));
})();
