// About us: shots from the YourAILens studio film (4K master), driven by scrolling. Nothing moves unless you scroll. (The hoodie girl fall is in archive/about-hoodie-girl-fall.)
(() => {
const $ = id => document.getElementById(id), body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wideQ = matchMedia('(min-aspect-ratio: 1/1)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const talking = () => !!document.querySelector('dialog[open]');

/* ---------- the film: 490 frames in five files; scrolling picks the frame ---------- */
const FRAMES = 490, PART = 98, PARTS = 5, FPS = 24;
const fall = $('fall'), stage = $('stage'), cv = $('gl'), intro = $('intro');
let vids = [], set = '', gen = 0, pos = 0, shown = -1, running = false, last = 0, fresh = false, size = [1280, 720];
const gl = calm ? null : cv.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' });
let U;
function shaders() {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}'));
  // speed stretches the picture away from the vanishing point and splits its colours
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 fit,look;uniform float s;
    vec3 at(vec2 q){return texture2D(t,vec2(q.x,1.-q.y)).rgb;}
    void main(){vec2 c=(v-.5)*fit,o=.5+look;float r=dot(v-.5,v-.5);
      if(s<.004){gl_FragColor=vec4(at(o+c),1.);return;}
      vec3 a=vec3(0.);float k=s*r;
      for(int i=0;i<9;i++){float f=1.-k*(float(i)/8.);a+=vec3(at(o+c*f*(1.-k*.22)).r,at(o+c*f).g,at(o+c*f*(1.+k*.1)).b);}
      gl_FragColor=vec4(a/9.,1.);}`));
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  U = { fit: gl.getUniformLocation(p, 'fit'), look: gl.getUniformLocation(p, 'look'), s: gl.getUniformLocation(p, 's') };
}
async function load() {                      // one file after another, the first world first
  const want = wideQ.matches ? 'w' : 't'; if (want === set || !gl) return; set = want; const me = ++gen;
  vids.forEach(v => v.src && URL.revokeObjectURL(v.src)); vids = []; shown = -1;
  for (let i = 0; i < PARTS; i++) {
    let blob; for (let n = 0; n < 3 && !blob; n++) blob = await fetch(`reel/${want}${i + 1}.mp4?4`).then(r => r.ok ? r.blob() : null).catch(() => null) || (await new Promise(r => setTimeout(r, 1500)), null);
    if (me !== gen || !blob) return;
    const v = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(blob);
    await new Promise(r => { v.onloadeddata = r; v.onerror = r; v.load(); });
    await v.play().then(() => v.pause()).catch(() => {});       // iPhones only show sought frames after one play
    if (me !== gen) return; v.onseeked = () => grab(v, i); vids.push(v); wake();
  }
}
function grab(v, i) {
  if (v !== vids[i]) return; if (i !== Math.floor(clamp(aim, 0, FRAMES - 1) / PART) && shown >= 0) return;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); size = [v.videoWidth, v.videoHeight]; shown = i; fresh = true; wake();
}
let inky = null, aim = 0, W = 0, H = 0;
function measure() {
  W = stage.clientWidth; H = stage.clientHeight; const d = Math.min(devicePixelRatio || 1, 2560 / W); cv.width = W * d; cv.height = H * d;
  gl?.viewport(0, 0, cv.width, cv.height); fresh = true;
}
const bits = [...document.querySelectorAll('[data-at]')].map(el => ({ el, at: el.dataset.at.split(',').map(Number), cap: el.classList.contains('cap'), hero: el.classList.contains('hero'), parts: [...el.querySelectorAll('span')], on: null }));
function words(f) {
  const tall = !wideQ.matches;
  for (const b of bits) {
    const [a, z] = b.at, on = f > a && f < z; if (!on && b.on === false) continue;
    if (on !== b.on) { b.on = on; b.el.style.visibility = on ? 'visible' : 'hidden'; }
    if (!on) continue;
    const u = (f - a) / (z - a), o = Math.min(smooth(0, .16, u), 1 - smooth(.8, 1, u)) ;
    if (!b.cap) { b.el.style.opacity = o; b.el.style.transform = `translateY(${((1 - o) * 30).toFixed(1)}px)`; continue; }
    b.el.style.setProperty('--o', o.toFixed(3));
    // the words grow and part around her
    const g = b.hero ? smooth(1, z, f) : u, s = b.hero ? 1 + g * .5 : .84 + u * .3, out = (b.hero ? g * 16 : (u - .5) * 8) * W / 100;
    b.parts.forEach((p, i) => { p.style.opacity = o; p.style.transformOrigin = i ? '100% 50%' : '0 50%'; p.style.transform = tall ? `translateY(${((i ? 1 : -1) * out * .9).toFixed(1)}px) scale(${Math.min(1, s).toFixed(4)})` : `translate(${((i ? 1 : -1) * out).toFixed(1)}px,-50%) scale(${s.toFixed(4)})`; });
  }
  intro.style.opacity = 1 - smooth(5, 22, f); intro.style.visibility = f > 22 ? 'hidden' : '';
}
const target = () => clamp(scrollY / (fall.offsetHeight - H)) * 1.03 * (FRAMES - 1);
const inFall = () => scrollY < fall.offsetTop + fall.offsetHeight && !document.hidden && !talking();
function tick(n) {
  const dt = Math.min(.2, (n - last) / 1000 || .016); last = n;
  const t = Math.min(target(), FRAMES - 1), was = pos; pos += (t - pos) * (1 - Math.exp(-dt * 9)); if (Math.abs(t - pos) < .01) pos = t;
  aim = clamp(Math.round(pos), 0, Math.max(0, vids.length * PART - 1));
  const part = Math.min(PARTS - 1, Math.floor(aim / PART)), v = vids[part], at = (Math.floor(aim - part * PART) + .5) / FPS;
  if (v && !v.seeking && Math.abs(v.currentTime - at) > .02) v.currentTime = Math.min(at, v.duration - .01);
  if (shown >= 0 && gl) {
    const a = W / H, b = size[0] / size[1];
    gl.uniform2f(U.fit, a > b ? 1 : a / b, a > b ? b / a : 1); gl.uniform2f(U.look, 0, 0); gl.uniform1f(U.s, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); fresh = false;
  }
  words(pos); const k = pos > 179.5 && pos < 231.5; if (k !== inky) document.body.classList.toggle('inky', inky = k);   // black menu over the white perfume shot
  // at rest: the frame has landed and been drawn, so stop completely until the next scroll
  const resting = pos === t && !fresh && v && !v.seeking && Math.abs(v.currentTime - at) <= .02 && shown === part;
  if (inFall() && !resting) requestAnimationFrame(tick); else running = false;
}
function wake() { if (!running && !calm && inFall()) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
$('go').onclick = () => {                    // an automatic ride, any touch or wheel takes over
  const a = scrollY, b = fall.offsetHeight - H, t0 = performance.now(), T = 26000 * (b - a) / b; let stop = false;
  const halt = () => stop = true; for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(k, halt, { once: true, passive: true });
  (function go(n) { if (stop) return; const t = clamp((n - t0) / T); scrollTo({ top: a + (b - a) * t, behavior: 'instant' }); if (t < 1) requestAnimationFrame(go); })(t0);
};

/* ---------- start ---------- */
if (gl) { shaders(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { shaders(); measure(); shown = -1; }); }
measure(); pos = Math.min(target(), FRAMES - 1); if (!calm) words(pos); wake();
addEventListener('scroll', wake, { passive: true });
addEventListener('resize', () => { measure(); load(); wake(); }); document.addEventListener('visibilitychange', wake);
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', wake));
document.readyState === 'complete' ? load() : addEventListener('load', load);
})();
