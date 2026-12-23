// Watch page: our player, an up-next countdown at the end, and a ticket whose stub tears off to share the link.
(() => {
const $ = id => document.getElementById(id);
const F = JSON.parse($('film').textContent);
const big = () => innerWidth * devicePixelRatio > 1500;
const pad = n => String(n).padStart(2, '0');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- sound ---------- */
let ac, noise;
function wake() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
}
function tick(f = 1500) {
  wake(); if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 2, t + .06);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .07);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .1);
}
/* paper tearing: a run of short filtered noise bursts */
function rip() {
  wake(); if (!ac) return;
  const t0 = ac.currentTime;
  for (let k = 0; k < 9; k++) {
    const t = t0 + k * .022 + Math.random() * .01, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = 2200 + Math.random() * 2600; b.Q.value = 1.2;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .03);
    s.connect(b).connect(g).connect(ac.destination); s.start(t, Math.random() * .5); s.stop(t + .05);
  }
  navigator.vibrate?.([6, 20, 6]);
}

/* ---------- back goes where you came from, if that was on this site ---------- */
try {
  const r = document.referrer && new URL(document.referrer);
  if (r && r.origin === location.origin && !r.pathname.includes('/watch/')) $('back').href = r.pathname + r.search + r.hash;
} catch {}

