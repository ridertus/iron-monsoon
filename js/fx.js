/* ============================================================
   fx.js : ประกายไฟ ควัน กระสุน คลื่นกระแทก เศษตึก และเสียงสังเคราะห์
   ============================================================ */
const lin = h => { const c = new THREE.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };

class Parts { /* อนุภาคแบบจุด คำนวณบน CPU วาดครั้งเดียว */
  constructor(n, add) {
    this.n = n; this.i = 0; this.add = add; const f = k => new Float32Array(n * k);
    this.p = f(3); this.v = f(3); this.c = f(4); this.s = f(1); this.life = f(1); this.max = f(1); this.s0 = f(1); this.s1 = f(1); this.a0 = f(1); this.g = f(1); this.d = f(1); this.fl = new Uint8Array(n);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { h: { value: 500 }, ...envU() },
      vertexShader: 'attribute vec4 c; attribute float s; varying vec4 k; varying float fD; varying vec3 fW; uniform float h; void main(){ k=c; vec4 p=modelViewMatrix*vec4(position,1.); fD=length(p.xyz); fW=p.xyz*mat3(viewMatrix); gl_PointSize=min(s*h/max(-p.z,.1),600.); gl_Position=c.a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*p; }',
      fragmentShader: add ? 'varying vec4 k; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-r); gl_FragColor=vec4(k.rgb*k.a*(a*a*1.4+smoothstep(.45,.0,r)*1.6),1.); }'
        : `varying vec4 k; varying float fD; varying vec3 fW; ${HAZE} float q(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(q(i),q(i+vec2(1,0)),f.x),mix(q(i+vec2(0,1)),q(i+vec2(1,1)),f.x),f.y);} void main(){ vec2 c=gl_PointCoord-.5; float r=length(c)*2.; float a=smoothstep(1.,.15,r+(n(gl_PointCoord*4.+k.r*9.)-.5)*.75); vec3 l=k.rgb*(1.05-gl_PointCoord.y*.55); float f=1.-exp(-pow(fD*eMisc.x,1.4)); gl_FragColor=vec4(mix(l,hazeCol(normalize(fW)),f),a*k.a); }` });
    this.m = new THREE.Points(g, this.mat); this.m.frustumCulled = false; this.m.layers.set(1); this.m.renderOrder = add ? 6 : 5; W.scene.add(this.m);
  }
  emit(x, y, z, vx, vy, vz, col, life, s0, s1, a = 1, g = 0, d = 0) {
    const i = this.i = (this.i + 1) % this.n, j = i * 3, k = i * 4; this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
    this.c[k] = col[0]; this.c[k + 1] = col[1]; this.c[k + 2] = col[2]; this.c[k + 3] = a; this.life[i] = this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.a0[i] = a; this.g[i] = g; this.d[i] = d; this.s[i] = s0;
  }
  tick(dt) {
    const { p, v, c, life } = this;
    for (let i = 0; i < this.n; i++) {
      if (life[i] <= 0) continue; life[i] -= dt; const j = i * 3, k = i * 4 + 3; if (life[i] <= 0) { c[k] = 0; continue; }
      const t = life[i] / this.max[i], q = Math.exp(-this.d[i] * dt); v[j] *= q; v[j + 1] = v[j + 1] * q - this.g[i] * dt; v[j + 2] *= q; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      if (p[j + 1] < .05 && this.g[i] > 0) { life[i] = 0; c[k] = 0; continue; }
      this.s[i] = lerp(this.s1[i], this.s0[i], t); c[k] = this.a0[i] * (this.add ? t : Math.min(1, t * 1.6) * Math.min(1, (1 - t) * 9 + .25));
    }
    const a = this.geo.attributes; a.position.needsUpdate = a.c.needsUpdate = a.s.needsUpdate = true;
  }
}

