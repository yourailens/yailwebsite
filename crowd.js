// The crew in the front row of the theatre, seen from behind. While the film is on screen they think out loud,
// every so often they all jump up cheering, and they react when you pause, skip or unmute. Tap one to set them off.
(() => {
const box = document.getElementById('crowd'), hall = document.getElementById('hall'); if (!box) return;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fans = [...box.querySelectorAll('.bodies .fan')], tops = [...box.querySelectorAll('.thoughts .fan')]; // bodies sit behind the seat backs, thoughts float in front
fans.forEach((f, i) => { f.top = tops[i]; });
const LINES = {
  red: ['Okay, goosebumps.', 'My popcorn is gone already.', 'I forgot I was sitting.'],
  blue: ['Wait. That’s AI?', 'Nobody blink.', 'Replaying this at home.'],
  green: ['Now THAT is cinema.', 'Okay, who’s hiring these guys?', 'Best seat in the house.'],
  sky: ['That light, though.', 'Who made this?! Oh. Us.', 'New wallpaper, sorted.'],
  lilac: ['That cut was so clean.', 'Even my hat got chills.', 'Can we live in there?'],
  yellow: ['Shh. Best part.', 'Rewind. Rewind!', 'I had notes. I lost them.'],
};
const CHEERS = ['YESSS!', 'Take my money!', 'That’s OUR studio!', 'Goosebumps!', 'Give it an award!', 'Frame that!'];
const REACT = { pause: ['Hey! Who paused it?', 'Nooo. Press play!'], play: ['Okay. We’re back.'], sound: ['Finally, sound!'], mute: ['Who muted it?'], seek: ['Ooh, skipping ahead.', 'I was watching that!'] };
const any = a => a[Math.floor(Math.random() * a.length)];
const shown = () => fans.filter(f => f.offsetParent !== null);
const nth = {}, timers = new Map();
let seen = false, paused = false, beat = 0, clock = 0, last = null, quietTill = 0;

function say(f, text, ms = 2600) {
  if (!f) return;
  const b = f.top.querySelector('.say'); b.textContent = text;
  const r = f.top.getBoundingClientRect(), mid = r.left + r.width / 2, half = b.offsetWidth / 2, pad = innerWidth * .034 + 6; // keep the bubble clear of the curtains, its little dots over the head
  const off = Math.max(pad - (mid - half), Math.min(0, document.documentElement.clientWidth - pad - (mid + half)));
  b.style.translate = off + 'px 0'; b.style.setProperty('--tail', -off + 'px'); f.top.classList.add('talk');
  clearTimeout(timers.get(f)); timers.set(f, setTimeout(() => f.top.classList.remove('talk'), ms));
}
const hush = () => fans.forEach(f => { clearTimeout(timers.get(f)); f.top.classList.remove('talk'); });
const line = f => { const n = f.dataset.n; nth[n] = ((nth[n] ?? -1) + 1) % LINES[n].length; return LINES[n][nth[n]]; };
function jump(f, ms) { f.style.setProperty('--lean', (Math.random() * 5 - 2.5).toFixed(1) + 'deg'); for (const x of [f, f.top]) x.classList.add('cheer'); clearTimeout(f.t); f.t = setTimeout(() => { for (const x of [f, f.top]) x.classList.remove('cheer'); }, ms); }
function popcorn(f, n) {
  if (calm) return;
  for (let k = 0; k < n; k++) {
    const i = document.createElement('i'); i.className = 'kernel';
    i.style.cssText = `left:${40 + Math.random() * 20}%;bottom:55%;--x:${(Math.random() - .5) * 260}px;--y:${-90 - Math.random() * 130}px;--t:${.9 + Math.random() * .6}s;animation-delay:${Math.random() * .25}s`;
    f.top.appendChild(i); setTimeout(() => i.remove(), 1900);
  }
}
function cheer(text) {
  const row = shown(); if (!row.length) return; hush(); quietTill = performance.now() + 3600;
  const from = Math.floor(Math.random() * row.length);
  row.forEach((f, k) => setTimeout(() => { if (!calm) jump(f, 2100 + Math.random() * 500); }, Math.abs(k - from) * 90)); // the wave spreads from whoever starts it
  setTimeout(() => { say(row[from], text || any(CHEERS), 2300); popcorn(row[from], 12); }, 180);
  const other = row[(from + Math.ceil(row.length / 2)) % row.length];
  if (row.length > 4) setTimeout(() => say(other, any(CHEERS.filter(c => c !== row[from].top.querySelector('.say').textContent)), 1700), 900);
}
function tick() {
  if (!seen || paused || document.hidden || calm || performance.now() < quietTill) return;
  if (++beat % 4 === 0) return cheer();                       // three thoughts, then everybody goes wild
  const row = shown().filter(f => f !== last); last = any(row); say(last, line(last));
}
const start = () => { clearInterval(clock); clock = setInterval(tick, 3400); };
box.addEventListener('click', e => { const f = fans[tops.indexOf(e.target.closest('.fan-hit')?.parentElement)]; if (!f) return; quietTill = performance.now() + 2600; if (!calm) jump(f, 1500); say(f, line(f), 2200); popcorn(f, 8); });
addEventListener('theatre', e => {
  const w = e.detail; if (w === 'pause') paused = true; if (w === 'play' || w === 'sound') paused = false;
  if (!seen) return; if (w === 'end') return cheer('Encore! Again!');
  hush(); quietTill = performance.now() + 3000; say(any(shown()), any(REACT[w]), 2600);
});
new IntersectionObserver(([e]) => {
  const was = seen; seen = e.isIntersecting; if (seen === was) return;
  if (seen) { start(); setTimeout(tick, 900); } else { clearInterval(clock); hush(); }
}, { threshold: .5 }).observe(box);
})();
