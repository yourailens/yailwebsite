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
    const v = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.loop = !i;
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    return { v, t, src, at: -1 };
  };
  const C = files.map(clip), calm = C[0]; let scene = null, mix = 0, live = false, last = -1;
  const up = (c, unit) => { if (c.v.readyState < 2) return false; if (c.at !== c.v.currentTime) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c.v); c.at = c.v.currentTime; } else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, c.t); } return true; };
  return {
    size(w) { const d = Math.max(1.5, Math.min(2, devicePixelRatio || 1)), W = Math.round(w * d); if (canvas.width !== W) { canvas.width = W; canvas.height = Math.round(W / ratio); gl.viewport(0, 0, canvas.width, canvas.height); } },
    play() { if (document.readyState !== 'complete') return addEventListener('load', () => this.play(), { once: true }); C.forEach(c => { if (!c.v.src) c.v.src = c.src; }); calm.v.play().catch(() => {}); if (scene && !scene.v.ended) scene.v.play().catch(() => {}); },
    pause() { C.forEach(c => c.v.pause()); },
    busy: () => !!scene,
    // play a random scene; false while one is already running or still loading
    scene() { const ready = C.slice(1).filter(c => c.v.readyState > 2); if (scene || !ready.length) return false; const pick = ready.length > 1 ? ready.filter(c => c !== last) : ready; scene = last = pick[Math.random() * pick.length | 0]; scene.v.currentTime = 0; scene.v.play().catch(() => { scene = null; }); return true; },
    draw(dt) {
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