const FX = {
  shake: 0, trails: [],
  init() {
    FX.fire = new Parts(2600, true); FX.smoke = new Parts(1100, false);
    const inst = (g, m, n) => { const k = new THREE.InstancedMesh(g, m, n); k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); k.frustumCulled = false; k.setColorAt(0, new THREE.Color(1, 1, 1)); W.scene.add(k); k.count = 0; return k; };
    const bg = new THREE.CylinderGeometry(.5, .12, 1, 6, 1); bg.rotateX(Math.PI / 2); FX.tr = inst(bg, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 500); FX.tr.layers.set(1);
    FX.deb = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({}), 260); FX.deb.castShadow = true; FX.db = [];
    FX.rg = inst(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 160); FX.rg.layers.set(1); FX.rs = [];
    FX.sph = []; const sg = new THREE.SphereGeometry(1, 24, 16);
    for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(1, 1, 1) }, a: { value: 1 }, pw: { value: 2.5 } }, vertexShader: 'varying float e; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); e=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; uniform float a,pw; varying float e; void main(){ gl_FragColor=vec4(c*a*(pow(e,pw)+.06),1.); }' })); m.visible = false; m.layers.set(1); W.scene.add(m); FX.sph.push({ m, t: 0 }); }
    FX.bm = []; for (let i = 0; i < 16; i++) { const g = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.visible = false; m.layers.set(1); W.scene.add(m); FX.bm.push({ m, t: 0 }); }
    FX._m = new THREE.Matrix4(); FX._q = new THREE.Quaternion(); FX._s = new V3(); FX._c = new THREE.Color(); FX._z = new V3(0, 0, 1); FX._d = new V3();
  },
  /* กระสุน: เรียกทุกเฟรม */
  tracer(p, d, len, w, c, k = 2.4) { const t = FX.tr; if (t.count >= 500) return; FX._q.setFromUnitVectors(FX._z, d); FX._s.set(w, w, len); FX._m.compose(p, FX._q, FX._s); t.setMatrixAt(t.count, FX._m); t.setColorAt(t.count, FX._c.setRGB(c[0] * k, c[1] * k, c[2] * k)); t.count++; },
  spark(p, n, c, sp = 22, life = .35, sz = .5) { for (let i = 0; i < n; i++) { const a = rnd(6.28), b = rnd(-1, 1), s = Math.sqrt(1 - b * b), v = rnd(.3, 1) * sp; FX.fire.emit(p.x, p.y, p.z, Math.cos(a) * s * v, b * v + sp * .2, Math.sin(a) * s * v, c, rnd(.4, 1) * life, rnd(.5, 1.2) * sz, .04, 1, 26, 1.5); } },
  puff(p, n, r, c = [.2, .21, .2], life = 1.4, up = 3, a = .5) { for (let i = 0; i < n; i++) FX.smoke.emit(p.x + rnd(-r, r) * .5, p.y + rnd(-r, r) * .4, p.z + rnd(-r, r) * .5, rnd(-r, r), rnd(.3, 1) * up, rnd(-r, r), c.map(v => v * rnd(.75, 1.25)), rnd(.6, 1) * life, r * rnd(.7, 1.3), r * rnd(1.8, 3), a, 0, 1.3); },
  sphere(p, r0, r1, life, c, pw = 2.5, a = 1.6) { let o = FX.sph.find(s => s.t <= 0) || FX.sph[0]; o.t = o.T = life; o.r0 = r0; o.r1 = r1; o.a = a; o.m.position.copy(p); o.m.visible = true; o.m.material.uniforms.c.value.setRGB(...c); o.m.material.uniforms.pw.value = pw; o.m.scale.setScalar(r0); return o; },
  ring(x, y, z, r0, r1, life, c, a = 1) { if (FX.rs.length < 160) FX.rs.push({ x, y, z, r0, r1, t: life, T: life, c, a }); },
  beam(a, b, w, c, life = .16) { const o = FX.bm.find(s => s.t <= 0) || FX.bm[0], d = FX._d.subVectors(b, a), l = d.length(); o.t = o.T = life; o.w = w; o.m.visible = true; o.m.position.copy(a).addScaledVector(d, .5); o.m.quaternion.setFromUnitVectors(FX._z, d.multiplyScalar(1 / (l || 1))); o.l = l; o.c = c; o.b = 1; return o; },
  boom(p, r, c = [1, .55, .2], snd = true) {
    const d = W.cam.position.distanceTo(p); FX.spark(p, Math.min(60, 8 + r * 4 | 0), c, 14 + r * 3.4, .7, .5 + r * .05); for (let i = 0; i < 5; i++) FX.fire.emit(p.x + rnd(-r, r) * .3, p.y + rnd(-r, r) * .3, p.z + rnd(-r, r) * .3, 0, 2, 0, c, rnd(.14, .34), r * 1.9, r * .5, 1.5);
    FX.puff(p, Math.min(16, 3 + r * .8 | 0), r * .5, [.13, .125, .12], 1.7, 6, .62); FX.sphere(p, r * .35, r * 1.35, .32, c, 3, 1.5); const g = W.ground(p.x, p.z, p.y + 1.5); if (g > -100 && p.y - g < r * 1.2) { const w = W.map.water && g < .2, y = w ? .15 : g + .25; FX.ring(p.x, y, p.z, r * .5, r * 2.4, .9, w ? [.55, .6, .55] : W.map.dustC || [.5, .5, .45], .5); if (w) FX.splash(p.x, p.z, r * .8); else FX.puff(FX._d.set(p.x, g + 1, p.z), Math.min(6, 2 + r * .3 | 0), r * .5, W.map.dustC || [.4, .38, .34], 1.4, 3, .5); }
    FX.shake = Math.max(FX.shake, clamp(r * .13 * (1 - d / 160), 0, 1.6)); if (snd) SND.boom(p, r);
  },
  splash(x, z, r) { if (!W.map.water || W.ground(x, z, 1) > .2) return; for (let i = 0; i < r * 5; i++) { const a = rnd(6.28), v = rnd(2, 7) * Math.sqrt(r); FX.smoke.emit(x + Math.cos(a) * r * .4, .2, z + Math.sin(a) * r * .4, Math.cos(a) * v * .5, rnd(4, 11) * Math.sqrt(r) * .8, Math.sin(a) * v * .5, [.5, .56, .53], rnd(.4, .9), r * .28, r * .8, .5, 26, .6); } },
  chunks(p, n, sp, col, sz = 1) { for (let i = 0; i < n; i++) { if (FX.db.length >= 260) FX.db.shift(); FX.db.push({ p: new V3(p.x + rnd(-sz, sz) * 1.5, p.y + rnd(-sz, sz), p.z + rnd(-sz, sz) * 1.5), v: new V3(rnd(-1, 1) * sp, rnd(.2, 1.2) * sp, rnd(-1, 1) * sp), r: new THREE.Euler(rnd(6), rnd(6), 0), w: rnd(-8, 8), s: [rnd(.3, 1) * sz, rnd(.3, 1) * sz, rnd(.3, 1) * sz], c: col, t: rnd(1.6, 3.4) }); } },
  muzzle(p, d, c, k = 1) { for (let i = 0; i < 4; i++) FX.fire.emit(p.x + d.x * i * .5 * k, p.y + d.y * i * .5 * k, p.z + d.z * i * .5 * k, d.x * 20, d.y * 20, d.z * 20, c, .06 + rnd(.05), (2.6 - i * .45) * k, .3, 1.5); },
  /* ริบบิ้นรอยดาบ */
  trail(col) { const N = 18, g = new THREE.BufferGeometry(), p = new Float32Array(N * 6), a = new Float32Array(N * 2), ix = []; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 1)); for (let i = 0; i < N - 1; i++) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(...lin(col)) } }, vertexShader: 'attribute float a; varying float k; void main(){ k=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; varying float k; void main(){ gl_FragColor=vec4((c*2.2+.35)*k,1.); }' })); m.frustumCulled = false; m.layers.set(1); W.scene.add(m); const t = { m, pts: [], N, push(b, e, o) { m.position.copy(o); t.pts.unshift([b.x - o.x, b.y - o.y, b.z - o.z, e.x - o.x, e.y - o.y, e.z - o.z, 1]); if (t.pts.length > N) t.pts.pop(); }, tick(dt) { let n = t.pts.length; for (const q of t.pts) q[6] -= dt * 5; while (n && t.pts[n - 1][6] <= 0) { t.pts.pop(); n--; } for (let i = 0; i < N; i++) { const q = t.pts[Math.min(i, n - 1)] || [0, 0, 0, 0, 0, 0, 0]; p.set(q.slice(0, 6), i * 6); const al = i < n ? Math.max(0, q[6]) : 0; a[i * 2] = al * .12; a[i * 2 + 1] = al * .9; } g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; m.visible = n > 1; }, free() { W.scene.remove(m); g.dispose(); FX.trails.splice(FX.trails.indexOf(t), 1); } }; FX.trails.push(t); return t; },
  tick(dt) {
    FX.shake = Math.max(0, FX.shake - dt * 2.6); FLAME.uniforms.t.value = W.time; const h = W.renderer.domElement.height / (2 * Math.tan(W.cam.fov * Math.PI / 360)); FX.fire.mat.uniforms.h.value = FX.smoke.mat.uniforms.h.value = h; FX.fire.tick(dt); FX.smoke.tick(dt); for (const t of FX.trails) t.tick(dt);
    for (const o of FX.sph) if (o.t > 0) { o.t -= dt; const k = 1 - Math.max(0, o.t) / o.T; o.m.scale.setScalar(lerp(o.r0, o.r1, 1 - Math.pow(1 - k, 3))); o.m.material.uniforms.a.value = o.a * (1 - k); if (o.t <= 0) o.m.visible = false; }
    for (const o of FX.bm) if (o.t > 0) { o.t -= dt; const k = Math.max(0, o.t / o.T); o.m.scale.set(o.w * (.25 + k), o.w * (.25 + k), o.l); const q = o.b === undefined ? 1 : o.b; o.m.material.color.setRGB((o.c[0] * 3 + 1) * k * q, (o.c[1] * 3 + 1) * k * q, (o.c[2] * 3 + 1) * k * q); if (o.t <= 0) o.m.visible = false; }
    let n = 0; for (let i = FX.rs.length - 1; i >= 0; i--) { const r = FX.rs[i]; r.t -= dt; if (r.t <= 0) { FX.rs.splice(i, 1); continue; } const k = 1 - r.t / r.T, s = lerp(r.r0, r.r1, 1 - (1 - k) * (1 - k)); FX._m.makeScale(s, 1, s).setPosition(r.x, r.y, r.z); FX.rg.setMatrixAt(n, FX._m); const a = (1 - k) * r.a; FX.rg.setColorAt(n, FX._c.setRGB(r.c[0] * a, r.c[1] * a, r.c[2] * a)); n++; } FX.rg.count = n; FX.rg.instanceMatrix.needsUpdate = true; if (FX.rg.instanceColor) FX.rg.instanceColor.needsUpdate = true;
    n = 0; for (let i = FX.db.length - 1; i >= 0; i--) { const d = FX.db[i]; d.t -= dt; if (d.t <= 0 || d.p.y < (W.map.void ? -60 : RULES.street - 1)) { FX.db.splice(i, 1); continue; } d.v.y -= 32 * dt; d.p.addScaledVector(d.v, dt); d.r.x += d.w * dt; d.r.y += d.w * .7 * dt; if (!W.map.water && !W.map.void && d.p.y < RULES.street + .3 && d.v.y < 0) { d.p.y = RULES.street + .3; d.v.y *= -.35; d.v.x *= .6; d.v.z *= .6; d.w *= .5; } if (W.map.water && d.p.y < .1 && !d.sp) { d.sp = 1; if (Math.random() < .3) FX.splash(d.p.x, d.p.z, .8); d.v.multiplyScalar(.2); } FX._q.setFromEuler(d.r); FX._s.set(...d.s); FX._m.compose(d.p, FX._q, FX._s); FX.deb.setMatrixAt(n, FX._m); FX.deb.setColorAt(n, FX._c.setRGB(...d.c)); n++; } FX.deb.count = n; FX.deb.instanceMatrix.needsUpdate = true; if (FX.deb.instanceColor) FX.deb.instanceColor.needsUpdate = true;
    const t = FX.tr; t.instanceMatrix.needsUpdate = true; if (t.instanceColor) t.instanceColor.needsUpdate = true;
  },
};

