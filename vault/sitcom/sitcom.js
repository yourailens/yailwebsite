// The Cast of YAIL, same UI as the original site: three views (the show, episodes, the cast) in one dark app.
(() => {
const D = window.COYAIL, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const pad = n => String(n).padStart(2, '0');
const big = () => innerWidth * devicePixelRatio > 1500;

/* sound: a soft tick on every choice */
let ac;
function tick(f = 1500) {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  ac.state === 'suspended' && ac.resume();
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 2, t + .06);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .07);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .1);
}

/* ---------- episode lists ---------- */
const plate = e => `<span class="plate"><img src="${e.logo}" alt=""><span><i>SPEC AD</i><b>${e.brand}</b></span></span>`;
const thumb = e => `<span class="ep-th"><img src="${e.poster}" alt="" width="960" height="720" loading="lazy" decoding="async">${e.brand ? plate(e) : `<span class="ep-no xh">${pad(e.no)}</span>`}</span>`;
const sub = e => e.brand ? 'Spec ad' : `Episode ${pad(e.no)}`;
$('rail-eps').innerHTML = D.eps.map(e => `<li><button class="ep" type="button" data-slug="${e.slug}">${thumb(e)}<span class="ep-t">${esc(e.title)}</span><span class="ep-s">${sub(e)}</span></button></li>`).join('');
$('grid-eps').innerHTML = D.eps.map(e => `<li><button class="ep" type="button" data-slug="${e.slug}" data-go="1">${thumb(e)}<span class="ep-t">${esc(e.title)}</span><span class="ep-s">${sub(e)}, ${e.len}</span><span class="ep-d">${esc(e.d)}</span></button></li>`).join('');

/* ---------- player ---------- */
const v = $('v'), frame = $('frame'), bar = $('bar');
let cur = D.eps[0], idle;
function load(e, play) {
  cur = e;
  v.pause(); v.removeAttribute('src'); v.load();
  frame.classList.remove('started', 'playing');
  $('poster').src = e.poster;
  $('now').textContent = e.title;
  const p = $('plate'); p.hidden = !e.brand;
  if (e.brand) { p.querySelector('img').src = e.logo; p.querySelector('b').textContent = e.brand; }
  document.querySelectorAll('.ep').forEach(b => b.toggleAttribute('aria-current', b.dataset.slug === e.slug));
  paint(0, 0);
  if (play) start();
}
function start() {
  if (!v.src) v.src = `${D.films}${cur.slug}/v1-${big() ? 1080 : 720}.mp4`;
  frame.classList.add('started'); v.play().catch(() => {});
}
const time = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
function paint(t, d) {
  const k = d ? t / d * 100 : 0;
  bar.querySelector('i').style.width = k + '%'; bar.querySelector('b').style.left = k + '%';
  bar.setAttribute('aria-valuenow', Math.round(k)); $('tc').textContent = `${time(t)} / ${time(d || 0)}`;
}
v.addEventListener('timeupdate', () => paint(v.currentTime, v.duration));
v.addEventListener('play', () => { frame.classList.add('playing'); $('tog-p').setAttribute('d', 'M3 1.5h3v11H3zM8 1.5h3v11H8z'); $('tog').ariaLabel = 'Pause'; nudge(); });
v.addEventListener('pause', () => { frame.classList.remove('playing'); $('tog-p').setAttribute('d', 'M3 1.5v11L12.5 7z'); $('tog').ariaLabel = 'Play'; });
v.addEventListener('ended', () => { const i = D.eps.indexOf(cur); if (i < D.eps.length - 1) load(D.eps[i + 1], true); });
$('play').addEventListener('click', () => { tick(); start(); });
$('tog').addEventListener('click', () => { tick(); v.paused ? v.play() : v.pause(); });
v.addEventListener('click', () => { v.paused ? v.play() : v.pause(); });
$('mute').addEventListener('click', () => { tick(); v.muted = !v.muted; $('mute').style.opacity = v.muted ? .5 : 1; $('mute').ariaLabel = v.muted ? 'Unmute' : 'Mute'; });
$('fs').addEventListener('click', () => { tick(); document.fullscreenElement ? document.exitFullscreen() : (frame.requestFullscreen?.() || v.webkitEnterFullscreen?.()); });
function seek(x) { const r = bar.getBoundingClientRect(); if (v.duration) v.currentTime = Math.max(0, Math.min(1, (x - r.left) / r.width)) * v.duration; }
bar.addEventListener('pointerdown', e => { seek(e.clientX); bar.setPointerCapture(e.pointerId); const mv = ev => seek(ev.clientX); bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', () => bar.removeEventListener('pointermove', mv), { once: true }); });
bar.addEventListener('keydown', e => { if (e.key === 'ArrowRight') v.currentTime += 5; if (e.key === 'ArrowLeft') v.currentTime -= 5; });
function nudge() { frame.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => frame.classList.add('idle'), 2200); }
frame.addEventListener('pointermove', nudge);
document.addEventListener('keydown', e => { if (e.key === ' ' && !$('show').hidden && e.target === document.body) { e.preventDefault(); frame.classList.contains('started') ? (v.paused ? v.play() : v.pause()) : start(); } });

document.addEventListener('click', e => {
  const b = e.target.closest('.ep'); if (!b) return;
  tick(); load(D.eps.find(x => x.slug === b.dataset.slug), true);
  if (b.dataset.go) location.hash = '#show';
});

/* ---------- the cast ---------- */
const NOTES = [['connection', 'How it sits in them'], ['hurts', 'What hurts'], ['pattern', 'The difficult pattern'], ['loves', 'How they love'], ['growth', 'Where they could grow'], ['revealing_moment', 'A revealing moment']];
$('chips').innerHTML = D.people.map(p => `<li><button class="chip" type="button" data-id="${p.id}" aria-pressed="false"><img src="img/${p.id}.webp?v=2" alt="" width="32" height="40"><b>${p.name}</b></button></li>`).join('');
function person(id, anim) {
  const p = D.people.find(x => x.id === id), desk = $('desk');
  const fill = () => {
    $('p-img').src = `img/${p.id}.webp?v=2`; $('p-img').alt = p.name;
    $('p-name').textContent = p.name; $('p-epi').textContent = p.epithet; $('p-wound').textContent = p.wound_title;
    $('p-notes').innerHTML = NOTES.map(([k, l]) => `<div><dt>${l}</dt><dd>${esc(p[k])}</dd></div>`).join('');
    document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.id === id));
    desk.classList.remove('swap');
  };
  if (anim) { desk.classList.add('swap'); setTimeout(fill, 180); } else fill();
}
$('chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { tick(1100); person(c.dataset.id, true); } });
person(D.people[0].id);

/* ---------- views and the menu ---------- */
const views = ['show', 'episodes', 'cast'];
function route() {
  const h = location.hash.slice(1), at = views.includes(h) ? h : 'show';
  views.forEach(id => { $(id).hidden = id !== at; });
  document.querySelectorAll('#cnav a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + at));
  if (at !== 'show') v.pause();
  document.body.classList.remove('menu-open');
}
addEventListener('hashchange', route);
document.querySelectorAll('#cnav a, .rail-logo, .now').forEach(a => a.addEventListener('click', () => tick()));
$('burger').addEventListener('click', () => document.body.classList.add('menu-open'));
$('x').addEventListener('click', () => document.body.classList.remove('menu-open'));
$('scrim').addEventListener('click', () => document.body.classList.remove('menu-open'));
load(D.eps[0]); route();
})();
