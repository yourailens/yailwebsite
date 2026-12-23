// The theatre: when it scrolls into view the curtains open and the 4K film is already playing (muted).
// YouTube's own controls are hidden; our blue bar plays/pauses, seeks, unmutes and goes full screen.
// The film starts quietly (muted) about one and a half screens before the theatre, so by the time they reach the
// theatre it is already running and YouTube's start-up title has gone; they join it wherever it has got to.
(() => {
const $ = id => document.getElementById(id);
const hall = $('hall'), screen = $('th-screen'), snd = $('th-sound'), playB = $('th-play'), seek = $('th-seek'), time = $('th-time');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ID = 'HYqvkOjs8Mg', ORIGIN = 'https://www.youtube-nocookie.com';
let frame = null, ready = false, muted = true, on = false, wantPlay = !calm, dur = 0, cur = 0, state = -1, scrubbing = false;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let raw = false; // true once YouTube's own player has taken over
const cmd = (func, args = []) => frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
const tell = what => dispatchEvent(new CustomEvent('theatre', { detail: what })); // the crew in the seats reacts (crowd.js)
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// nothing loads from YouTube until the visitor accepts its cookies (cookies.js); until then the screen shows a still and a play button
const ok = () => !window.yailCookies || yailCookies.ok();
const ask = () => { if (ok()) return false; yailCookies.ask(() => { wantPlay = true; load(); }); return true; };
const gate = document.createElement('button'); gate.type = 'button'; gate.className = 'th-gate'; gate.textContent = 'Play the film'; gate.addEventListener('click', ask); screen.append(gate);
function locked() { gate.hidden = ok(); if (!ok()) { playB.classList.add('paused'); playB.setAttribute('aria-label', 'Play'); } }
/* YouTube's player throws its own title, big button and logo over the film for almost four seconds after every
   pause, resume or skip, and no setting stops it. Small curtains close over the screen for exactly that long. The film backs up
   by the same few seconds behind them, so nothing is missed. */
const LINGER = 3.9, SHUT = 260;
const drape = document.createElement('button'); drape.type = 'button'; drape.className = 'th-drape'; drape.innerHTML = '<i></i><i></i><b></b><em aria-hidden="true"><span>5</span></em>'; drape.setAttribute('aria-label', 'Play'); drape.tabIndex = -1;
screen.append(drape);
/* A film-leader countdown on the closed curtains, so nobody thinks the film is stuck. It holds on the first number, ring still
   sweeping, until YouTube really starts, then counts down the exact seconds left before the curtains open. */
const leader = drape.querySelector('em'), digit = leader.firstChild; let ticking = 0, since = 0;
function count(now) {
  if (!screen.classList.contains('shut') || !wantPlay) { ticking = 0; return; }
  const left = until - now, run = !settling && left > 0;
  const n = run ? Math.ceil(left / 1000) : settling ? Math.ceil(LINGER) + 1 : 1;
  if (digit.textContent !== String(n)) digit.textContent = n;
  leader.style.setProperty('--a', (run ? 1 - (left / 1000) % 1 : ((now - since) / 1000) % 1).toFixed(3));
  ticking = requestAnimationFrame(count);
}
let settling = false, pausing = false, safety = 0, until = 0, held = null, queue = 0, opener = 0, before = -1, heard = 0;
const covered = () => (settling || pausing || performance.now() < until || [0, 2].includes(state));
function cover() { const c = screen.classList.contains('live') && covered(); screen.classList.toggle('shut', c); screen.classList.toggle('resting', c && !settling && !wantPlay); if (!c) held = null; else if (wantPlay && !ticking) { count(since = performance.now()); } }
const later = f => { clearTimeout(queue); queue = setTimeout(f, SHUT); };   // let the curtains close first
const live = () => screen.classList.contains('live'), rolling = () => live() ? wantPlay : state === 1 || state === 3;
function started() { settling = false; clearTimeout(safety); until = performance.now() + LINGER * 1000; clearTimeout(opener); opener = setTimeout(() => { cover(); paint(); }, LINGER * 1000 + 30); }
function settle(at) { settling = true; pausing = false; held = at; before = -1; cover(); clearTimeout(safety); safety = setTimeout(() => { if (settling && state === 1) { started(); cover(); } }, 2200); }
function resume(at = cur) {
  if (!live()) return cmd('playVideo');
  settle(at); later(() => { cmd('seekTo', [Math.max(0, at - LINGER), true]); cmd('playVideo'); });
}
function pause() {
  if (!live()) return cmd('pauseVideo');
  held ??= cur; settling = false; pausing = true; clearTimeout(safety); clearTimeout(opener); until = 0; cover(); later(() => cmd('pauseVideo'));
}
function skip(at) {
  if (!live()) return cmd('seekTo', [at, true]);
  if (!wantPlay) { held = at; return; }   // resting: the film moves there when it is played again
  settle(at); later(() => { cmd('seekTo', [Math.max(0, at - LINGER), true]); cmd('playVideo'); });
}
function follow() {
  if (pausing && state === 2) pausing = false;
  if (live()) {
    // playing again after a pause or a skip
    if (settling && state === 1 && before !== 1 && before !== -1) started();
    // paused by something else (the phone itself): some phones stop a film when sound is turned on for them, so carry on without sound
    else if (state === 2 && before === 1 && wantPlay && !settling && !document.hidden) {
      if (!muted && performance.now() - heard < 1500) { muted = true; cmd('mute'); snd.setAttribute('aria-pressed', 'false'); snd.setAttribute('aria-label', 'Turn sound on'); resume(); }
      else wantPlay = false;
    }
  }
  before = state; cover();
}
drape.addEventListener('click', () => { if (!wantPlay) playB.click(); });
locked();
addEventListener('yail-cookies', () => {
  if (ok()) { const b = hall.getBoundingClientRect(); if (wantPlay && b.top < innerHeight * 2.5 && b.bottom > 0) load(); }
  else if (frame) { frame.remove(); frame = null; raw = false; screen.classList.remove('raw'); hall.classList.remove('yt-own'); ready = false; state = -1; dur = cur = 0; screen.classList.remove('live', 'shut'); paint(); }
  locked();
});
/* iPhones refuse sound unless the tap lands inside YouTube's own player, so the sound button swaps that player in at the same moment
   of the film: one tap on it and the film plays with sound. Our own bar steps aside. */
function handOver() {
  raw = true; const at = Math.floor(held ?? cur); wantPlay = false; [queue, opener, safety].forEach(clearTimeout); frame?.remove(); ready = false;
  screen.classList.remove('live', 'shut', 'resting'); screen.classList.add('raw'); hall.classList.add('yt-own');
  frame = document.createElement('iframe'); frame.title = 'Art Through the Lens of AI, 4K film'; frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.allowFullscreen = true; frame.src = `${ORIGIN}/embed/${ID}?autoplay=0&controls=1&rel=0&playsinline=1&iv_load_policy=3&hl=en&start=${at}`;
  screen.append(frame); tell('sound');
}
function load() {
  if (frame || !ok()) return;
  frame = document.createElement('iframe');
  frame.src = `${ORIGIN}/embed/${ID}?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&rel=0&playsinline=1&modestbranding=1&iv_load_policy=3&cc_load_policy=0&cc_lang_pref=xx&hl=en&enablejsapi=1&vq=hd2160&origin=${encodeURIComponent(location.origin)}`;
  frame.title = 'Art Through the Lens of AI, 4K film'; frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; frame.tabIndex = -1;
  frame.addEventListener('load', () => {
    ready = true;
    frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'th' }), '*');
    // YouTube turns its own captions on for this film; switch them off (repeat while the player starts up)
    let n = 0; const off = () => { cmd('unloadModule', ['captions']); cmd('unloadModule', ['cc']); cmd('setOption', ['captions', 'track', {}]); if (++n < 12) setTimeout(off, 500); };
    off(); cmd('setPlaybackQuality', ['hd2160']); if (!wantPlay) cmd('pauseVideo');
  });
  screen.appendChild(frame);
}
addEventListener('message', e => {
  if (raw || !frame || e.source !== frame.contentWindow) return;
  let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  const info = d?.info; if (!info) return;
  if (typeof info.duration === 'number' && info.duration) dur = info.duration;
  if (typeof info.currentTime === 'number') cur = info.currentTime;
  if (typeof info.playerState === 'number') state = info.playerState;
  follow(); paint();
});
function paint() {
  // show the film only once it is really playing (hides YouTube's start-up title bar)
  if (state === 1 && cur > 0.15) screen.classList.add('live');   // show the film as soon as it really plays; YouTube's title strip is cropped off by the zoom
  // loop by jumping back near the end ourselves (a real restart would bring YouTube's title back)
  if (dur && cur > dur - 1.2 && state === 1 && !scrubbing) { cur = 0; skip(0); tell('end'); }
  playB.classList.toggle('paused', !rolling());
  playB.setAttribute('aria-label', rolling() ? 'Pause' : 'Play');
  const at = held ?? cur;
  if (!scrubbing && dur) { seek.value = Math.round(at / dur * 1000); seek.style.setProperty('--p', at / dur * 100 + '%'); }
  if (!scrubbing) time.textContent = `${fmt(at)} / ${fmt(dur)}`;
}
playB.addEventListener('click', () => { if (ask()) return; load(); if (rolling()) { wantPlay = false; pause(); tell('pause'); } else { wantPlay = true; resume(held ?? cur); tell('play'); } paint(); });
snd.addEventListener('click', () => {
  if (ask()) return; if (IOS) return handOver(); load(); muted = !muted; cmd(muted ? 'mute' : 'unMute'); if (!muted) { heard = performance.now(); if (!wantPlay || state !== 1) { wantPlay = true; resume(held ?? cur); } }
  snd.setAttribute('aria-pressed', String(!muted)); snd.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); tell(muted ? 'mute' : 'sound');
});
seek.addEventListener('input', () => { scrubbing = true; seek.style.setProperty('--p', seek.value / 10 + '%'); if (dur) time.textContent = `${fmt(seek.value / 1000 * dur)} / ${fmt(dur)}`; });
seek.addEventListener('change', () => { if (ask()) { scrubbing = false; seek.value = 0; seek.style.setProperty('--p', '0%'); return; } load(); if (dur) { cur = seek.value / 1000 * dur; skip(cur); tell('seek'); } scrubbing = false; });
$('th-full').addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : screen.requestFullscreen?.(); });
// start in the background about one and a half screens before the theatre, so YouTube's start-up title is gone by arrival
new IntersectionObserver(([e]) => { if (e.isIntersecting && wantPlay) load(); }, { rootMargin: '0px 0px 150% 0px' }).observe(hall);
new IntersectionObserver(([e]) => {
  on = e.isIntersecting;
  if (on) { hall.classList.add('open'); if (wantPlay) { load(); if (ready && state !== 1) cmd('playVideo'); } }
}, { threshold: .35 }).observe(hall);
document.addEventListener('visibilitychange', () => { if (!ready) return; if (document.hidden) { if (wantPlay && live()) { held ??= cur; settling = true; before = -1; cover(); } clearTimeout(queue); cmd('pauseVideo'); } else if (wantPlay) resume(held ?? cur); });
})();