/* ============================================================
   เสียงทั้งหมดสังเคราะห์สด ดนตรีใช้บันไดเสียงไทย 7 เสียงเท่า ทำนองแบบระนาด
   ============================================================ */
const SND = {
  ok: false, vol: .8, mus: .5, last: {},
  init() {
    if (SND.ok) { if (SND.x.state === 'suspended') SND.x.resume(); return; }
    try {
      const x = SND.x = new (window.AudioContext || window.webkitAudioContext)(); SND.ok = true; SND.out = x.createDynamicsCompressor(); SND.out.threshold.value = -14; SND.out.ratio.value = 5; SND.out.connect(x.destination);
      SND.g = x.createGain(); SND.g.gain.value = SND.vol; SND.g.connect(SND.out); SND.m = x.createGain(); SND.m.gain.value = SND.mus * .55; SND.m.connect(SND.out);
      const n = SND.noise = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const loop = (type, f, q, g) => { const s = x.createBufferSource(); s.buffer = n; s.loop = true; const b = x.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const v = x.createGain(); v.gain.value = g; s.connect(b); b.connect(v); v.connect(SND.g); s.start(0, Math.random()); return { b, v }; };
      SND.rain = loop('bandpass', 2600, .3, .045); SND.jet = loop('lowpass', 500, .8, 0); SND.jet2 = loop('bandpass', 1900, 1, 0);
      const o = x.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 46; const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; const v = x.createGain(); v.gain.value = .02; o.connect(f); f.connect(v); v.connect(SND.g); o.start(); SND.eng = { o, v };
      SND.next = x.currentTime + .1; SND.ms = 0;
    } catch (e) { SND.ok = false; }
  },
  set() { if (SND.ok) { SND.g.gain.value = SND.vol; SND.m.gain.value = SND.mus * .55; } },
  at(p) { if (!p) return [1, 0]; const c = W.cam, d = c.position.distanceTo(p), v = new V3().subVectors(p, c.position).applyQuaternion(c.quaternion.clone().invert()); return [1 / (1 + d * d / 2600), clamp(v.x / (d + 1), -.8, .8)]; },
  gate(k, ms) { const t = performance.now(); if (t - (SND.last[k] || 0) < ms) return false; SND.last[k] = t; return true; },
  n(o) { /* เสียงซ่า */
    if (!SND.ok) return; const x = SND.x, [g, pn] = SND.at(o.p), t = x.currentTime + (o.at || 0); if (!(g * o.v >= .004)) return; const s = x.createBufferSource(); s.buffer = SND.noise; s.playbackRate.value = o.r || 1; const f = x.createBiquadFilter(); f.type = o.ty || 'lowpass'; f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); f.Q.value = o.q || .7; const a = x.createGain(); a.gain.setValueAtTime(o.v * g, t); a.gain.exponentialRampToValueAtTime(.0008, t + o.d); s.connect(f); f.connect(a); SND.pan(a, pn); s.start(t, Math.random()); s.stop(t + o.d + .02);
  },
  t(o) { /* เสียงโทน */
    if (!SND.ok) return; const x = SND.x, [g, pn] = SND.at(o.p), t = x.currentTime + (o.at || 0); if (!(g * o.v >= .004)) return; const s = x.createOscillator(); s.type = o.ty || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); const a = x.createGain(); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(o.v * g, t + (o.a || .004)); a.gain.exponentialRampToValueAtTime(.0008, t + o.d); s.connect(a); SND.pan(a, pn, o.bus); s.start(t); s.stop(t + o.d + .02);
  },
  pan(a, p, bus) { if (SND.x.createStereoPanner) { const s = SND.x.createStereoPanner(); s.pan.value = p; a.connect(s); s.connect(bus || SND.g); } else a.connect(bus || SND.g); },
  shot(k, p) {
    if (!SND.ok || !SND.gate(k + (p ? Math.round(p.x / 30) : 0), 34)) return; const n = SND.n, t = SND.t;
    if (k === 'rifle') { n({ p, f: 2600, f2: 300, d: .13, v: .34 }); t({ p, f: 190, f2: 60, d: .1, v: .3, ty: 'triangle' }); }
    else if (k === 'smg' || k === 'gat') { n({ p, f: 3200, f2: 500, d: .08, v: .24 }); t({ p, f: 230, f2: 80, d: .06, v: .18, ty: 'triangle' }); }
    else if (k === 'shotgun') { n({ p, f: 1900, f2: 140, d: .34, v: .75 }); t({ p, f: 130, f2: 38, d: .24, v: .55 }); }
    else if (k === 'bazooka' || k === 'cannon') { n({ p, f: 900, f2: 90, d: .55, v: .85 }); t({ p, f: 105, f2: 28, d: .5, v: .9 }); if (k === 'cannon') n({ p, f: 5200, f2: 700, d: .1, v: .4 }); }
    else if (k === 'beam') { t({ p, f: 1900, f2: 240, d: .22, v: .24, ty: 'sawtooth' }); t({ p, f: 950, f2: 120, d: .28, v: .22, ty: 'square' }); }
    else if (k === 'beamc') { t({ p, f: 2600, f2: 90, d: .6, v: .36, ty: 'sawtooth' }); n({ p, f: 4000, f2: 200, d: .5, v: .5 }); t({ p, f: 90, f2: 30, d: .5, v: .7 }); }
    else if (k === 'sniper') { n({ p, f: 5200, f2: 160, d: .75, v: .95 }); t({ p, f: 150, f2: 30, d: .5, v: .8 }); n({ p, f: 7000, f2: 3000, d: .06, v: .5, ty: 'highpass' }); n({ p, f: 700, f2: 90, d: 1.5, v: .22, at: .12 }); }
    else if (k === 'plasma') { t({ p, f: 520, f2: 90, d: .4, v: .4, ty: 'sawtooth' }); t({ p, f: 780, f2: 180, d: .3, v: .25 }); n({ p, f: 1400, f2: 200, d: .3, v: .3 }); }
    else if (k === 'flame') n({ p, f: 900, f2: 420, d: .22, v: .26, ty: 'bandpass', q: .5 });
    else if (k === 'pulse') { t({ p, f: 1250, f2: 420, d: .1, v: .2, ty: 'square' }); t({ p, f: 620, f2: 210, d: .12, v: .2 }); }
    else if (k === 'hook') { n({ p, f: 2400, f2: 900, d: .3, v: .4, ty: 'bandpass' }); t({ p, f: 300, f2: 90, d: .14, v: .4, ty: 'square' }); }
    else if (k === 'hammer') { n({ p, f: 300, f2: 1100, d: .5, v: .5, ty: 'bandpass' }); t({ p, f: 70, f2: 150, d: .5, v: .4 }); }
    else if (k === 'missile') { n({ p, f: 700, f2: 3200, d: .5, v: .3, ty: 'bandpass' }); }
    else if (k === 'drone') t({ p, f: 1500, f2: 700, d: .07, v: .08, ty: 'square' });
    else if (k === 'saber' || k === 'spear') { n({ p, f: 600, f2: 3600, d: .24, v: .4, ty: 'bandpass', q: 1.4 }); t({ p, f: 160, f2: 420, d: .26, v: .16, ty: 'sawtooth' }); }
  },
  boom(p, r) { if (!SND.gate('boom', 40)) return; SND.n({ p, f: 1400, f2: 60, d: .35 + r * .06, v: Math.min(1.3, .3 + r * .075) }); SND.t({ p, f: 120, f2: 24, d: .3 + r * .05, v: Math.min(1.2, .25 + r * .07) }); },
  hit(crit) { if (!SND.gate('hit', 45)) return; SND.t({ f: crit ? 1500 : 1050, f2: crit ? 900 : 760, d: .05, v: .09, ty: 'square' }); },
  step(p, k = 1) { SND.t({ p, f: 70 * (2 - k), f2: 28, d: .2, v: .55 * k }); SND.n({ p, f: 420, f2: 120, d: .16, v: .3 * k }); },
  qb(p) { SND.n({ p, f: 3600, f2: 320, d: .34, v: .6, ty: 'bandpass', q: .5 }); SND.t({ p, f: 95, f2: 36, d: .22, v: .4 }); },
  ui(f = 880) { SND.t({ f, d: .06, v: .1, ty: 'triangle' }); },
  stagger(me) { SND.t({ f: 210, f2: 70, d: .5, v: .34, ty: 'sawtooth' }); [0, .12, .24].forEach(a => SND.t({ f: me ? 740 : 1240, d: .09, v: .13, ty: 'square', at: a })); },
  clang(p) { SND.t({ p, f: 1870, f2: 1500, d: .5, v: .22, ty: 'triangle' }); SND.t({ p, f: 2740, f2: 2300, d: .36, v: .13 }); SND.n({ p, f: 5200, f2: 1600, d: .15, v: .35 }); },
  alarm() { if (SND.gate('al', 900)) { SND.t({ f: 660, d: .12, v: .1, ty: 'square' }); SND.t({ f: 520, d: .14, v: .1, ty: 'square', at: .14 }); } },
  warn() { if (SND.gate('wn', 190)) SND.t({ f: 1650, d: .05, v: .075, ty: 'square' }); },
  od() { SND.t({ f: 110, f2: 880, d: .9, v: .3, ty: 'sawtooth' }); SND.n({ f: 400, f2: 6000, d: .9, v: .4, ty: 'bandpass' }); },
  roar(p, k = 1) { SND.t({ p, f: 190 * k, f2: 48 * k, d: 1.3, v: .7, ty: 'sawtooth', a: .06 }); SND.t({ p, f: 247 * k, f2: 61 * k, d: 1.3, v: .45, ty: 'square', a: .06 }); SND.n({ p, f: 900, f2: 160, d: 1.3, v: .7 }); },
  thunder() { SND.n({ f: 420, f2: 60, d: 2.6, v: .55, at: rnd(.3, 1.2) }); },
  /* ดนตรี: กลอง เบส และระนาด ความเข้มตามสถานการณ์ */
  music(level, boss) {
    if (!SND.ok) return; const x = SND.x, bpm = boss ? 150 : 138, s16 = 60 / bpm / 4; if (SND.next < x.currentTime - .3) SND.next = x.currentTime + .05;
    const N = d => (boss ? 98 : 110) * Math.pow(2, d / 7), b = SND.m; /* 7 เสียงเท่า */
    const bass = boss ? [0, 0, 0, 3, 0, 0, 4, 3] : [0, 0, 4, 4, 1, 1, 3, 2], mel = [[7, 8, 9, 11, 12, 11, 9, 8, 7, 9, 11, 12, 14, 12, 11, 9], [12, 11, 9, 8, 9, 11, 12, 14, 16, 15, 14, 12, 11, 9, 8, 7], [7, 7, 9, 9, 11, 11, 12, 12, 14, 14, 12, 12, 11, 11, 9, 9], [14, 16, 14, 12, 11, 12, 11, 9, 8, 9, 11, 9, 8, 7, 5, 7]];
    while (SND.next < x.currentTime + .14) {
      const at = SND.next - x.currentTime, i = SND.ms, k = i % 16, bar = Math.floor(i / 16), lv = level;
      if (lv > 0) {
        if (lv > 1 && k % 4 === 0) { SND.t({ f: 130, f2: 36, d: .2, v: .55, bus: b, at }); } if (lv > 1 && (k === 4 || k === 12)) SND.n2(at, 1800, .13, .22); if (k % 2 === 0 && lv > 1) SND.n2(at, 7500, .035, k % 4 === 2 ? .11 : .05);
        if (k % (lv > 1 ? 2 : 8) === 0) SND.t({ f: N(bass[Math.floor(bar / 1) % 8] + (k % 8 === 6 ? 7 : 0)) / 2, d: lv > 1 ? .16 : .7, v: .26, ty: 'sawtooth', bus: SND.lp(b), at });
        const M = mel[Math.floor(bar / 2) % 4]; if (lv > 1 ? (bar % 8 >= 2 && (k % 2 === 0 || lv > 2)) : (k % 4 === 0 && bar % 4 < 3)) { const f = N(M[(k + bar * 4) % 16] + 7); SND.t({ f, d: .2, v: .13, ty: 'triangle', bus: b, at }); SND.t({ f: f * 2, d: .14, v: .09, ty: 'triangle', bus: b, at }); SND.t({ f: f * 3.93, d: .035, v: .05, bus: b, at }); }
        if (lv > 1 && k === 0 && bar % 4 === 0) { SND.t({ f: N(21), d: 1.6, v: .07, bus: b, at }); SND.t({ f: N(21) * 2.76, d: 1.1, v: .04, bus: b, at }); }
      }
      SND.ms++; SND.next += s16;
    }
  },
  lp(b) { if (!SND._lp) { const f = SND._lp = SND.x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 3; f.connect(b); } return SND._lp; },
  n2(at, f, d, v) { const x = SND.x, t = x.currentTime + at, s = x.createBufferSource(), h = x.createBiquadFilter(), a = x.createGain(); s.buffer = SND.noise; h.type = 'highpass'; h.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(h); h.connect(a); a.connect(SND.m); s.start(t, Math.random()); s.stop(t + d + .02); },
  engine(me, dt) { if (!SND.ok) return; const j = me && !me.dead ? (me.ab ? .34 : !me.ground ? .16 : Math.hypot(me.vel.x, me.vel.z) > 19 ? .1 : .01) : 0, T = SND.x.currentTime; SND.jet.v.gain.setTargetAtTime(j, T, .06); SND.jet.b.frequency.setTargetAtTime(me && me.ab ? 1100 : 520, T, .1); SND.jet2.v.gain.setTargetAtTime(me && me.ab ? .09 : 0, T, .08); SND.eng.v.gain.setTargetAtTime(me && !me.dead && !me.isPilot ? .028 : .004, T, .1); SND.eng.o.frequency.setTargetAtTime(44 + (me ? Math.hypot(me.vel.x, me.vel.z) * .5 : 0), T, .12); },
};
