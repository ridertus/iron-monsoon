/* ============================================================
   launch.js : ฉากปล่อยตัวก่อนเริ่มแมตช์
   โรงซ่อม -> ปลดล็อก -> ลงลิฟต์ -> รางดีด -> พุ่งออกลงสนาม
   ใช้หุ่นที่ผู้เล่นแต่งจริง และหุ่นของเพื่อนร่วมทีมยืนอยู่ในช่องข้าง ๆ
   ระหว่างอยู่ในโรงซ่อม เกมหยุดรอ แมพถูกซ่อนไว้แล้วเอากลับมาตอนออกอุโมงค์
   ============================================================ */
const LN = {
  on: false, hang: false, t: 0, seen: '', eng: { ab: true, dead: false, ground: false, vel: { x: 0, z: 60 } }, mates: [], wing: [],
  /* เวลาตัดฉาก (วินาที) */
  T: { fit: 0, eye: 3.3, lift: 5.2, deck: 7.5, lock: 8.9, go: 10.4, side: 11.25, run: 11.75, out: 12.72, land: 15.3, end: 16.1 },
  Y: 40, EXIT: 352,

  want() { return Save.intro > 0; },

  /* ---------- เริ่ม / จบ ---------- */
  begin(M) {
    const me = Gm.me, key = me.frame + JSON.stringify(me.load) + me.paint; const short = Save.intro === 1 && LN.seen === key; LN.seen = key;
    LN.on = true; me.cut = true; LN.M = M; LN.t = LN.pt = short ? LN.T.deck : -.35; LN.short = short; LN.skipT = 0; LN.fx = {}; LN.white = 0; LN.t0 = LN.t;
    const P = LN.P1 = me.pos.clone(), f = LN.F = new V3(Math.sin(me.yaw), 0, Math.cos(me.yaw)); LN.P0 = P.clone().addScaledVector(f, -88); LN.P0.y = Math.max(P.y + 64, 58); me.pos.copy(LN.P0); me.vel.set(0, 0, 0); me.cine = true; me.invT = 9;
    /* เพื่อนร่วมทีม */
    const L = Gm.units.filter(u => u !== me && u.kind === 'mech' && u.team === me.team && !u.dummy).map(u => ({ frame: u.frame, load: u.load, paint: u.paint, name: u.name })); if (Gm.online) for (const r of Net.roster()) if (!r.me && (M.kind === 'mission' || r.team === me.team)) L.push(r);
    LN.enter(me, L.slice(0, 5)); UI.go('launch');
  },
  end() {
    if (!LN.on) return; LN.leave(); LN.on = false; const me = Gm.me; if (!me) return; me.cine = me.cut = false; Gm.rdy = true; me.ab = false; me.siege = 0; me.pos.copy(LN.P1); me.vel.set(0, 0, 0); me.ground = true; me.invT = 2; me.en = me.enMax; In.yaw = me.yaw; In.pit = .05; In.dx = In.dy = 0; Cam.piv.copy(me.pos); Cam.fov = 80; UI.go('play'); In.k = {}; In.m = [0, 0, 0]; if (In.dev !== 'touch' && !In.locked) In.grab(); UI.intro(LN.M); if (LN.t >= LN.T.end) H.callT = 0;
  },
  abort() { if (LN.on) { LN.leave(); LN.on = false; if (Gm.me) Gm.me.cine = Gm.me.cut = false; } },
  skip() { if (LN.on && LN.t > LN.t0 + .25) { SND.ui(660); LN.end(); } },

  /* ---------- สร้างฉาก ---------- */
  enter(me, mates) {
    LN.hang = true; const M = W.map, acc = LN.acc = { KW: '#e0a030', BA: '#4aa3d8', SL: '#e0603c' }[FRAMES[me.frame].no.slice(0, 2)] || '#e0a030';
    /* จำสภาพแมพ แล้วซ่อน */
    const keep = new Set([W.sunL, W.sunL.target, W.fill, W.hemi, FX.fire.m, FX.smoke.m, FX.tr, FX.deb, FX.rg, ...FX.sph.map(o => o.m), ...FX.bm.map(o => o.m)]); LN.vis = W.scene.children.filter(o => !keep.has(o)).map(o => [o, o.visible]); for (const [o] of LN.vis) o.visible = false;
    LN.env = {}; for (const k in ENV) LN.env[k] = Float32Array.from(ENV[k]); LN.li = { hi: W.sunHi.clone(), sc: W.sunL.color.clone(), si: W.sunL.intensity, fc: W.fill.color.clone(), fi: W.fill.intensity, fp: W.fill.position.clone(), hc: W.hemi.color.clone(), hg: W.hemi.groundColor.clone(), hi0: W.hemi0, ex: W.fin.uniforms.ex.value };
    const set = (k, ...v) => { for (let i = 0; i < 3; i++) ENV[k][i] = v[i]; }, e = M.env, mx = Math.max(...e.fog, ...e.mid, .001), gl = LN.gl = [0, 1, 2].map(i => lerp(1, Math.max(e.mid[i], e.fog[i] * .9) / mx, .55)); if (M.void) { gl[0] = .55; gl[1] = .78; gl[2] = 1; }
    set('eSun', 0, .02, 1); set('eSunC', gl[0] * 1.15, gl[1] * 1.15, gl[2] * 1.15); set('eFog', .016, .026, .032); set('eZen', .01, .015, .02); set('eMid', .02, .03, .035); set('eMisc', .0052, 0, 0);
    W.sunHi.set(.34, 1, .5).normalize(); W.sunL.color.setRGB(1, .88, .72); W.sunL.intensity = 1.55; W.fill.color.setRGB(.5, .75, .9); W.fill.intensity = .7; W.fill.position.set(-60, 40, 120); W.hemi.color.setRGB(.42, .52, .58); W.hemi.groundColor.setRGB(.2, .15, .1); W.hemi.intensity = .62; W.fin.uniforms.ex.value = 1.16; W.flash = 0;
    FX.shake = 0; const R = LN.R = new THREE.Group(); W.scene.add(R); LN.dis = [];
    LN.build(R, me, acc, gl);
    const unit = (q, x, y, z) => { const m = buildMech(q.frame, q.load, q.paint); R.add(m.root); const u = { pos: new V3(x, y, z), vel: new V3(), yaw: 0, pitch: 0, ground: true, stagT: 0, downT: 0, landT: 0, fireHot: 0, wl: WEAPONS[q.load.L], wlk: q.load.L, invT: 0, flash: 0, seed: Math.abs(x) + 1, name: q.name, ab: false, siege: 0, veilT: 0 }; return { m, u, bx: x }; };
    LN.me = unit(me, 0, LN.Y + .5, 0); const X = [19, -19, 38, -38, 57]; LN.mates = mates.map((q, i) => { const o = unit(q, X[i], LN.Y + .5, -1); o.m.mat.u.uGlow.value = .3; return o; }); LN.wing = LN.mates.slice(0, 2);
    LN.me.m.mat.u.uFit.value = LN.short ? 0 : 1; for (const o of [LN.me, ...LN.mates]) for (let i = 0; i < 6; i++) poseMech(o.m, o.u, .1);
    LN.hy = LN.me.m.S.head.getWorldPosition(new V3()).y - LN.Y;
  },
  leave() {
    if (LN.hang) LN.unhang();
  },
  unhang() { /* คืนแมพทุกอย่างเหมือนเดิม */
    LN.hang = false; for (const [o, v] of LN.vis) o.visible = v; for (const k in ENV) ENV[k].set(LN.env[k]); const l = LN.li; W.sunHi.copy(l.hi); W.sunL.color.copy(l.sc); W.sunL.intensity = l.si; W.fill.color.copy(l.fc); W.fill.intensity = l.fi; W.fill.position.copy(l.fp); W.hemi.color.copy(l.hc); W.hemi.groundColor.copy(l.hg); W.hemi0 = W.hemi.intensity = l.hi0; W.fin.uniforms.ex.value = l.ex;
    for (const o of [LN.me, ...LN.mates]) { LN.R.remove(o.m.root); freeM(o.m); if (o.m.tr) o.m.tr.free(); } W.scene.remove(LN.R); LN.R.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const d of LN.dis) d.dispose(); LN.R = LN.me = null; LN.mates = LN.wing = []; for (const P of [FX.fire, FX.smoke]) { P.life.fill(0); for (let i = 3; i < P.c.length; i += 4) P.c[i] = 0; } FX.shake = 0; for (const o of FX.sph) { o.t = 0; o.m.visible = false; } FX.rs.length = 0;
  },

  build(R, me, acc, gl) {
    const Y = LN.Y, A = [], L = [], CL = h => new THREE.Color(h).convertSRGBToLinear();
    const geo = (g, c, k = 1) => { if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); for (const q of Object.keys(g.attributes)) if (q !== 'position' && q !== 'normal') g.deleteAttribute(q); const q = CL(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = q.r * k; a[i * 3 + 1] = q.g * k; a[i * 3 + 2] = q.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const bx = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => geo(G.put(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c), cy = (r, h, x, y, z, c, rx = 0, rz = 0, n = 10) => geo(G.put(new THREE.CylinderGeometry(r, r, h, n), x, y, z, rx, 0, rz), c);
    const b = (...a) => A.push(bx(...a)), lamp = (w, h, d, x, y, z, c, k = 2.4) => L.push(geo(G.put(new THREE.BoxGeometry(w, h, d), x, y, z), c, k));
    const W0 = '#59676d', W1 = '#46535a', DK = '#232b30', DD = '#171d21', ST = '#8b989c', YE = '#cf8f22', RE = '#a63c2a', WM = '#ffd9a0', CO = '#bfe6ff';
    /* วัสดุ: ผนังมีรอยต่อแผ่นและคราบ คำนวณจากพิกัด */
    const mat = LN.mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz; vWn=mat3(modelMatrix)*normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn; float lH(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float lN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lH(i),lH(i+vec2(1,0)),f.x),mix(lH(i+vec2(0,1)),lH(i+vec2(1,1)),f.x),f.y);}')
        .replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 n=abs(normalize(vWn)); vec2 q=n.y>.6?vWp.xz:n.x>.6?vWp.zy:vWp.xy; vec2 c=q/vec2(7.,5.2); vec2 e=abs(fract(c)-.5); float l=max(smoothstep(.492,.498,e.x),smoothstep(.489,.496,e.y)); vec2 rv=abs(fract(q/vec2(1.,1.04))-.5); float rb=smoothstep(.13,.08,length(rv))*step(.44,max(e.x,e.y))*(1.-l); float id=lH(floor(c)); float g=lN(q*.35)*.5+lN(q*1.7)*.3+lN(vec2(q.x*3.,q.y*.5))*.2; diffuseColor.rgb*=(.74+.13*id+.42*g)*(1.-.55*l)*(1.+.35*rb); if(n.y>.6) diffuseColor.rgb*=.75+.5*smoothstep(.35,.65,lN(q*.12+3.)); }'); };
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); LN.dis.push(mat, glow);
    const mesh = (list, m, cast) => { const k = new THREE.Mesh(G.merge(list), m); k.castShadow = !!cast; k.receiveShadow = m === mat; k.frustumCulled = false; return k; };

    /* ---- โรงซ่อม (พื้นสูง Y) ---- */
    b(57, 1.4, 90, -37.5, Y - .7, 24, W1); b(57, 1.4, 90, 37.5, Y - .7, 24, W1); b(18, 1.4, 59, 0, Y - .7, 39.5, W1); b(18, 1.4, 12, 0, Y - .7, -16, W1);
    b(134, 34, 1.5, 0, Y + 17, -21, W1); for (const s of [1, -1]) b(1.5, 34, 90, s * 66, Y + 17, 24, W1); b(134, 1.5, 90, 0, Y + 34, 24, DD); b(134, 34, 1.5, 0, Y + 17, 69, W1);
    for (let x = -66.5; x <= 67; x += 19) { b(2.6, 34, 2.4, x, Y + 17, -19, DK); b(3.4, 2.2, 3.2, x, Y + 1.1, -19, YE); b(1.4, 2.6, 88, x, Y + 31.5, 24, DK); } for (let z = -8; z < 66; z += 14) b(132, 1.2, 1.2, 0, Y + 30, z, DK);
    for (let i = 0; i < 4; i++) A.push(cy(.45 + i % 2 * .25, 132, 0, Y + 21 + i * 1.7, -18.6 + i % 2 * .4, i === 1 ? RE : i === 2 ? acc : ST, 0, Math.PI / 2, 8));
    b(132, .35, 4.4, 0, Y + 13.2, -16.2, DK); for (const h of [.9, 1.5]) b(132, .1, .1, 0, Y + 13.2 + h, -14.1, YE); for (let x = -65; x < 66; x += 3) b(.1, 1.5, .1, x, Y + 14, -14.1, YE);
    for (let x = -60; x < 62; x += 7) lamp(4.4, .25, .3, x, Y + 12.7, -14.4, WM, 1.9);
    for (const X of [0, 19, -19, 38, -38, 57, -57]) { /* โครงค้ำแต่ละช่อง */
      for (const s of [1, -1]) { const x = X + s * 7.9; b(1.5, 19, 1.7, x, Y + 9.5, -7.4, '#87949a'); for (const h of [1.6, 10, 17]) b(1.54, 1.2, 1.74, x, Y + h, -7.4, YE); b(.9, 19, 1.9, x, Y + 9.5, -7.4, DK); b(2.6, .9, 3, x, Y + .45, -7.4, DK); for (let h = 3; h < 19; h += 4) b(1.9, .5, 2.1, x, Y + h, -7.4, DK); b(2.6, .3, 6, x - s * .4, Y + 6.4, -4.8, W1); b(.12, 1.1, 6, x - s * 1.6, Y + 7, -4.8, YE); lamp(.3, 5, .2, x - s * .95, Y + 14.5, -6.4, X ? CO : WM, 1.7); }
      b(17.4, 1.5, 1.8, X, Y + 19.4, -7.4, YE); b(13, .6, 1, X, Y + 17, -7.4, DK); lamp(9, .35, 1.2, X, Y + 28.6, 2, WM, 3); b(10, .5, 2, X, Y + 28.9, 2, DK); if (X) { b(13, .5, 11, X, Y + .25, -1, DK); for (const s of [1, -1]) b(.7, .55, 11, X + s * 6.4, Y + .28, -1, YE); }
      A.push(cy(.28, 9, X + 4.5, Y + 13.4, -10, DK, .5, .3, 7), cy(.28, 9, X - 4.5, Y + 13.4, -10, DK, .5, -.3, 7)); }
    for (let i = -9; i < 9; i += 2) for (const s of [1, -1]) { b(1, .08, .7, i + .5, Y + .02, s * 10.5, YE); b(.7, .08, 1, s * 9.5, Y + .02, i + .5, YE); }
    { const r = mulberry(77); for (let i = 0; i < 34; i++) { const s = r() < .5 ? 1 : -1, x = s * (11 + r() * 50), z = 9 + r() * 44, w = 1 + r() * 1.8, h = .9 + r() * 1.5; if (Math.abs(Math.abs(x) - 19) < 7 && z < 13) continue; b(w, h, w * .8, x, Y + h / 2, z, [W0, '#5b6a4a', RE, YE, ST][i % 5], 0, r()); if (i % 3 === 0) b(w * .7, h * .6, w * .6, x, Y + h * 1.3, z, [ST, DK, W0][i % 3], 0, r()); } for (let i = 0; i < 12; i++) A.push(cy(.55, 1.6, (i % 2 ? 1 : -1) * (12 + i * .3), Y + .8, 14 + i * 1.3, i % 4 ? '#3f6f7c' : RE)); }
    /* คนงานตัวจริงสูง 1.75 เมตร ให้เห็นว่าหุ่นใหญ่แค่ไหน */
    const man = (x, y, z, ry, c = '#d9682a') => { const c0 = Math.cos(ry), s0 = Math.sin(ry), q = (w, h, d, lx, ly, lz, k) => b(w, h, d, x + lx * c0 + lz * s0, y + ly, z - lx * s0 + lz * c0, k, 0, ry); q(.17, .82, .2, .12, .41, 0, '#2c3440'); q(.17, .82, .2, -.12, .41, .06, '#2c3440'); q(.5, .62, .28, 0, 1.12, 0, c); q(.14, .58, .16, .33, 1.1, .05, c); q(.14, .58, .16, -.33, 1.1, .05, c); q(.22, .24, .24, 0, 1.56, 0, '#c99a78'); q(.3, .14, .34, 0, 1.7, 0, '#f0d24a'); };
    man(7.6, Y + 6.55, -3.2, -1.2); man(-7.7, Y + 6.55, -2.6, 1.3, '#4a7f96'); man(-10.6, Y, 7, 2.6); man(-11.8, Y, 7.8, 2.1, '#4a7f96'); man(10.8, Y, 9.6, -2.6); man(23, Y, 9, -2.4); man(-24, Y, 10, 2.3); man(3, Y + 13.4, -15.6, .2); man(-28, Y + 13.4, -15.6, .3, '#4a7f96'); man(17, Y + 13.4, -15.6, -.3);

    /* ---- ปล่องลิฟต์ ---- */
    for (const s of [1, -1]) { b(1, 17, 20, s * 9.6, 30.4, 0, W1); b(20, 17, 1, 0, 30.4, s * 10.6, W1); for (const q of [1, -1]) b(1.1, 18, 1.1, s * 8.7, 30.4, q * 9.6, DK); }
    for (let y = 24; y < 39; y += 3.6) { for (const s of [1, -1]) { lamp(.14, .32, 14, s * 9.05, y, 0, acc, 1.9); lamp(13, .32, .14, 0, y, s * 10.05, acc, 1.9); b(.5, .5, 19, s * 9, y + 1.4, 0, DK); b(18, .5, .5, 0, y + 1.4, s * 10, DK); } }

    /* ---- โถงปล่อยตัว (พื้น y=0) ---- */
    b(17, 1, 76, -17.6, -.5, 14, W1); b(17, 1, 76, 17.6, -.5, 14, W1); b(18.4, 1, 14, 0, -.5, -17, W1); b(18.4, 1, 42, 0, -.5, 31, W1);
    b(54, 23, 1.4, 0, 11, -24, W1); for (const s of [1, -1]) { b(1.4, 23, 76, s * 26.6, 11, 14, W1); b(17.5, 1.4, 76, s * 17.8, 22.4, 14, DD); } b(18.4, 1.4, 14, 0, 22.4, -17.4, DD); b(18.4, 1.4, 41, 0, 22.4, 31.2, DD);
    for (let z = -20; z < 48; z += 11) { for (const s of [1, -1]) { b(1.6, 22, 2, s * 25.2, 11, z, DK); b(.8, 6, 1.2, s * 23.4, 19.4, z, DK, 0, 0, -s * .8); } b(52, 1, 1.4, 0, 21.4, z === 2 || z === -9 ? -21 : z, DK); }
    for (const s of [1, -1]) { lamp(.3, .5, 66, s * 25.4, 15.6, 14, CO, 1.7); lamp(1.6, .2, 60, s * 14.8, 21.5, 14, CO, 1.5); b(.6, 1.6, 66, s * 25.6, 3, 14, YE); A.push(cy(.4, 70, s * 25.3, 18, 14, RE, Math.PI / 2, 0, 8), cy(.3, 70, s * 25.2, 19.2, 14, ST, Math.PI / 2, 0, 8)); }
    b(9, 5.5, 3, -24, 12.2, 20, DK); lamp(7.4, 2.6, .2, -22.6, 12.7, 20, '#9fd8ff', .9); L[L.length - 1] = geo(G.put(new THREE.BoxGeometry(.2, 2.6, 9.6), -22.4, 12.7, 20), '#8fcdf5', .85); b(3, 5.5, 12, -24.2, 12.2, 20, DK); for (let i = 0; i < 5; i++) b(.1, 1.5, .5, -22.2, 12.2, 16.4 + i * 1.9, DD); /* ห้องควบคุม */
    for (const X of [0, 15, -15]) { b(9, 6.6, .7, X, 2.6, -13.4, W0, -.62); for (const s of [1, -1]) b(.5, 6, .5, X + s * 3.6, 2.2, -15.6, DK, .4); b(9.4, .35, .5, X, 5.2, -15.3, YE); /* แผ่นเบี่ยงไอพ่น */
      for (const s of [1, -1]) { const a = X ? -10 : 10.2; b(.5, .34, LN.EXIT - a, X + s * 2.1, .17, (LN.EXIT + a) / 2, ST); b(.9, .16, LN.EXIT - a, X + s * 2.1, .08, (LN.EXIT + a) / 2, DK); } b(1.1, .1, LN.EXIT - 10, X, .05, (LN.EXIT + 10) / 2, DD); if (X) b(1.1, .1, 20, X, .05, 0, DD); }
    /* อุโมงค์ */
    const z0 = 52, z1 = LN.EXIT, zl = z1 - z0, zc = (z0 + z1) / 2; b(54, 1, zl, 0, -.5, zc, W1); b(54, 1, zl, 0, 22.4, zc, DD); for (const s of [1, -1]) { b(1.4, 22, zl, s * 26.4, 11, zc, W1); b(9, 1.2, zl, s * 23.4, 19.4, zc, W0, 0, 0, -s * .8); b(5, 1.2, zl, s * 24.6, 1.4, zc, W0, 0, 0, s * .8); lamp(.35, .55, zl, s * 25.4, 8.2, zc, gl[2] > .9 ? CO : WM, 2.1); lamp(.35, .3, zl, s * 25.4, 13.4, zc, acc, 1.5); lamp(.7, .25, zl, s * 8, 21.6, zc, CO, 1.9); lamp(.22, .1, zl, s * 7.5, .06, zc, acc, 1.3); }
    for (let z = z0 + 8; z < z1; z += 15) { for (const s of [1, -1]) { b(1.6, 21, 1.8, s * 25.2, 10.5, z, DK); b(1.2, 8.6, 1.6, s * 22.4, 18.6, z, DK, 0, 0, -s * .82); } b(50, 1.1, 1.8, 0, 21.4, z, DK); }
    /* กรอบประตู */
    for (const s of [1, -1]) b(3, 23, 4, s * 25.4, 11, 50, YE); b(54, 2.6, 4, 0, 21, 50, YE); b(54, 1.4, 2.6, 0, 19.2, 48.6, DK); b(31, 3.8, .5, 0, 17.3, 47, DD); b(31.6, .3, .7, 0, 15.3, 47, YE); for (let x = -24; x < 25; x += 4) b(2, 2.65, .1, x, 21, 47.94, DD, 0, 0, .5);
    man(8.2, 0, 21, -2.7); man(-8.6, 0, -4, 1.4, '#4a7f96'); man(21.6, 0, 6, -1.6); man(-21, 0, 8, 1.6, '#4a7f96');
    R.add(mesh(A, mat), mesh(L, glow));

    /* ---- ประตูบานเลื่อน ---- */
    LN.door = [1, -1].map(s => { const g = [bx(25.5, 20, 1.6, s * 12.75, 10, 50.4, W0), bx(1.6, 20, 2, s * .9, 10, 50.4, YE)]; for (let y = 3; y < 20; y += 5) g.push(bx(23, .8, 2.2, s * 12.6, y, 50.4, DK)); for (let i = 0; i < 5; i++) g.push(bx(1.2, 3.4, .1, s * (4 + i * 4.4), 5.6, 49.2, i % 2 ? YE : DD, 0, 0, .6)); const m = mesh(g, mat); R.add(m); return m; });
    /* ---- แท่นลิฟต์ + ตัวหนีบเท้า (เคลื่อนที่) ---- */
    const pf = [bx(17.8, .8, 19.8, 0, -.4, 0, W0), bx(18, .5, .7, 0, -.2, 9.6, YE), bx(18, .5, .7, 0, -.2, -9.6, YE), bx(3, 1.6, 17, 6, -1.6, 0, DK), bx(3, 1.6, 17, -6, -1.6, 0, DK)]; for (const s of [1, -1]) pf.push(bx(.5, .34, 19.6, s * 2.1, .17, 0, ST), bx(.9, .16, 19.6, s * 2.1, .08, 0, DK)); LN.pf = mesh(pf, mat, true); R.add(LN.pf);
    const pg = []; for (const s of [1, -1]) for (const q of [1, -1]) pg.push(geo(G.put(new THREE.BoxGeometry(.6, .2, .6), s * 8.2, .12, q * 9), acc, 2.4)); LN.pf.add(mesh(pg, glow));
    LN.sh = [0, 15, -15].map(X => { const g = [bx(5.6, .5, 5.2, 0, .25, .2, DK), bx(6.2, .28, 1.2, 0, .3, 2.6, YE), bx(6.2, .28, 1.2, 0, .3, -2.4, YE)], m = mesh(g, mat, true); const cl = [1, -1].map(s => { const k = mesh([geo(G.put(G.box(.9, 1, 2.8, { c: .25, tx: .6 }), 0, .8, 0), YE), geo(G.put(G.box(1.5, .45, 1.8, { c: .12 }), -s * .5, 1.15, 0), ST), bx(1.6, .4, .8, s * .8, .5, 0, DK)], mat, true); k.position.x = s * 4; m.add(k); return k; }); m.position.set(X, X ? 0 : LN.Y, 0); R.add(m); return { m, cl, X }; });
    /* ---- ตัวจับไหล่ และแขนกล ---- */
    LN.clamp = [1, -1].map(s => { const m = mesh([bx(5.2, 1.1, 1.5, s * 2.6, 0, 0, DK), bx(4.6, .5, 1.8, s * 2.8, 0, 0, YE), bx(.8, 2.4, 2.6, 0, 0, .3, ST), bx(.5, 2, 2.2, -s * .5, 0, .3, DD)], mat, true); R.add(m); return m; });
    LN.arms = [[7.1, 15.5, -5.6], [-7.1, 15.5, -5.6], [6.9, 4.6, -4.4], [-6.9, 4.6, -4.4]].map(([x, y, z], i) => { const root = new THREE.Group(), l1 = new THREE.Group(), l2 = new THREE.Group(); root.position.set(x, Y + y, z); R.add(root); root.add(mesh([geo(new THREE.SphereGeometry(.95, 10, 8), DK)], mat, true)); root.add(l1); l1.add(mesh([bx(.9, .9, 6, 0, 0, 3, acc), bx(1.1, .5, 3, 0, .2, 2.6, DK), geo(G.put(new THREE.CylinderGeometry(.7, .7, 1.5, 10), 0, 0, 6, 0, 0, Math.PI / 2), DK)], mat, true)); l2.position.z = 6; l1.add(l2); l2.add(mesh([bx(.65, .65, 5, 0, 0, 2.5, '#d8dcd6'), geo(G.put(new THREE.CylinderGeometry(.5, .5, 1, 10), 0, 0, 5, 0, 0, Math.PI / 2), DK), bx(.3, .3, 1, .25, 0, 5.5, ST), bx(.3, .3, 1, -.25, 0, 5.5, ST)], mat, true)); return { root, l1, l2, T: new V3(x * .8, Y + y, 1), to: new V3(), w: 0, i }; });
    /* ---- เครนเหนือหัว ---- */
    LN.crane = mesh([bx(6, 1.4, 3, 0, Y + 27.5, 8, YE), bx(.16, 8, .16, .8, Y + 23, 8, DD), bx(.16, 8, .16, -.8, Y + 23, 8, DD), bx(3.4, 1, 1.6, 0, Y + 18.8, 8, DK), bx(3.8, 2.4, 2.6, 0, Y + 17, 8, W0)], mat); LN.crane.position.x = -24; R.add(LN.crane);
    /* ---- ไฟสัญญาณ ---- */
    LN.sig = []; for (const X of [7.4, -7.4]) { R.add(mesh([bx(.4, 5, .4, X, 2.5, 17, DK), bx(1.5, 4.4, .8, X, 5.6, 17, DD)], mat)); [0, 1, 2].forEach(i => { const m = new THREE.MeshBasicMaterial({ color: 0x220a06 }), k = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .2, 16).rotateX(Math.PI / 2), m); k.position.set(X, 7 - i * 1.4, 16.5); R.add(k); LN.dis.push(m); LN.sig.push([i, m]); }); }
    /* ---- คนโบกสัญญาณ ---- */
    { const g = new THREE.Group(), bd = [bx(.17, .82, .2, .14, .41, 0, '#2c3440'), bx(.17, .82, .2, -.14, .41, 0, '#2c3440'), bx(.52, .64, .3, 0, 1.12, 0, '#e8c22e'), bx(.54, .1, .32, 0, 1.1, 0, '#e8ecec'), bx(.22, .24, .24, 0, 1.56, 0, '#c99a78'), bx(.32, .18, .34, 0, 1.68, 0, '#e8ecec')]; g.add(mesh(bd, mat, true)); LN.mar = [1, -1].map(s => { const a = new THREE.Group(); a.position.set(s * .34, 1.36, 0); a.add(mesh([bx(.13, .6, .14, 0, -.3, 0, '#e8c22e')], mat)); a.add(mesh([geo(G.put(new THREE.CylinderGeometry(.06, .05, .7, 8), 0, -.92, 0), '#ff7a3a', 3)], glow)); g.add(a); return a; }); g.position.set(-5.6, 0, 13.5); g.rotation.y = Math.PI - .3; R.add(g); }
    /* ---- กรวยแสงและแสงบนพื้น ---- */
    const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(.55, .47, .34) } }, vertexShader: 'varying vec2 u; varying float e; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); e=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; varying vec2 u; varying float e; void main(){ gl_FragColor=vec4(c*pow(clamp(u.y,1e-4,1.),1.6)*pow(clamp(e,1e-4,1.),1.7)*.34,1.); }' }); LN.dis.push(cm);
    for (const [X, y, z, h, r] of [[0, Y, 2, 28.5, 10], [19, Y, 2, 28.5, 8], [-19, Y, 2, 28.5, 8], [38, Y, 2, 28.5, 8], [-38, Y, 2, 28.5, 8], [0, 0, 20, 21, 7], [15, 0, 4, 21, 7], [-15, 0, 4, 21, 7]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(1.6, r, h, 28, 1, true), cm); k.position.set(X, y + h / 2, z); k.layers.set(1); R.add(k); }
    const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: true, vertexShader: 'varying vec2 u; varying vec3 k; void main(){u=uv;k=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; varying vec3 k; void main(){ float r=length(u-.5)*2.; gl_FragColor=vec4(k*pow(max(1e-4,1.-r),1.5),1.); }' }); LN.dis.push(pm);
    const pl = [[0, Y, 14, 13, [.5, .4, .26]], [19, Y, 10, 12, [.34, .28, .2]], [-19, Y, 10, 12, [.34, .28, .2]], [15, 0, 5, 11, [.2, .28, .34]], [-15, 0, 5, 11, [.2, .28, .34]], [0, 0, 24, 13, [.26, .34, .4]], [0, 0, 44, 18, gl.map(v => v * .5)]].map(([x, y, z, r, c]) => { const g = new THREE.PlaneGeometry(r * 2, r * 2).toNonIndexed(); g.rotateX(-Math.PI / 2); g.translate(x, y + .04, z); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => c[i % 3]), 3)); return g; }); { const k = new THREE.Mesh(G.merge(pl), pm); k.layers.set(1); R.add(k); }
    /* ---- ปากอุโมงค์สว่างจ้าสีฟ้าของแมพ ---- */
    LN.exM = new THREE.MeshBasicMaterial({ color: new THREE.Color(gl[0] * 3.4, gl[1] * 3.4, gl[2] * 3.4), fog: false }); LN.dis.push(LN.exM); { const k = new THREE.Mesh(new THREE.PlaneGeometry(56, 26), LN.exM); k.rotation.y = Math.PI; k.position.set(0, 11, LN.EXIT + .5); R.add(k); }
    /* ---- ป้ายตัวหนังสือ ---- */
    const F = FRAMES[me.frame], cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768; const x = cv.getContext('2d'), row = (i, s, c, sz = 84, al = 'center') => { x.font = `700 ${sz}px ${FT}`; x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(s, al === 'left' ? 20 : 512, i * 128 + 66, 990); };
    row(0, F.no, '#f0ead8', 124); row(1, 'อู่ซ่อมบำรุง ' + F.mk, '#f0ead8', 74); row(2, 'ชั้นปล่อยตัว', '#ffd36a', 96); row(3, 'ปลายทาง ' + W.map.th, '#dff3ff', 78); row(4, 'ระวังรางดีด ห้ามยืนหน้าราง', '#ffcf5a', 66); row(5, '1    2    3    4    5', '#f0ead8', 110);
    const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8; const tm = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); tm.color.setScalar(.62); LN.dis.push(tx, tm);
    const sg = (i, w, x0, y0, z0, ry, u0 = 0, u1 = 1) => { const h = w * .125 * 1 / (u1 - u0), g = new THREE.PlaneGeometry(w, h), v = g.attributes.uv; for (let k = 0; k < 4; k++) v.setXY(k, lerp(u0, u1, v.getX(k)), 1 - (i + 1) / 6 + v.getY(k) / 6); const m = new THREE.Mesh(g, tm); m.rotation.y = ry; m.position.set(x0, y0, z0); R.add(m); return m; };
    sg(0, 13, 0, Y + 25.4, -19.9, 0, .22, .78); sg(1, 26, 28.5, Y + 24, -19.9, 0); sg(1, 26, -28.5, Y + 24, -19.9, 0); sg(3, 30, 0, 17.3, 46.65, Math.PI); sg(2, 26, 0, 17, -23.2, 0); sg(4, 22, 25.8, 6.6, 26, -Math.PI / 2); sg(4, 22, -25.8, 6.6, 34, Math.PI / 2);
    LN.lamps = [];
  },

  /* ---------- เดินฉาก ---------- */
  step(dt) {
    LN.pt = LN.t; LN.t += dt; const t = LN.t, T = LN.T, me = Gm.me; W.time += dt; LN.pad(); if (!LN.on) return; const at = x => LN.pt < x && t >= x;
    if (LN.hang && t >= T.out) { LN.unhang(); LN.drop0(); }
    if (LN.hang) LN.inside(dt, t, T, at); else { LN.outside(dt, t, T, at); }
    if (LN.on && t >= T.end) LN.end();
  },
  pad() { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g && g.connected && g.mapping === 'standard'), p = !!(g && (g.buttons[0].pressed || g.buttons[9].pressed)); if (p && !LN.pb) { In.dev = 'pad'; LN.skip(); } LN.pb = p; },

  inside(dt, t, T, at) {
    const Y = LN.Y, me = LN.me, u = me.u, m = me.m, c = W.cam, ez = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, A = LN.arms, P = (x, y, z) => LN._p.set(x, y, z);
    /* --- เกราะประกอบตัวจากเท้าขึ้นหัว --- */
    m.mat.u.uFit.value = LN.short ? 0 : 1 - clamp((t - .25) / 2.35, 0, 1); for (let i = 0; i < 5; i++) if (at(.75 + i * .42)) { SND.clang(P(0, Y + 5, 0)); SND.n({ f: 900, f2: 200, d: .18, v: .35 }); FX.spark(P(rnd(-2.4, 2.4), Y + 1.5 + i * 2, 2), 16, [1, .72, .3], 13, .5, .3); }
    /* --- ลิฟต์ --- */
    const lk = ez(T.lift + .1, T.deck - .12), y = lerp(Y, 0, lk); LN.pf.position.y = y; LN.sh[0].m.position.y = y; if (at(T.lift + .05)) { SND.n({ f: 260, f2: 90, d: 2.2, v: .7 }); SND.t({ f: 58, f2: 96, d: 2.1, v: .4, ty: 'sawtooth' }); LN.steam(0, Y + .6, 0, 14, 8); FX.shake = .6; } if (at(T.deck - .16) && !LN.short) { SND.boom(P(0, 0, 0), 5); FX.shake = .7; LN.steam(0, .3, 0, 22, 9); }
    /* --- รางดีด --- */
    const gt = Math.max(0, t - T.go), z = 65 * gt * gt, v = 130 * gt; u.pos.set(0, y + .5, z); u.vel.set(0, 0, gt > 0 ? 24 + Math.min(26, v * .4) : 0); u.siege = t > T.lock + .15 ? 1 : 0; u.ab = gt > 0 || t > T.go - .35; LN.sh[0].m.position.z = z;
    LN.wing.forEach((o, i) => { const X = i ? -15 : 15, dk = t > T.lift + 1, g2 = Math.max(0, gt - .22 - i * .16), z2 = 65 * g2 * g2; o.u.pos.set(dk ? X : o.bx, dk ? .5 : Y + .5, dk ? z2 : -1); o.u.vel.z = g2 > 0 ? 24 + Math.min(26, g2 * 52) : 0; o.u.siege = dk && t > T.lock + .3 ? 1 : 0; o.u.ab = g2 > 0; o.m.mat.u.uGlow.value = dk ? 1.1 : .3; const s = LN.sh[i + 1]; s.m.position.z = dk ? z2 : 0; if (g2 > 0 && g2 < 1.6) LN.jet(X, 6, z2 - 1.6, g2); });
    LN.sh.forEach((s, i) => { const o = ez(T.lock + .1 + i * .12, T.lock + .4 + i * .12); s.cl[0].position.x = lerp(4, 2.95, o); s.cl[1].position.x = -lerp(4, 2.95, o); }); if (at(T.lock + .38)) { SND.clang(P(0, 1, 0)); SND.boom(P(0, 0, 0), 3); FX.shake = .45; for (const s of [1, -1]) FX.spark(P(s * 2.9, 1, .4), 20, [1, .75, .35], 12, .5, .3); }
    /* --- ตา --- */
    const ey = LN.short ? 1.2 : t < T.eye + .5 ? .04 : t < T.eye + .82 ? (Math.sin(t * 90) > 0 ? 1.9 : .15) : lerp(2.6, 1.15, clamp((t - T.eye - .82) / .7, 0, 1)); m.mat.u.uGlow.value = ey; if (at(T.eye + .5)) SND.t({ f: 320, f2: 1500, d: .5, v: .2, ty: 'triangle' }); if (at(T.eye + .82)) { SND.t({ f: 1760, d: .5, v: .14 }); SND.t({ f: 880, d: .7, v: .12, ty: 'triangle' }); }
    /* --- ตัวจับไหล่ปลด --- */
    const co = ez(T.eye + 1.15, T.eye + 1.5); LN.clamp.forEach((k, i) => { const s = i ? -1 : 1; k.position.set(s * lerp(3.7, 7.4, co), Y + LN.hy * .76, -.6); k.visible = t < T.deck; }); if (at(T.eye + 1.15)) { SND.n({ f: 5200, f2: 900, d: .9, v: .55, ty: 'highpass' }); SND.clang(P(0, Y + 8, 0)); for (const s of [1, -1]) for (let i = 0; i < 14; i++) FX.smoke.emit(s * 3.8, Y + LN.hy * .76, rnd(-1, 1), s * rnd(5, 12), rnd(-1, 4), rnd(1, 6), [.6, .66, .68], rnd(.5, 1), .5, 3, .4, 0, 2.4); }
    /* --- แขนกลเชื่อม --- */
    for (const a of A) { a.w -= dt; const busy = t < 2.75; if (a.w <= 0 && busy) { a.w = rnd(.4, .75); const s = a.i % 2 ? -1 : 1, hi = a.i < 2; a.to.set(s * rnd(1.7, 3), Y + (hi ? rnd(6.4, 9.4) : rnd(2, 5)), rnd(.9, 1.9)); if (LN.fx.w !== a.i) SND.t({ p: a.to, f: rnd(200, 320), f2: rnd(380, 520), d: .22, v: .1, ty: 'sawtooth' }); LN.fx.w = a.i; } if (!busy) { const s = a.i % 2 ? -1 : 1; a.to.set(s * 8.4, a.root.position.y + (a.i < 2 ? 8 : 6), -3); } a.T.lerp(a.to, 1 - Math.exp(-(busy ? 9 : 4.5) * dt)); LN.ik(a); if (busy && a.w < .3 && Math.random() < .75) { FX.fire.emit(a.T.x, a.T.y, a.T.z, 0, 0, 0, [.7, .85, 1], .07, rnd(1, 2.6), .4); FX.spark(a.T, 3, [1, .7, .3], 11, .45, .22); if (SND.gate('wd', 120)) SND.n({ p: a.T, f: 6000, f2: 3500, d: .1, v: .12, ty: 'highpass' }); } }
    LN.crane.position.x = -30 + t * 3.4;
    /* --- ประตู ไฟสัญญาณ คนโบก --- */
    const dk = ez(T.deck + .15, T.deck + 1.35); LN.door[0].position.x = dk * 24.6; LN.door[1].position.x = -dk * 24.6; if (at(T.deck + .15)) { SND.n({ f: 380, f2: 140, d: 1.3, v: .65 }); SND.t({ f: 82, f2: 60, d: 1.3, v: .35, ty: 'sawtooth' }); SND.alarm(); } if (at(T.deck + 1.35)) { SND.boom(P(0, 2, 50), 4); FX.shake = .35; }
    const cd = [T.go - 1.05, T.go - .7, T.go - .35]; cd.forEach((x, i) => { if (at(x)) SND.t({ f: 740, d: .13, v: .16, ty: 'square' }); }); if (at(T.go)) SND.t({ f: 1480, d: .5, v: .18, ty: 'square' }); for (const [i, q] of LN.sig) { if (t >= T.go) q.color.setRGB(.3, 3.2, 1.2); else if (t >= cd[i]) q.color.setRGB(3.4, i === 2 ? 1.9 : .5, .15); else q.color.setRGB(.05, .012, .008); }
    const w = t > T.go - .5 ? 1 : 0; LN.mar[0].rotation.x = damp(LN.mar[0].rotation.x, w ? -1.5 : -2.5 + Math.sin(t * 7) * .5, 12, dt); LN.mar[1].rotation.x = damp(LN.mar[1].rotation.x, w ? -1.5 : -2.5 - Math.sin(t * 7) * .5, 12, dt);
    /* --- ไอพ่นและควัน --- */
    if (t > T.go - .35 && gt < 1.5) LN.jet(0, 6, z - 1.6, gt + .1); if (at(T.go - .35)) SND.n({ f: 300, f2: 2400, d: .5, v: .6, ty: 'bandpass' }); if (at(T.go)) { SND.boom(P(0, 3, 0), 12); SND.n({ f: 2600, f2: 240, d: 2.4, v: .95 }); SND.t({ f: 70, f2: 260, d: 2.2, v: .5, ty: 'sawtooth' }); FX.shake = 1.3; for (const s of [1, -1]) FX.spark(P(s * 2.1, .5, 0), 40, [1, .7, .3], 26, .6, .4); } if (gt > 0 && gt < 1.9) { for (const s of [1, -1]) FX.spark(P(s * 2.1, .5, z - 1), 3, [1, .72, .32], 16, .35, .3); FX.shake = Math.max(FX.shake, .55); }
    if (at(T.side + .22)) SND.n({ f: 3200, f2: 200, d: .6, v: .9, ty: 'bandpass', q: .4 }); if (Math.random() < dt * 5 && t < T.lift) FX.smoke.emit(rnd(-40, 40), Y + rnd(1, 12), rnd(-10, 20), rnd(-1, 1), .3, 0, [.3, .33, .34], 3, 3, 7, .07);

    for (const o of [me, ...LN.mates]) poseMech(o.m, o.u, dt);
    LN.cam(c, t, T, z, y, m); FX.tick(dt); const f = c.position; for (let i = 0; i < 1; i++) { const s = 170 / 2048 * 4, q = gt > 0 ? z : 0; W.sunL.target.position.set(0, y, Math.round(q / s) * s); W.sunL.position.copy(W.sunL.target.position).addScaledVector(W.sunHi, 210); } W.fin.uniforms.t.value = W.time % 10; W.camVel = null;
    LN.white = clamp((t - T.out + .34) / .34, 0, 1) ** 2;
  },
  _p: new V3(), _a: new V3(), _b: new V3(),
  steam(x, y, z, n, r) { for (let i = 0; i < n; i++) { const a = i / n * 6.28; FX.smoke.emit(x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * rnd(2, 7), rnd(1, 5), Math.sin(a) * rnd(2, 7), [.5, .55, .57], rnd(.7, 1.5), 1.2, 4.5, .34, 0, 1.6); } },
  jet(x, y, z, g) { for (let i = 0; i < 3; i++) FX.fire.emit(x + rnd(-1.2, 1.2), y + rnd(-.6, .6), z, rnd(-3, 3), rnd(-5, 1), -rnd(26, 60), [1, .62, .28], rnd(.12, .28), rnd(1.6, 3.2), .4); if (Math.random() < .8) FX.smoke.emit(x + rnd(-2, 2), rnd(.5, 3), z - 3, rnd(-9, 9), rnd(1, 6), -rnd(8, 22), [.4, .42, .43], rnd(.8, 1.6), 2, 8, .34, 0, 1.4); },
  /* แขนสองท่อน: หาองศาข้อศอกจากระยะถึงเป้า */
  ik(a) { const d = LN._a.subVectors(a.T, a.root.position), l = clamp(d.length(), 2, 10.8); a.root.lookAt(a.T); const p = Math.acos(clamp((36 + l * l - 25) / (12 * l), -1, 1)), q = Math.acos(clamp((36 + 25 - l * l) / 60, -1, 1)); a.l1.rotation.x = -p; a.l2.rotation.x = Math.PI - q; },

  /* ---------- กล้อง ---------- */
  cam(c, t, T, z, y, m) {
    const Y = LN.Y, k = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, li = (a, b) => clamp((t - a) / (b - a), 0, 1), p = c.position, q = LN._b; let fv = 45; const nar = c.aspect < .9 ? 1.5 : 1;
    if (t < T.eye) { const a = li(-.35, T.eye); p.set(lerp(15.5, 9.5, a), Y + lerp(2, 4.6, a), lerp(25, 17.5, a) * nar); q.set(lerp(1.5, .4, a), Y + lerp(6.8, 6.1, a), 0); fv = 47; }
    else if (t < T.lift) { const h = m.S.head.getWorldPosition(LN._a), a = k(T.eye, T.lift); p.set(h.x + lerp(4.4, 2.6, a), h.y + lerp(-1.4, -.5, a), h.z + lerp(9.4, 7.4, a) * nar); q.set(h.x - (nar > 1 ? 0 : lerp(2.3, 1.7, a)), h.y - (nar > 1 ? 1.4 : .35), h.z); fv = 35; }
    else if (t < T.deck) { const a = k(T.lift, T.deck); p.set(lerp(-6.6, -5.4, a), y + lerp(5.6, 1.6, a), lerp(8.6, 9.2, a)); q.set(0, y + lerp(4.4, 7.4, a), 0); fv = 66; }
    else if (t < T.lock) { const a = li(T.deck, T.lock); p.set(lerp(8.4, 7, a), lerp(4.6, 3.6, a), lerp(-11.6, -11, a)); q.set(lerp(-1.6, -.6, a), 7.2, 20); fv = 70; }
    else if (t < T.go) { const a = li(T.lock, T.go); p.set(lerp(-8.8, -6.8, a) * (nar > 1 ? 1.5 : 1), lerp(1, 2.3, a), lerp(11.4, 12.4, a) * (nar > 1 ? 1.15 : 1)); q.set(lerp(-.6, .5, a), lerp(4.4, 6.2, a), 0); fv = lerp(52, 46, a); }
    else if (t < T.side) { const g = t - T.go; p.set(4.6, 2.3 + g * 1.4, -9.6 + g * 7); q.set(0, 5.6, z + 6); fv = 62 - g * 10; }
    else if (t < T.run) { p.set(-13.5, 2.6, 82); q.set(0, 6, z + 2); fv = 58; }
    else { p.set(5.2, 6.6, z - 15.5); q.set(-.6, 7.6, z + 40); fv = lerp(66, 88, k(T.run, T.out)); }
    c.up.set(0, 1, 0); const s = FX.shake * FX.shake * .3 + FX.shake * .1, w = W.time * 34; p.x += Math.sin(w) * s * .6; p.y += Math.sin(w * 1.3 + 2) * s * .6; c.lookAt(q.x + Math.sin(w * .9) * s * .3, q.y, q.z); if (Math.abs(c.fov - fv) > .02) { c.fov = fv; c.updateProjectionMatrix(); }
  },

  /* ---------- ออกอุโมงค์: บินลงสนามจริง ---------- */
  drop0() {
    const me = Gm.me; for (const u of Gm.units) if (u !== me && u.kind === 'mech' && u.team === me.team && !u.dummy) { if (u.local) { u.pos.y += rnd(46, 74); u.vel.set(0, -12, 0); u.ground = false; u.invT = 4; } } Gm.proj = []; LN.ld = false; SND.n({ f: 900, f2: 2600, d: 1.1, v: .5, ty: 'bandpass' });
    /* กล้องรับตอนลงพื้น: ลองหลายมุม เลือกมุมที่ไม่มีอะไรบังและพื้นไม่ต่างระดับ */
    const f = LN.F, P = LN.P1; LN.sd = new V3(-f.z, 0, f.x); let best = -1; const o = new V3(P.x, P.y + 6, P.z), d = new V3(); for (const a of [.38, -.38, .8, -.8, 1.25, -1.25, 0, 1.8, -1.8]) { const q = me.yaw + a; d.set(Math.sin(q), 0, Math.cos(q)); const l = Math.min(23, W.ray(o, d, 25) - 1.6), x = P.x + d.x * l, z = P.z + d.z * l, g = W.ground(x, z, P.y + 9), y = Math.max(g < -100 ? P.y : g, W.map.water ? 0 : -99, P.y - 2) + 1.7, sc = l - Math.abs(y - P.y - 1.7) * 1.5 - Math.abs(a) * 1.2; if (sc > best) { best = sc; LN.G = new V3(x, y, z); } }
  },
  outside(dt, t, T, at) {
    const me = Gm.me, c = W.cam, P0 = LN.P0, P = LN.P1, k = clamp((t - T.out) / (T.land - T.out), 0, 1), hk = 1 - Math.pow(1 - k, 1.35), yk = Math.pow(k, 1.5), ox = me.pos.x, oy = me.pos.y, oz = me.pos.z; me.invT = 3;
    if (k < 1) { me.pos.set(lerp(P0.x, P.x, hk), lerp(P0.y, P.y, yk), lerp(P0.z, P.z, hk)); if (dt > 0) me.vel.set((me.pos.x - ox) / dt, (me.pos.y - oy) / dt, (me.pos.z - oz) / dt).clampLength(0, 75); me.ground = false; me.ab = k < .62; me.siege = 0; } else { me.pos.copy(P); me.ground = true; me.ab = false; if (!LN.ld) { LN.ld = true; me.vel.set(0, 0, 0); landed(me, 42); me.landT = .5; FX.shake = 1.1; SND.boom(P, 7); FX.puff(LN._p.copy(P).setY(P.y + 1), 14, 5, W.map.dustC || [.45, .48, .46], 1.4, 5, .5); } if (me.landT > 0) me.landT -= dt; }
    me.pitch = 0; if (k > .6 && k < 1 && Math.random() < .8) { FX.fire.emit(me.pos.x + rnd(-1.5, 1.5), me.pos.y + .6, me.pos.z + rnd(-1.5, 1.5), 0, -26, 0, [1, .7, .35], .2, 2.4, .4); }
    FX.tr.count = 0; stepGame(dt); if (!LN.on || !Gm.on) return; poseAll(dt); FX.tick(dt); W.tick(dt, me.pos); const f = LN.F, s = LN.sd, cut = T.out + 1.25;
    if (t < cut) { const a = (t - T.out) / 1.25; c.position.copy(me.pos).addScaledVector(f, -lerp(15, 19, a)).addScaledVector(s, lerp(3, 7, a)); c.position.y += lerp(3, 7.5, a); LN._b.copy(me.pos).addScaledVector(f, 34); LN._b.y -= lerp(2, 11, a); c.fov = lerp(82, 64, a); }
    else { c.position.copy(LN.G); LN._b.copy(me.pos); LN._b.y += 5.6; c.fov = (c.aspect < .9 ? 1.35 : 1) * lerp(40, 48, clamp((t - cut) / 1.2, 0, 1)); }
    const q = FX.shake * FX.shake * .3 + FX.shake * .08, w = W.time * 34; c.position.x += Math.sin(w) * q * .5; c.position.y += Math.sin(w * 1.3 + 2) * q * .5; c.up.set(0, 1, 0); c.lookAt(LN._b); c.updateProjectionMatrix(); W.camVel = me.vel; LN.white = Math.pow(clamp(1 - (t - T.out) / .7, 0, 1), 1.6);
  },

  /* ---------- ตัวหนังสือทับภาพ ---------- */
  hud(x, w, h) {
    const t = LN.t, T = LN.T, S = clamp(Math.min(w / 1180, h / 660), .56, 1.3), me = Gm.me; if (!me) return; const F = FRAMES[me.frame], tl = (a, b, i = .35, o = .3) => clamp((t - a) / i, 0, 1) * clamp((b - t) / o, 0, 1), wide = w > h, bh = h * (wide ? .095 : .07) * clamp((t - LN.t0) / .4 + (LN.short ? 0 : 1), 0, 1) * clamp((T.end - t) / .35, 0, 1), L = Math.max(22 * S, w * .045);
    const tx = (s, X, Y, sz, col, al = 'left', wt = 600, a = 1, it = '') => { if (a <= 0) return; x.globalAlpha = a; x.font = `${it}${wt} ${sz * S}px ${FT}`; x.textAlign = al; x.lineJoin = 'round'; x.lineWidth = 4 * S; x.strokeStyle = 'rgba(6,10,12,.55)'; x.strokeText(s, X, Y); x.fillStyle = col; x.fillText(s, X, Y); x.globalAlpha = 1; };
    x.textBaseline = 'middle'; if (LN.white > 0) { const g = LN.gl; x.fillStyle = `rgba(${g.map(v => Math.round(lerp(200, 255, v))).join()},${LN.white})`; x.fillRect(0, 0, w, h); } const bk = LN.short ? 1 - (t - LN.t0) / .35 : 1 - (t - LN.t0) / .7; if (bk > 0) { x.fillStyle = `rgba(5,8,9,${clamp(bk, 0, 1)})`; x.fillRect(0, 0, w, h); }
    for (const c of [T.eye, T.lift, T.deck]) if (!LN.short && t > c - .07 && t < c + .1) { x.fillStyle = `rgba(5,8,9,${t < c ? (t - c + .07) / .07 : 1 - (t - c) / .1})`; x.fillRect(0, 0, w, h); }
    x.fillStyle = '#05080a'; x.fillRect(0, 0, w, bh); x.fillRect(0, h - bh, w, bh);
    /* ชื่อหุ่น */
    let a = tl(.35, T.eye); if (a > 0) { const Y = h - bh - 132 * S, o = (1 - clamp((t - .35) / .35, 0, 1)) * 26 * S; x.fillStyle = LN.acc; x.globalAlpha = a; x.fillRect(L - 14 * S, Y - 34 * S, 4 * S, 146 * S); x.globalAlpha = 1; tx(F.th, L + o, Y, 62, IV, 'left', 700, a, 'italic '); tx(`${F.no}  ${F.mk}`, L + o, Y + 44 * S, 18, LN.acc, 'left', 700, a); ['R', 'L', 'B'].forEach((k, i) => tx(WEAPONS[me.load[k]].th, L + o, Y + (70 + i * 20) * S, 15, '#d5ded9', 'left', 500, a * clamp((t - .9 - i * .25) / .3, 0, 1))); }
    /* ตรวจระบบ */
    a = tl(T.eye + .3, T.lift); if (a > 0) { const Y = wide ? h / 2 - 36 * S : h - bh - 112 * S; [['แกนพลังงาน', .35], ['ข้อต่อทุกจุด', .55], ['อาวุธและกระสุน', .75], ['ระบบล็อกเป้า', .95]].forEach(([s, d], i) => { const b = clamp((t - T.eye - d) / .2, 0, 1); tx(s, L, Y + i * 27 * S, 17, IV, 'left', 500, a * b); tx('พร้อม', L + 176 * S, Y + i * 27 * S, 17, '#8fe6c6', 'left', 700, a * clamp((t - T.eye - d - .22) / .1, 0, 1)); }); }
    a = tl(T.lift + .4, T.deck - .1); if (a > 0) { tx('ชั้นปล่อยตัว', w - L, h / 2 - 16 * S, 26, IV, 'right', 700, a); tx(`${Math.max(0, Math.round(LN.pf ? LN.pf.position.y : 0))} ม.`, w - L, h / 2 + 18 * S, 22, LN.acc, 'right', 700, a); }
    /* นับถอยหลัง */
    a = tl(T.go - 1.05, T.go + .55, .05, .2); if (a > 0) { const n = t < T.go ? Math.ceil((T.go - t) / .35) : 0, q = n ? ((T.go - t) / .35) % 1 : 1; tx(n ? '' + Math.min(3, n) : 'ปล่อยตัว!', w - L, h * .28, n ? 84 + q * 18 : 62, n ? '#ffb13d' : '#8dffc0', 'right', 700, a, 'italic '); }
    if (t > T.go + .3 && t < T.out - .15) tx(`${Math.round((t - T.go) * 130 * 3.6).toLocaleString('en')} กม./ชม.`, w - L, h - bh - 34 * S, 30, IV, 'right', 700, 1, 'italic ');
    /* ชื่อแมพ */
    a = tl(T.out + .5, T.land - .15, .4, .3); if (a > 0) { tx(W.map.th, L, h - bh - 78 * S, 50, IV, 'left', 700, a, 'italic '); tx(`${W.map.en}  ${LN.M.th}`, L, h - bh - 36 * S, 17, YL, 'left', 700, a); }
    /* บทพูดวิทยุ */
    const D = LN.lines || (LN.lines = []); const say = [[.3, 2.2, 'ช่าง', 'เร่งมือหน่อย เกราะชุดสุดท้ายแล้ว'], [2.45, 3.25, 'ช่าง', 'ครบแล้ว ถอยแขนกล!'], [T.eye + .3, T.lift - .05, 'ศูนย์', `${F.th} เปิดระบบได้`], [T.lift + .3, T.deck - .1, 'ศูนย์', 'ปลดตัวจับแล้ว ส่งลงชั้นปล่อยตัว'], [T.deck + .3, T.lock, 'ศูนย์', 'เปิดประตูราง ทางสะดวก'], [T.lock + .15, T.go - .1, 'ศูนย์', LN.wing.length || LN.wg ? 'ทั้งหน่วยล็อกเท้ากับราง เตรียมปล่อย' : 'ล็อกเท้ากับราง เตรียมปล่อย'], [T.go + .35, T.out, Save.name || 'นักบิน', `${F.th} ออกตัว!`]].find(q => t > q[0] && t < q[1]); if (say) { const al = tl(say[0], say[1], .15, .15), Y = h - bh / 2; x.font = `600 ${17 * S}px ${FT}`; const W2 = x.measureText(say[2] + '  ' + say[3]).width; tx(say[2], w / 2 - W2 / 2, Y, 17, '#ff9cc2', 'left', 700, al); tx(say[3], w / 2 + W2 / 2, Y, 17, IV, 'right', 600, al); }
    if (t > LN.t0 + .6) tx(In.dev === 'touch' ? 'แตะเพื่อข้าม' : In.dev === 'pad' ? 'กด A เพื่อข้าม' : 'กด Space เพื่อข้าม', w - L, Math.max(bh / 2, 18 * S), 14.5, '#b9c7bf', 'right', 500, .85);
  },
  init() { addEventListener('keydown', e => { if (LN.on && ['Space', 'Enter', 'Escape', 'KeyG'].includes(e.code) && !e.repeat) { e.preventDefault(); LN.skip(); } }); addEventListener('mousedown', () => { if (LN.on && In.dev !== 'touch') LN.skip(); }); addEventListener('touchstart', () => { if (LN.on) LN.skip(); }, { passive: true }); },
};
