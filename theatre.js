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
const cmd = (func, args = []) => frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
const tell = what => dispatchEvent(new CustomEvent('theatre', { detail: what })); // the crew in the seats reacts (crowd.js)
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// nothing loads from YouTube until the visitor accepts its cookies (cookies.js); until then the screen shows a still and a play button
const ok = () => !window.yailCookies || yailCookies.ok();
const ask = () => { if (ok()) return false; yailCookies.ask(() => { wantPlay = true; load(); }); return true; };
const gate = document.createElement('button'); gate.type = 'button'; gate.className = 'th-gate'; gate.textContent = 'Play the film'; gate.addEventListener('click', ask); screen.append(gate);
function locked() { gate.hidden = ok(); if (!ok()) { playB.classList.add('paused'); playB.setAttribute('aria-label', 'Play'); } }
locked();
addEventListener('yail-cookies', () => {
  if (ok()) { const b = hall.getBoundingClientRect(); if (wantPlay && b.top < innerHeight * 2.5 && b.bottom > 0) load(); }
  else if (frame) { frame.remove(); frame = null; ready = false; state = -1; dur = cur = 0; screen.classList.remove('live'); paint(); }
  locked();
});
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
  if (!frame || e.source !== frame.contentWindow) return;
  let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  const info = d?.info; if (!info) return;
  if (typeof info.duration === 'number' && info.duration) dur = info.duration;
  if (typeof info.currentTime === 'number') cur = info.currentTime;
  if (typeof info.playerState === 'number') state = info.playerState;
  paint();
});
function paint() {
  // show the film only once it is really playing (hides YouTube's start-up title bar)
  if (state === 1 && cur > 0.15) screen.classList.add('live');   // show the film as soon as it really plays; YouTube's title strip is cropped off by the zoom
  // loop by jumping back near the end ourselves (a real restart would bring YouTube's title back)
  if (dur && cur > dur - 1.2 && state === 1 && !scrubbing) { cur = 0; cmd('seekTo', [0, true]); tell('end'); }
  playB.classList.toggle('paused', !(state === 1 || state === 3));
  playB.setAttribute('aria-label', state === 1 ? 'Pause' : 'Play');
  if (!scrubbing && dur) { seek.value = Math.round(cur / dur * 1000); seek.style.setProperty('--p', cur / dur * 100 + '%'); }
  time.textContent = `${fmt(cur)} / ${fmt(dur)}`;
}
playB.addEventListener('click', () => { if (ask()) return; load(); if (state === 1 || state === 3) { wantPlay = false; cmd('pauseVideo'); tell('pause'); } else { wantPlay = true; cmd('playVideo'); tell('play'); } });
snd.addEventListener('click', () => {
  if (ask()) return; load(); muted = !muted; cmd(muted ? 'mute' : 'unMute'); if (!muted) { wantPlay = true; cmd('playVideo'); }
  snd.setAttribute('aria-pressed', String(!muted)); snd.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); tell(muted ? 'mute' : 'sound');
});
seek.addEventListener('input', () => { scrubbing = true; seek.style.setProperty('--p', seek.value / 10 + '%'); if (dur) time.textContent = `${fmt(seek.value / 1000 * dur)} / ${fmt(dur)}`; });
seek.addEventListener('change', () => { if (ask()) { scrubbing = false; seek.value = 0; seek.style.setProperty('--p', '0%'); return; } load(); if (dur) { cur = seek.value / 1000 * dur; cmd('seekTo', [cur, true]); tell('seek'); } scrubbing = false; });
$('th-full').addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : screen.requestFullscreen?.(); });
// start in the background about one and a half screens before the theatre, so YouTube's start-up title is gone by arrival
new IntersectionObserver(([e]) => { if (e.isIntersecting && wantPlay) load(); }, { rootMargin: '0px 0px 150% 0px' }).observe(hall);
new IntersectionObserver(([e]) => {
  on = e.isIntersecting;
  if (on) { hall.classList.add('open'); if (wantPlay) { load(); if (ready) cmd('playVideo'); } }
}, { threshold: .35 }).observe(hall);
document.addEventListener('visibilitychange', () => { if (!ready) return; if (document.hidden) cmd('pauseVideo'); else if (wantPlay) cmd('playVideo'); });
})();