/* ---------- player ---------- */
const frame = $('frame'), bar = $('bar'), v = F.yt ? tube(F.yt, $('v')) : $('v');
/* a film hosted on YouTube, dressed up to answer like a normal <video>, so the player below works the same */
function tube(id, box) {
  const O = 'https://www.youtube-nocookie.com', t = new EventTarget(), say = n => t.dispatchEvent(new Event(n));
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let f, st = -1, cur = 0, dur = F.d, mut = false, over = false, from = 0, met = false;
  const cmd = (func, args = []) => f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  const url = own => `${O}/embed/${id}?autoplay=${own ? 0 : 1}&controls=${own ? 1 : 0}&disablekb=1&fs=${own ? 1 : 0}&rel=0&playsinline=1&iv_load_policy=3&cc_load_policy=0&hl=en&enablejsapi=1&vq=hd2160&origin=${encodeURIComponent(location.origin)}`;
  function make() {
    if (!window.yailCookies?.ok()) return; // nothing loads from YouTube until the visitor says yes (cookies.js)
    if (IOS) frame.classList.add('raw'); // iPhones only start sound from a tap inside YouTube's own player
    f = document.createElement('iframe'); f.src = url(IOS); f.tabIndex = -1; f.title = document.querySelector('.wt-title').textContent;
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.addEventListener('load', () => {
      f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'wt' }), '*');
      let n = 0; const off = () => { cmd('unloadModule', ['captions']); if (++n < 8) setTimeout(off, 500); }; off();
      // some phones only start sound from a tap inside YouTube's own player: hand over to it
      setTimeout(() => { if (!frame.classList.contains('live') && st !== 3 && !frame.classList.contains('raw')) { frame.classList.add('raw'); f.src = url(true); } }, 5000);
    });
    box.append(f);
  }
  addEventListener('message', e => {
    if (!f || e.source !== f.contentWindow || frame.classList.contains('raw')) return;
    let i; try { i = JSON.parse(e.data).info; } catch { return; } if (!i) return;
    if (i.duration) { dur = i.duration; if (!met) { met = true; say('loadedmetadata'); if (from) cmd('seekTo', [from, true]); } }
    if (typeof i.currentTime === 'number') { cur = i.currentTime; say('timeupdate'); }
    if (typeof i.playerState === 'number' && i.playerState !== st) { st = i.playerState; if (st === 1) say('play'); if (st === 2) say('pause'); }
    if (st === 1 && cur > .15) frame.classList.add('live');
    if (!over && (st === 0 || (st === 1 && dur && cur > dur - .7))) { over = true; cmd('pauseVideo'); say('pause'); say('ended'); } // stop just before YouTube's own end screen
  });
  box.addEventListener('click', () => say('click'));
  if (!document.fullscreenEnabled) $('fs').hidden = true;
  return Object.defineProperties(t, {
    src: { get: () => f ? f.src : '', set: () => make() },
    paused: { get: () => !(st === 1 || st === 3) },
    duration: { get: () => dur },
    currentTime: { get: () => cur, set: x => { cur = from = Math.max(0, x); over = false; cmd('seekTo', [cur, true]); say('timeupdate'); } },
    muted: { get: () => mut, set: m => { mut = m; cmd(m ? 'mute' : 'unMute'); } },
    play: { value: () => { if (!f) make(); else cmd('playVideo'); return Promise.resolve(); } },
    pause: { value: () => cmd('pauseVideo') },
  });
}
let idle;
function start() {
  if (F.yt && window.yailCookies && !yailCookies.ok()) { yailCookies.ask(() => start()); return Promise.resolve(); }
  if (!v.src) {
    const lean = big() && F.av1 && v.canPlayType('video/mp4; codecs="av01.0.09M.08"') === 'probably'; // same picture, less than half the data
    if (lean) v.addEventListener('error', () => { v.src = F.big; v.play().catch(() => {}); }, { once: true });
    v.src = F.yt || (lean ? F.av1 : big() ? F.big : F.small);
  }
  frame.classList.add('started'); frame.classList.remove('ended'); $('end').hidden = true;
  return v.play().catch(() => { frame.classList.remove('started'); });
}
const time = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
function paint() {
  const d = v.duration || 0, k = d ? v.currentTime / d * 100 : 0;
  bar.querySelector('i').style.width = k + '%'; bar.querySelector('b').style.left = k + '%';
  bar.setAttribute('aria-valuenow', Math.round(k)); if (d) $('tc').textContent = `${time(v.currentTime)} / ${time(d)}`;
}
v.addEventListener('timeupdate', paint);
v.addEventListener('play', () => { frame.classList.add('playing'); $('tog-p').setAttribute('d', 'M3 1.5h3v11H3zM8 1.5h3v11H8z'); $('tog').ariaLabel = 'Pause'; nudge(); });
v.addEventListener('pause', () => { frame.classList.remove('playing'); $('tog-p').setAttribute('d', 'M3 1.5v11L12.5 7z'); $('tog').ariaLabel = 'Play'; });
$('play').addEventListener('click', () => { tick(); start(); });
$('poster')?.addEventListener('click', () => { tick(); start(); }); // anywhere on the picture works, not just the button
$('tog').addEventListener('click', () => { tick(); v.paused ? v.play() : v.pause(); });
v.addEventListener('click', () => { v.paused ? v.play() : v.pause(); });
$('mute').addEventListener('click', () => { tick(); v.muted = !v.muted; $('mute').style.opacity = v.muted ? .5 : 1; $('mute').ariaLabel = v.muted ? 'Unmute' : 'Mute'; });
$('fs').addEventListener('click', () => { tick(); document.fullscreenElement ? document.exitFullscreen() : (frame.requestFullscreen?.() || v.webkitEnterFullscreen?.()); });
function seek(x) { const r = bar.getBoundingClientRect(); if (v.duration) v.currentTime = Math.max(0, Math.min(1, (x - r.left) / r.width)) * v.duration; }
bar.addEventListener('pointerdown', e => {
  seek(e.clientX); bar.setPointerCapture(e.pointerId);
  const mv = ev => seek(ev.clientX); bar.addEventListener('pointermove', mv);
  bar.addEventListener('pointerup', () => bar.removeEventListener('pointermove', mv), { once: true });
});
bar.addEventListener('keydown', e => { if (e.key === 'ArrowRight') v.currentTime += 5; if (e.key === 'ArrowLeft') v.currentTime -= 5; });
function nudge() { frame.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => frame.classList.add('idle'), 2200); }
frame.addEventListener('pointermove', nudge);
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,dialog[open]') || e.metaKey || e.ctrlKey) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'k') { if (e.target.closest('button,a') && k === ' ') return; e.preventDefault(); frame.classList.contains('started') && !v.paused ? v.pause() : (v.src ? v.play() : start()); }
  else if (k === 'f') $('fs').click();
  else if (k === 'm') $('mute').click();
  else if (k === 'arrowright' && v.src) v.currentTime += 5;
  else if (k === 'arrowleft' && v.src) v.currentTime -= 5;
});

