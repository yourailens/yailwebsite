// Every page: videos can be watched, not saved. No download button, no picture-in-picture,
// no right-click "Save video as", no dragging the file out. Covers videos added later too.
(() => {
  const lock = v => {
    v.setAttribute('controlslist', 'nodownload noremoteplayback');
    v.disablePictureInPicture = true; v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('draggable', 'false');
  };
  const scan = root => root.querySelectorAll?.('video').forEach(lock);
  scan(document);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.tagName === 'VIDEO' ? lock(n) : scan(n)))).observe(document.documentElement, { childList: true, subtree: true });
  const isVid = e => e.target.closest?.('video, .df-screen, .deck, .player');
  addEventListener('contextmenu', e => { if (isVid(e)) e.preventDefault(); }, true);
  addEventListener('dragstart', e => { if (e.target.tagName === 'VIDEO') e.preventDefault(); }, true);
})();

// Every film has its own shareable page at /watch/<name>/. watchHref turns a film's name or video address into that link.
(() => {
  const IDS = {
    1791659876780: 'its-a-fight-not-a-wedding', 1791667924252: 'a-futuristic-action-scene', 1791645604696: 'paparazzi-shot',
    1791639009414: 'akriti-and-akanksha-on-ai', 1791637481348: 'niharika-and-kaira-on-ai', 1791636910067: 'imagining-the-future',
    1791635695498: 'realistic-interview-shot', 1791577157208: 'testing-genjutsu', 1791553831789: 'enter-the-jurassic',
    1791657842901: 'perfume-as-a-secret-weapon', 1791657174712: 'can-she-finish', 1791661193099: 'fashion-intro',
    1793041727851: 'yailians-action-scenes', 1793044879193: 'yailians-1000-out-of-5', 1793044580727: 'yailians-this-scale',
    1793044917079: 'yailians-45-minutes', 1793047315399: 'yailians-mk-viii-armour', 1793047237994: 'yailians-bloom-herald',
    1793046986890: 'yailians-ember-runner', 1793046848588: 'yailians-veil-acolyte',
  };
  window.watchHref = s => {
    const f = s.match(/films\/([^/]+)\//), id = s.match(/(\d{13})-mp4/);
    const name = f ? f[1] : /hero\/v3\/trailer/.test(s) ? 'montage' : id ? IDS[id[1]] : s;
    return `/watch/${name}/`;
  };
  window.goWatch = s => { location.href = watchHref(s); };
})();

// Sound on phones. iPhones silence a page's small sounds when the side switch is on silent, start them paused, and pause them again
// after a call or a trip to another app. Tell the phone this page plays media, and wake every sound on each tap.
(() => {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const all = [];
  class Awake extends AC {
    constructor(...a) { super(...a); all.push(this); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} }
  }
  window.AudioContext = window.webkitAudioContext = Awake;
  const wake = () => all.forEach(c => { if (c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); });
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(n => addEventListener(n, wake, { capture: true, passive: true }));
})();
