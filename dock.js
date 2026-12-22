// The phone menu. A pill at the bottom of the screen opens a sheet with this page's sections and the main pages.
// Loaded on every page that has a menu button (tools/footer.py adds it). Phones and small tablets only.
(() => {
  const base = new URL('.', document.currentScript.src).href, here = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  const root = document.documentElement, small = matchMedia('(max-width:820px)'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const path = here.slice(new URL(base).pathname.length);

  // short names for the sections: [name, what to scroll to]
  const NAMES = {
    '': [['Studio film', '#highlights'], ['Big films', '#big'], ['What we make', '#sum'], ['Short ads', '#work'], ['Clients', '#clients'], ['4K theatre', '#theatre'], ['What you need', '#you'], ['Five decisions', '#pillars'], ['How it’s made', '#flow']],
    'work/': [['Govt of Karnataka', '#karnataka'], ['DutyFix', '#dutyfix'], ['Superwiser', '#superwiser'], ['KAI Kitchen', '#kai'], ['Other work', '#other']],
    'vault/': [['Our own shows', '#shows'], ['Featured', '#featured'], ['Ads', '#ads'], ['8-second ads', '#eight'], ['Film experiments', '#film-labs'], ['Ad experiments', '#ad-labs']],
    'vault/yailians/': [['What people said', '#voices'], ['Screenings', '#screenings'], ['Inside the world', '#world']],
    'team/': [['Founders', '.founders'], ['The crew', '.crew-row:not(.founders):not(.join)'], ['Join us', '#join']],
    'community/': [['Member films', '.cm-shown'], ['What we teach', '.cm-learn'], ['Our meetups', '.cm-room'], ['Join us', '#join']],
  };
  const PAGES = [['Home', ''], ['Work', 'work/'], ['Vault', 'vault/'], ['Team', 'team/'], ['Community', 'community/']];
  const spots = (NAMES[path] || []).map(([name, sel]) => ({ name, el: document.querySelector(sel) })).filter(s => s.el);

  document.head.insertAdjacentHTML('beforeend', `<style>
.dk-pill,.dk,.dk-shade{display:none}
@media (max-width:820px){
html.dk-on .burger{display:none}
html.dk-on .nav{grid-template-columns:1fr auto}
.dk-pill{position:fixed;z-index:9;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));translate:-50% 0;display:flex;align-items:center;gap:11px;height:52px;padding:0 20px 0 17px;border:0;border-radius:16px;background:#04060d;color:#fff;font:400 15px/1 "Special Expanded",sans-serif;letter-spacing:-.03em;box-shadow:0 0 0 1.5px #ffffff30,0 5px 0 #1f33ff,0 20px 30px -12px #04060d80;transition:transform .35s cubic-bezier(.3,1.4,.5,1),box-shadow .15s,visibility .35s;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dk-pill:active{transform:translateY(4px);box-shadow:0 0 0 1.5px #ffffff30,0 1px 0 #1f33ff}
.dk-pill i{display:grid;gap:5px;width:20px}.dk-pill i::before,.dk-pill i::after{content:"";height:3px;border-radius:2px;background:#fff}.dk-pill i::after{width:62%;background:#8fa0ff}
html.ck-open .dk-pill,html.at-foot .dk-pill,html.dk-open .dk-pill,html:has(dialog[open]) .dk-pill{transform:translateY(130px);visibility:hidden}
.dk-shade{position:fixed;inset:0;z-index:60;display:block;background:#04060d8c;opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s;touch-action:none}
.dk{position:fixed;z-index:61;left:0;right:0;bottom:0;display:block;transform:translateY(calc(100% + 170px));visibility:hidden;transition:transform .5s cubic-bezier(.25,1.18,.4,1),visibility .5s;color:#04060d}
.dk::after{content:"";position:absolute;left:0;right:0;top:99%;height:80px;background:#fff}
html.dk-open .dk-shade{opacity:1;visibility:visible}
html.dk-open .dk{transform:translateY(var(--pull,0px));visibility:visible}
.dk.drag{transition:none!important}
html.dk-open,html.dk-open body{overflow:hidden}
.dk-girl{position:absolute;right:20px;bottom:calc(100% - 13px);width:118px;height:auto;pointer-events:none;transform-origin:50% 100%}
html.dk-open .dk-girl{animation:dk-plop .7s .12s cubic-bezier(.3,1.5,.5,1) both}
@keyframes dk-plop{from{transform:translateY(30px) scale(1.12,.72)}}
.dk-card{position:relative;max-height:calc(100vh - 170px);max-height:calc(100dvh - 150px);overflow-y:auto;overscroll-behavior:contain;padding:0 18px calc(20px + env(safe-area-inset-bottom));border-radius:26px 26px 0 0;background:#fff}
.dk-grab{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;height:62px;margin:0 -18px;padding:8px 10px 0 18px;background:#fff;touch-action:none;cursor:grab}
.dk-grab::before{content:"";position:absolute;left:50%;top:9px;width:44px;height:5px;margin-left:-22px;border-radius:9px;background:#c3cffb}
.dk-grab b{font:600 16px/1 "Special",sans-serif;color:#565d70}
.dk-x{width:44px;height:44px;border:0;background:none;color:#04060d;display:grid;place-items:center}
.dk-secs{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dk-secs li:last-child:nth-child(odd){grid-column:1/-1}
.dk-secs button{display:flex;align-items:center;width:100%;min-height:50px;padding:8px 14px;border:0;border-radius:13px;background:#eef2ff;color:#04060d;text-align:left;font:600 16px/1.15 "Special",sans-serif;touch-action:manipulation;transition:transform .15s}
.dk-secs button:active,.dk-pages a:active{transform:scale(.96)}
.dk-secs button[aria-current]{background:#1f33ff;color:#fff}
.dk-pages{display:grid;grid-template-columns:1fr 1fr;gap:0 8px;margin:14px 0 0}
.dk-pages>*{display:flex;align-items:center;min-height:52px;padding:0 0 0 2px;border:0;border-top:1.5px solid #dfe6ff;background:none;color:#04060d;font:400 21px/1 "Special Expanded",sans-serif;letter-spacing:-.05em;text-decoration:none;touch-action:manipulation;transition:transform .15s}
.dk-pages a[aria-current]{color:#1f33ff}
.dk-go{justify-content:center;margin-top:2px;padding:0;border-radius:13px;border-top:0;background:#1f33ff;color:#fff;font-size:15px;letter-spacing:-.04em;box-shadow:0 4px 0 #0c18a8}
.dk-go:active{transform:translateY(3px);box-shadow:0 1px 0 #0c18a8}
}
@media (max-width:820px) and (max-height:700px){.dk-girl{width:92px}.dk-card{max-height:calc(100dvh - 112px)}.dk-pages>*{min-height:46px}.dk-secs button{min-height:44px}}
@media (prefers-reduced-motion:reduce){.dk,.dk-shade,.dk-pill{transition:none}html.dk-open .dk-girl{animation:none}}
</style>`);

  const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const pill = make('<button class="dk-pill" type="button" aria-haspopup="dialog" aria-controls="dock"><i></i>Menu</button>');
  const shade = make('<div class="dk-shade"></div>');
  const sheet = make(`<div class="dk" id="dock" role="dialog" aria-modal="true" aria-label="Menu" inert>
    <img class="dk-girl" alt="" width="358" height="420" data-src="${base}share/menu-girl.webp">
    <div class="dk-card">
      <div class="dk-grab"><b>${spots.length ? 'On this page' : 'Go to'}</b><button class="dk-x" type="button" aria-label="Close menu"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 3l14 14M17 3L3 17"/></svg></button></div>
      ${spots.length ? `<ul class="dk-secs">${spots.map((s, i) => `<li><button type="button" data-i="${i}">${s.name}</button></li>`).join('')}</ul>` : ''}
      <nav class="dk-pages" aria-label="Pages">${PAGES.map(([n, u]) => `<a href="${base}${u}"${u === path ? ' aria-current="page"' : ''}>${n}</a>`).join('')}<button class="dk-go" type="button">Start a project</button></nav>
    </div></div>`);
  document.body.append(pill, shade, sheet);
  const card = sheet.querySelector('.dk-card'), grab = sheet.querySelector('.dk-grab'), girl = sheet.querySelector('.dk-girl'), btns = [...sheet.querySelectorAll('.dk-secs button')];
  const burger = document.querySelector('.burger');
  // pages with their own bar at the bottom keep the menu button at the top; it opens the same sheet
  if (document.querySelector('.side,.cside,.sv-list')) pill.remove(); else root.classList.add('dk-on');

  let open = false, from = null;
  const top = el => el.getBoundingClientRect().top + scrollY;
  function mark() {
    let now = -1; spots.forEach((s, i) => { if (top(s.el) <= scrollY + innerHeight * .4) now = i; });
    btns.forEach((b, i) => i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  }
  function show(e) {
    if (open) return; open = true; from = e?.currentTarget || pill;
    if (!girl.src) girl.src = girl.dataset.src;
    mark(); card.scrollTop = 0; sheet.inert = false; sheet.style.removeProperty('--pull'); root.classList.add('dk-open');
    sheet.querySelector('.dk-x').focus({ preventScroll: true }); navigator.vibrate?.(8);
  }
  function hide(back = true) {
    if (!open) return; open = false; root.classList.remove('dk-open'); sheet.inert = true;
    if (back && from?.isConnected) from.focus({ preventScroll: true });
  }
  function jump(el) {
    hide(false); let tries = 0;
    // go straight there, then correct once things above have finished loading
    const go = () => { const y = Math.max(0, top(el) - 58); if (Math.abs(scrollY - y) > 6) scrollTo({ top: y, behavior: 'instant' }); };
    let moved = false; const stop = () => { moved = true; }; addEventListener('touchstart', stop, { once: true, passive: true });
    go(); const t = setInterval(() => { if (moved || ++tries > 6) { clearInterval(t); removeEventListener('touchstart', stop); } else go(); }, 150);
    el.setAttribute('tabindex', '-1'); el.style.outline = 'none'; el.focus({ preventScroll: true });
  }

  pill.addEventListener('click', show); shade.addEventListener('click', () => hide());
  // the old button on small screens: catch the tap before the full-page menu does
  addEventListener('click', e => { const b = e.target.closest?.('.burger'); if (b && small.matches) { e.preventDefault(); e.stopPropagation(); show({ currentTarget: burger }); } }, true);
  sheet.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return;
    if (b.dataset.i) { e.stopPropagation(); jump(spots[b.dataset.i].el); }
    else if (b.matches('.dk-x')) hide();
    else if (b.matches('.dk-go')) { e.stopPropagation(); hide(false); const d = document.getElementById('brief'); if (d?.showModal) d.showModal(); else location.href = base + 'contact/'; }
    else if (b.matches('[aria-current=page]')) { e.preventDefault(); hide(false); scrollTo({ top: 0, behavior: 'instant' }); }
  });
  addEventListener('keydown', e => {
    if (!open) return; if (e.key === 'Escape') return hide();
    if (e.key === 'Tab') { const f = [...sheet.querySelectorAll('button,a')], a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  small.addEventListener('change', () => hide(false)); addEventListener('pagehide', () => hide(false));

  /* drag the top of the sheet down to put it away */
  let y0 = null, t0 = 0, d = 0;
  grab.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; y0 = e.clientY; t0 = e.timeStamp; d = 0; grab.setPointerCapture(e.pointerId); sheet.classList.add('drag'); });
  grab.addEventListener('pointermove', e => { if (y0 === null) return; d = e.clientY - y0; sheet.style.setProperty('--pull', (d > 0 ? d : d * .12).toFixed(1) + 'px'); });
  const drop = e => { if (y0 === null) return; y0 = null; sheet.classList.remove('drag'); if (d > 110 || d > 24 && d / Math.max(1, e.timeStamp - t0) > .5) hide(); sheet.style.removeProperty('--pull'); };
  grab.addEventListener('pointerup', drop); grab.addEventListener('pointercancel', drop);
})();