/* ---------- end: count down to the next film ---------- */
let go;
v.addEventListener('ended', () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  frame.classList.add('ended'); const end = $('end'); end.hidden = false;
  end.classList.remove('run'); void end.offsetWidth;
  if (!still) { end.classList.add('run'); go = setTimeout(() => { location.href = $('end-go').href; }, 6000); }
});
const hold = () => { clearTimeout(go); $('end').classList.remove('run'); };
$('stay').addEventListener('click', () => { tick(); hold(); $('end').hidden = true; frame.classList.remove('ended', 'started'); v.currentTime = 0; });
$('again').addEventListener('click', () => { tick(); hold(); v.currentTime = 0; start(); });

/* a link can start at a moment: /watch/name/#t=14 */
const at = +(location.hash.match(/t=(\d+(?:\.\d+)?)/) || [])[1];
if (at) { v.addEventListener('loadedmetadata', () => { v.currentTime = at; }, { once: true }); start(); }

/* arriving from the previous film's countdown: try to keep playing */
if (new URLSearchParams(location.search).get('play') === '1') {
  history.replaceState(null, '', location.pathname);
  start();
}

/* ---------- the ticket: tear the stub (click or drag it away) to share ---------- */
const ticket = $('ticket'), stub = $('stub'), done = $('tk-done');
const url = location.origin + location.pathname;
let busy = false;
async function share() {
  if (busy) return; busy = true;
  rip(); ticket.classList.add('torn');
  let msg = 'Link copied. Send it to someone.';
  const title = document.querySelector('.wt-title').textContent;
  try {
    if (navigator.share && matchMedia('(hover: none)').matches) { await navigator.share({ title: `${title}. YourAILens Studios.`, url }); msg = 'Shared. Thank you.'; }
    else await navigator.clipboard.writeText(url);
  } catch (err) {
    if (err?.name === 'AbortError') msg = 'Kept the stub for later.';
    else { msg = url.replace(/^https?:\/\//, ''); }
  }
  done.textContent = msg; ticket.classList.add('said');
  setTimeout(() => {
    ticket.classList.remove('torn'); ticket.classList.add('grow');
    setTimeout(() => ticket.classList.remove('grow'), 500);
  }, 1100);
  setTimeout(() => { ticket.classList.remove('said'); busy = false; }, 3200);
}
let sx, sy, dragged = false;
stub.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; dragged = false; stub.setPointerCapture(e.pointerId); wake(); });
stub.addEventListener('pointermove', e => {
  if (sx == null || busy) return;
  const dx = e.clientX - sx, dy = e.clientY - sy, d = Math.hypot(dx, dy);
  if (d > 4) { dragged = true; stub.style.transition = 'none'; stub.style.transform = `translate(${Math.max(0, dx) * .5}px,${dy * .5}px) rotate(${Math.min(28, d / 4)}deg)`; }
  if (d > 70) { sx = null; stub.style.transition = stub.style.transform = ''; share(); }
});
const letGo = () => { if (sx == null) return; sx = null; stub.style.transition = ''; stub.style.transform = ''; };
stub.addEventListener('pointerup', letGo); stub.addEventListener('pointercancel', letGo);
stub.addEventListener('click', () => { if (!dragged) share(); dragged = false; });

/* ---------- up next rail: a soft tick on hover ---------- */
document.querySelectorAll('.wt-card').forEach(c => c.addEventListener('pointerenter', () => ac && tick(2400)));
})();
