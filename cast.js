// The cast on the sign: transparent video. Colour sits in the top half of each frame, its cut-out mask in the bottom half.
window.Cast = (canvas, files, ratio) => {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 v;uniform sampler2D a,b;uniform float m;
    vec4 g(sampler2D s){float y=clamp(v.y,.003,.997)*.5;vec3 c=texture2D(s,vec2(v.x,y)).rgb;float k=smoothstep(.04,.96,texture2D(s,vec2(v.x,y+.5)).r);return vec4(min(c,vec3(k)),k);}
    void main(){gl_FragColor=m<=0.?g(a):m>=1.?g(b):mix(g(a),g(b),m);}`));
  gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'p'), 2, gl.FLOAT, false, 0, 0);
  const um = gl.getUniformLocation(P, 'm'); ['a', 'b'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(P, n), i));
  const clip = (src, i) => {
    const v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.loop = !i;
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    return { v, t, src, at: -1 };
  };
  const C = files.map(clip), calm = C[0]; let scene = null, mix = 0, live = false, last = -1;
  const up = (c, unit) => { if (c.v.readyState < 2) return false; if (c.at !== c.v.currentTime) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c.v); c.at = c.v.currentTime; } else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, c.t); } return true; };
  // iPhones load nothing but a video's length until it is played, so play each scene for a moment to fetch it
  const prime = c => { if (c.primed || c === scene) return; c.primed = true; c.v.play().then(() => { if (c !== scene) { c.v.pause(); c.v.currentTime = 0; } }).catch(() => { c.primed = false; }); };
  // battery saver blocks videos until the first touch: try again then
  const wakeUp = () => { if (calm.v.src && !document.hidden) { if (calm.v.paused) calm.v.play().catch(() => {}); C.slice(1).forEach(prime); } if (C.every(c => c.primed || c === calm)) ['touchend', 'click'].forEach(t => removeEventListener(t, wakeUp)); };
  ['touchend', 'click'].forEach(t => addEventListener(t, wakeUp, { passive: true }));
  let began = 0;
  return {
    size(w) { const d = Math.max(1.5, Math.min(2, devicePixelRatio || 1)), W = Math.round(w * d); if (canvas.width !== W) { canvas.width = W; canvas.height = Math.round(W / ratio); gl.viewport(0, 0, canvas.width, canvas.height); } },
    play() { if (document.readyState !== 'complete') return addEventListener('load', () => this.play(), { once: true }); C.forEach(c => { if (!c.v.src) c.v.src = c.src; }); calm.v.play().catch(() => {}); C.slice(1).forEach(prime); if (scene && !scene.v.ended) scene.v.play().catch(() => {}); },
    pause() { C.forEach(c => c.v.pause()); },
    busy: () => !!scene,
    // play a random scene; false while one is already running. If it is still loading, it shows as soon as it can
    scene() { const ready = C.slice(1).filter(c => c.v.src); if (scene || !ready.length) return false; const pick = ready.length > 1 ? ready.filter(c => c !== last) : ready; scene = last = pick[Math.random() * pick.length | 0]; began = performance.now(); if (scene.v.currentTime) scene.v.currentTime = 0; scene.v.play().catch(() => { scene = null; }); return true; },
    draw(dt) {
      if (scene && !scene.out && mix === 0 && performance.now() - began > 12000) { scene.v.pause(); scene = null; }   // never arrived: give up, try later
      if (scene) {
        const left = scene.v.duration - scene.v.currentTime, out = left < .16 || scene.v.ended;
        if (out && !scene.out) { scene.out = true; calm.v.currentTime = 0; calm.v.play().catch(() => {}); }
        mix = Math.max(0, Math.min(1, mix + (scene.out ? -dt / .18 : scene.v.currentTime > .02 ? dt / .1 : 0))); if (scene.out && mix <= 0) { scene.out = false; scene.v.pause(); scene = null; }
      }
      const a = up(calm, 0), b = scene && up(scene, 1); if (!a) return false;
      gl.uniform1f(um, b ? mix : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (!live) { live = true; canvas.classList.add('live'); } return true;
    },
  };
};

// The same crew for phones, as animated pictures. iPhones may refuse to play a video (Low Power Mode, or no touch yet);
// pictures always move. The fall comes in two parts so the slip can start while the climb back is still downloading.
window.CastPics = (canvas, files) => {
  const [calmFile, A, B] = files, box = canvas.parentElement, data = {}, asked = {};
  const get = f => asked[f] ||= fetch(f).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => data[f] = b).catch(() => { delete asked[f]; });
  let now = null, busy = false;
  // a fresh address every time, so the animation starts from its first frame
  const put = async f => {
    const i = new Image(), u = URL.createObjectURL(data[f]); i.alt = ''; i.className = 'crew'; i.style.cssText = 'background:none;height:auto'; i.src = u;
    try { await i.decode(); } catch {}
    canvas.after(i); const old = now; now = i;
    requestAnimationFrame(() => { canvas.style.visibility = 'hidden'; if (old) { old.remove(); URL.revokeObjectURL(old.src); } });
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  get(A).then(() => get(B)).then(() => get(calmFile));
  return {
    size() {}, play() {}, pause() {}, draw: () => true, busy: () => busy,
    scene() {
      if (busy) return false; if (!data[A]) { get(A); return false; }
      busy = true;
      (async () => {
        await put(A); const t = performance.now();
        await Promise.all([get(B), wait(files.a + 60)]);
        if (data[B]) { await put(B); await wait(files.b + 500); }
        await get(calmFile); if (data[calmFile]) await put(calmFile);
        window.crewFell = Math.round(performance.now() - t);
      })().finally(() => { busy = false; });
      return true;
    },
    // for people who ask for less motion: one fall, no swinging sign
    once() { get(A).then(() => this.scene()); },
  };
};
