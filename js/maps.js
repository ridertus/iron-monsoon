/* ============================================================
   maps.js : แมพทั้ง 5 สร้างจากโค้ดด้วย seed เดียวกันทุกเครื่อง
   หลักวางแมพ: แต่ละแมพเน้นระยะยิงไม่เหมือนกัน ความสูงเป็นขั้น
   ขั้นละราวหนึ่งตัวหุ่น และมีจุดยึด A B C ให้คนวนเข้าหากัน
   ============================================================ */
/* กล่องเครื่องมือก่อสร้าง ใช้ร่วมกันทุกแมพ */
function builder(seed) {
  const R = mulberry(seed), rr = (a, b) => a + R() * (b - a), T = { R, rr, L: [], cloth: [] };
  T.mats = [0, 1, 2, 3, 4].map(i => W.facade(i, R)); T.plain = new THREE.MeshLambertMaterial({ vertexColors: true }); T.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  T.add = (g, m, sh = true) => { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = sh; W.grp.add(k); return k; };
  T.pl = (w, h, d, x, y, z, c) => { T.L.push(W.wall(w, h, d, x, y, z, c)); }; T.slab = (w, h, d, x, y, z, c) => { T.pl(w, h, d, x, y, z, c); W.solid(x, y, z, w, h, d); };
  T.geo = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count, k = new THREE.Color(c).convertSRGBToLinear(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); G.put(g, x, y, z, rx, ry, rz); for (const q of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(q)) g.deleteAttribute(q); return g; };
  T.put = (...a) => { T.L.push(T.geo(...a)); };
  T.lamps = []; T.lamp = (x, y, z, s, c = '#ffb057') => T.lamps.push([x, y, z, s, c]);
  T.pools = []; T.pool = (x, y, z, r, c = [1, .55, .2]) => T.pools.push([x, y, z, r, c]);
  const reg = b => { b.id = W.blds.length; b.dead = false; b.t = 0; b.hp = b.max; if (b.by === undefined) b.by = RULES.street; W.blds.push(b); return b; };
  /* ตึกพังได้ */
  const tints = ['#d8d3c2', '#c3cfc9', '#d9bfa0', '#b9c6c2', '#cfd2c8', '#c9a89a', '#a9bcae'];
  T.tower = (x, z, w, d, h, st, tier, o = {}) => {
    const by = o.by === undefined ? RULES.street : o.by, tint = o.tint || tints[Math.floor(R() * tints.length)], L = [W.wall(w, h, d, 0, h / 2, 0, tint)];
    if (tier) { L.push(W.wall(w + 2.4, 7, d + 2.4, 0, 3.5, 0, tint), W.wall(w * .5, 5, d * .5, 0, h + 2.5, 0, '#8d958f'), W.wall(.5, 14, .5, w * .15, h + 11, 0, '#5a615d')); }
    for (let i = 0, n = 2 + Math.floor(R() * 3); i < n; i++) L.push(W.wall(rr(1.4, 3), rr(1, 2.4), rr(1.4, 3), rr(-w * .36, w * .36), h + .8, rr(-d * .36, d * .36), '#7c847e'));
    if (st === 2 || st === 0) for (let f = 5; f < h - 2; f += 7.2) L.push(W.wall(w + 1.1, .35, d + 1.1, 0, f, 0, '#aeb2a6'));
    const m = T.add(G.merge(L), T.mats[st]); m.position.set(x, by, z); const b = reg({ x, z, w, d, h, m, by, max: Math.round(320 + w * d * h * .2) }); b.box = W.solid(x, by + h / 2, z, w, h, d, b);
    if (!o.nosign && R() < (tier ? .5 : .95)) { const Q = [], n = tier ? 1 : 1 + Math.floor(R() * 2); for (let i = 0; i < n; i++) { const f = Math.floor(R() * 4), sw = Math.min((f % 2 ? d : w) * .86, 13), sh = sw / 4, sy = clamp(rr(6, h * .7), 4.5, h - 3), o = .16, g = W.signQuad(Math.floor(R() * 16), sw, sh); g.rotateY(f * Math.PI / 2); g.translate([0, w / 2 + o, 0, -w / 2 - o][f], sy, [d / 2 + o, 0, -d / 2 - o, 0][f]); Q.push(g); } m.add(new THREE.Mesh(G.merge(Q), W.signMat)); }
    return b;
  };
  /* ของพังได้จากชิ้นส่วนอะไรก็ได้ (พิกัดโลก) y0..y1 คือช่วงสูงที่ชนได้ */
  T.prop = (geos, x, z, w, d, y0, y1, hp, o = {}) => { const by = o.by === undefined ? RULES.street : o.by, g = G.merge(geos); g.translate(-x, -by, -z); const m = T.add(g, o.mat || T.plain); m.position.set(x, by, z); const b = reg({ x, z, w, d, h: y1 - by, y0, m, by, max: hp, span: y0 > by + 1, kids: [] }); b.box = W.solid(x, (y0 + y1) / 2, z, w, y1 - y0, d, b); return b; };
  /* ภูมิประเทศขั้นบันได: รวมช่องที่สูงเท่ากันเป็นก้อนใหญ่ */
  T.terrain = (cell, half, fn, mat, base) => {
    const n = Math.round(half * 2 / cell), H = [], done = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -half + (i + .5) * cell, z = -half + (j + .5) * cell; H[i * n + j] = Math.hypot(x, z) > half + 6 ? null : fn(x, z); }
    const G2 = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const h = H[i * n + j]; if (h === null || h <= base + .01 || done[i * n + j]) continue; let b = j; while (b + 1 < n && H[i * n + b + 1] === h && !done[i * n + b + 1]) b++; let a = i, ok = true; while (ok && a + 1 < n) { for (let q = j; q <= b; q++) if (H[(a + 1) * n + q] !== h || done[(a + 1) * n + q]) { ok = false; break; } if (ok) a++; } for (let p = i; p <= a; p++) for (let q = j; q <= b; q++) done[p * n + q] = true; const x0 = -half + i * cell, x1 = -half + (a + 1) * cell, z0 = -half + j * cell, z1 = -half + (b + 1) * cell; W.solid((x0 + x1) / 2, (h + base) / 2, (z0 + z1) / 2, x1 - x0, h - base, z1 - z0);
      const sx = Math.max(1, Math.round((x1 - x0) / 11)), sz = Math.max(1, Math.round((z1 - z0) / 11)), sy = Math.max(1, Math.round((h - base) / 5)), g = new THREE.BoxGeometry(x1 - x0, h - base, z1 - z0, sx, sy, sz).toNonIndexed(), p = g.attributes.position, nn = g.attributes.normal; for (let k = 0; k < p.count; k++) { const px = p.getX(k) + (x0 + x1) / 2, py = p.getY(k) + (h + base) / 2, pz = p.getZ(k) + (z0 + z1) / 2, s = clamp((h - py) / 9, 0, 1), v = Math.sin(px * .53 + pz * .31 + py * .7) * .5 + Math.sin(pz * .9 - px * .27) * .5, sX = px <= x0 + .01 ? -1 : px >= x1 - .01 ? 1 : 0, sZ = pz <= z0 + .01 ? -1 : pz >= z1 - .01 ? 1 : 0, o = s * (1.2 + v * .9); p.setXYZ(k, px + sX * o, py + (py >= h - .01 ? 0 : v * .4 * s), pz + sZ * o); } g.computeVertexNormals(); g.deleteAttribute('uv'); G2.push(g); }
    if (G2.length) T.add(G.merge(G2), mat); T.H = (x, z) => { const i = Math.floor((x + half) / cell), j = Math.floor((z + half) / cell), h = i < 0 || j < 0 || i >= n || j >= n ? null : H[i * n + j]; return h === null || h === undefined ? base : Math.max(base, h); };
  };
  T.finish = () => {
    if (T.L.length) T.add(G.merge(T.L), T.plain);
    if (T.lamps.length) T.add(G.merge(T.lamps.map(([x, y, z, s, c]) => { const g = T.geo(new THREE.BoxGeometry(s, s * .5, s), c, x, y, z), a = g.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] *= 2.6; return g; })), T.glow, false);
    if (T.pools.length) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: true, vertexShader: 'varying vec2 u; varying vec3 c; void main(){u=uv;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; varying vec3 c; void main(){ float r=length(u-.5)*2.; gl_FragColor=vec4(c*pow(max(1e-4,1.-r),1.7),1.); }' }), k = new THREE.Mesh(G.merge(T.pools.map(([x, y, z, r, c]) => { const g = new THREE.PlaneGeometry(r * 2, r * 2).toNonIndexed(); g.rotateX(-Math.PI / 2); g.translate(x, y, z); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => c[i % 3]), 3)); return g; })), m); k.layers.set(1); W.grp.add(k); }
  };
  return T;
}
/* วัสดุพื้นหิน/ทราย/คอนกรีต ลายคำนวณจากพิกัดโลก */
function terrMat(top, side, side2, o = {}) {
  const c = h => { const q = new THREE.Color(h).convertSRGBToLinear(); return `vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`; }, m = new THREE.MeshLambertMaterial({});
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz; vWn=mat3(modelMatrix)*normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn; float tH(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float tN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tH(i),tH(i+vec2(1,0)),f.x),mix(tH(i+vec2(0,1)),tH(i+vec2(1,1)),f.x),f.y);} float tF(vec2 p){return tN(p)*.5+tN(p*2.1+3.)*.28+tN(p*4.7+7.)*.16+tN(p*11.)*.08;}')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n=normalize(vWn); float up=smoothstep(.55,.8,n.y); float a=tF(vWp.xz*.09), b=tF(vWp.xz*.7); vec3 t=${c(top)}*(.62+.5*a+.28*b); ${o.top || ''}
        float st=vWp.y*${(o.band || .42).toFixed(2)}+tF(vWp.xz*.05)*2.4; float k=smoothstep(.35,.65,tN(vec2(floor(st),3.))+.25*sin(st*6.28)); vec3 w=mix(${c(side)},${c(side2)},k)*(.6+.55*tF(vec2(vWp.x+vWp.z,vWp.y*2.4)*.22)+.12*tN(vec2((vWp.x-vWp.z)*2.,vWp.y*.6)));
        diffuseColor.rgb=mix(w,t,up); }`);
  };
  m.customProgramCacheKey = () => top + side + side2 + (o.top || '') + (o.band || ''); return m;
}
const _hx = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;

const MAPS = {
  /* ================= กรุงเทพจมน้ำ : กลาง-ไกล ตึกสูงบังสายตา แม่น้ำกว้างกลางแมพ ================= */
  bkk: {
    th: 'กรุงเทพจมน้ำ', en: 'SUNKEN KRUNGTHEP', d: 'ระยะกลางถึงไกล ตึกสูงและทางด่วนใช้บังกระสุน', boss: 'yak', street: -1.3, water: true, storm: true, grav: 1, fall: 'rain', expo: 1.06,
    env: { sun: [-.5, .2, -.84], sunC: [1, .56, .27], fog: [.235, .29, .285], zen: [.075, .115, .125], mid: [.2, .27, .27], sea: [.03, .062, .055], misc: [.0034, 0, 1], sunL: [1, .66, .4, 1.85], fill: .85, hemi: [[.5, .62, .62], [.16, .17, .13], .8], sunY: .52 },
    spawn: [[0, 186, Math.PI], [0, -186, 0]], duel: [[0, 62], [0, -62]], area: [0, 0, 180], avoid: [[-66, 22, 46]], bossAt: [0, 10], show: [0, 3.42, 0, 1.25, .42], beacons: [{ n: 'A', x: -110, z: 110, y: 4.6 }, { n: 'B', x: 0, z: 0, y: 3.4 }, { n: 'C', x: 110, z: -110, y: 4.6 }],
    build(T) {
      const { R, rr, pl, slab, L } = T, near = (x, z, a, b, r) => Math.hypot(x - a, z - b) < r, mkB = T.tower;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
      const cx = -198 + i * 44, cz = -198 + j * 44;
      if (Math.hypot(cx, cz) > 214 || Math.abs(cx) < 30 || near(cx, cz, -66, 22, 30) || W.beacons.some(b => near(cx, cz, b.x, b.z, 20))) continue;
      const t = R();
      if (t < .3) { const w = rr(19, 25), d = rr(19, 25); mkB(cx + rr(-2, 2), cz + rr(-2, 2), w, d, rr(44, 92), R() < .5 ? 1 : 3, true); }
      else if (t < .58) { const w = rr(11, 13.5), h = rr(20, 38); mkB(cx - 7.4, cz + rr(-3, 3), w, rr(16, 24), h, Math.floor(R() * 5), false); mkB(cx + 7.4, cz + rr(-3, 3), w, rr(16, 24), h * rr(.55, 1.1), Math.floor(R() * 5), false); }
      else if (t < .92) { const s = R() < .5; for (let k = 0; k < 3; k++) mkB(cx + (s ? (k - 1) * 9.3 : -7), cz + (s ? -7 : (k - 1) * 9.3), s ? 9 : 12, s ? 12 : 9, rr(11, 19), R() < .6 ? 2 : 0, false); if (R() < .7) mkB(cx + (s ? 0 : 8), cz + (s ? 8 : 0), s ? 22 : 11, s ? 11 : 22, rr(9, 15), 2, false); }
      else { /* ลานจอดรถ เป็นที่ยืนพักเติมพลังงาน */ const g = W.wall(28, 6, 28, 0, 3, 0, '#9da39a'); const m = T.add(g, T.mats[0]); m.position.set(cx, RULES.street, cz); W.solid(cx, RULES.street + 3, cz, 28, 6, 28); }
    }
    /* --- ชิ้นส่วนถาวร รวมเป็นเมชเดียว --- */
    
    const span = (geos, x, z, w, d, y0, y1, hp) => T.prop(geos, x, z, w, d, y0, y1, hp);
    const cabGeo = (x, y, z, ry, c1, c2) => { const g = G.merge([W.wall(4.4, 1.1, 1.9, 0, .8, 0, c1), W.wall(2.4, .9, 1.7, -.1, 1.75, 0, c2), W.wall(2.5, .5, 1.74, -.1, 1.75, 0, '#1b2527'), W.wall(.7, .35, .4, -.1, 2.35, 0, '#fff3a8')]); g.rotateY(ry); g.translate(x, y, z); return g; }, tc = [['#ff4f93', '#ff4f93'], ['#2f9a43', '#ffd21f'], ['#ff7a21', '#ff7a21'], ['#2f6fd6', '#d63a3a']];
    /* ทางด่วน พร้อมแท็กซี่ที่ถูกทิ้งไว้ */
    for (let x = -209; x <= 209; x += 38) { const q = [], a = (...k) => q.push(W.wall(...k)); a(37.8, 1.8, 13, x, 16.2, -44, '#a7aaa0'); a(37.8, 1.1, .5, x, 17.6, -50.3, '#c3c6bb'); a(37.8, 1.1, .5, x, 17.6, -37.7, '#c3c6bb'); for (let k = -15; k < 19; k += 9) a(4, .06, .3, x + k, 17.13, -44, '#f4f1dd'); a(.4, 8, .4, x + 3, 20.6, -50.3, '#5c645f'); a(3, .3, .5, x + 3, 24.6, -48.9, '#5c645f'); for (let k = 0; k < 2 + R() * 2; k++) { const c = tc[Math.floor(R() * 4)]; q.push(cabGeo(x + rr(-16, 16), 17.1, -44 + (R() < .5 ? -3.2 : 3.2), rr(-.4, .4), c[0], c[1])); } span(q, x, -44, 37.8, 13, 15.3, 17.1, 3800); slab(3.4, 17, 3.4, x + 19, 6, -44, '#8b8f86'); pl(9, 1.6, 3.6, x + 19, 13.6, -44, '#8b8f86'); }
    /* รถไฟฟ้า */
    for (let z = -200; z <= 200; z += 40) { const b = span([W.wall(6.4, 1.6, 39.8, 88, 12.2, z, '#b3b6ad'), W.wall(.35, .5, 39.8, 86.4, 13.2, z, '#54595a'), W.wall(.35, .5, 39.8, 89.6, 13.2, z, '#54595a')], 88, z, 6.4, 39.8, 11.4, 13, 2600); slab(2.8, 13, 2.8, 88, 4.6, z + 20, '#94988f'); if (z >= 80 && z <= 160) b.kids.push(span([W.wall(4.6, 5, 38, 88, 15.6, z, '#eef0ee'), W.wall(4.7, 1.5, 34, 88, 16.4, z, '#26343a'), W.wall(4.72, .7, 38, 88, 14.2, z, z === 120 ? '#d63a3a' : '#2a62c9')], 88, z, 4.6, 38, 13.1, 18.1, 2400)); }
    /* แพจุด B และลานจุด A C */
    slab(34, 3.4, 46, 0, 1.7 - .1, 0, '#8a7a5e'); for (let k = -20; k <= 20; k += 5) pl(34.4, .3, .5, 0, 3.4, k, '#5f523f');
    for (const b of [W.beacons[0], W.beacons[2]]) { slab(36, 6, 36, b.x, 1.6, b.z, '#9aa19a'); pl(37, .8, 37, b.x, 4.2, b.z, '#c9ccc0'); }
    /* เรือสินค้าเกยตื้น + เรือกระแชง */
    const ship = (x, z, l, c) => { slab(13, 9, l, x, 3, z, c); pl(13.4, 1, l + .4, x, 7.2, z, '#e6e2d2'); slab(10, 8, 9, x, 11.5, z + l * .36, '#e9e7dc'); pl(10.2, 1.6, 9.2, x, 13.3, z + l * .36, '#25353a'); pl(2.4, 5, 2.4, x, 18, z + l * .36, '#d63a3a'); const cc = ['#c2492f', '#2c6e8f', '#d9a02b', '#4d7d4f']; for (let k = 0; k < 3; k++) slab(5.4, 5, 9, x + (k % 2 ? 3 : -3), 10, z - l * .32 + k * 10, cc[(k + Math.floor(R() * 4)) % 4]); };
    ship(30, -118, 56, '#7a2f2a'); ship(-30, 118, 56, '#234b57');
    for (const [x, z] of [[-24, -64], [24, 64], [36, 18], [-36, -18], [12, -160], [-12, 160]]) { slab(6.5, 3.2, 20, x, .7, z, '#6d5136'); const g = new THREE.CylinderGeometry(3.1, 3.1, 14, 10, 1, false, 0, Math.PI).toNonIndexed(), n = g.attributes.position.count; g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); const c = new Float32Array(n * 3).map((_, i) => [.32, .2, .09][i % 3]); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); g.translate(x, 2.2, z); L.push(g); }
    /* พระปรางค์: เขตคุ้มครอง ทำลายไม่ได้ */
    const px = -66, pz = 22, st = '#e9e2cf', st2 = '#cfc7b2', gd = '#d9a83c';
    const pr = (x, z, s, col) => { let y = RULES.street; const T = [[30, 5], [25, 5], [21, 4], [17, 5], [13.5, 6], [11, 7], [9.4, 8], [8, 8], [6.4, 7], [4.4, 6], [2.6, 5]]; T.forEach(([w, h], i) => { w *= s; h *= s; pl(w, h, w * .62, x, y + h / 2, z, i % 2 ? st2 : st); pl(w * .62, h, w, x, y + h / 2, z, i % 2 ? st2 : st); pl(w * .84, h, w * .84, x, y + h / 2, z, i % 2 ? st2 : st); pl(w * .9, h * .16, w * .9, x, y + h * .95, z, ['#5f9e8a', '#c65a4a', gd][i % 3]); if (col && i < 7 && i % 2 === 0) W.solid(x, y + h, z, w * .92, h * 2.1, w * .92); y += h; }); pl(.7 * s, 9 * s, .7 * s, x, y + 4 * s, z, gd); pl(2.4 * s, .5 * s, 2.4 * s, x, y + 3 * s, z, gd); };
    pr(px, pz, 1.08, true); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { pr(px + a * 20, pz + b * 20, .4, false); W.solid(px + a * 20, 9, pz + b * 20, 7, 22, 7); }
    slab(50, 2.8, 50, px, .1, pz, '#bdb6a2');
    /* เสาไฟและสายไฟพันกัน */
    const cb = []; const P = []; for (const x of [-132, 132, -44]) for (let z = -190; z < 190; z += 27) { if (Math.hypot(x, z) > 215 || Math.abs(z + 44) < 9 || (x === -44 && Math.abs(z - 22) < 40)) { P.push(null); continue; } const h = 13; cb.push(G.put(W.wall(.5, h, .5, 0, h / 2, 0, '#8f938a'), x + 8, RULES.street, z)); cb.push(W.wall(3.4, .3, .3, x + 8, 10.4, z, '#6f746c')); P.push([x + 8, z]); }
    L.push(...cb);
    const ln = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (!a || !b || a[0] !== b[0]) continue; for (let k = 0; k < 6; k++) { const ox = (k % 3 - 1) * 1.3 + R() * .3, sg = 1 + R() * 2.2; let q = null; for (let s = 0; s <= 7; s++) { const t = s / 7, y = 10.5 - k * .12 - Math.sin(t * Math.PI) * sg, p = [a[0] + ox, y, lerp(a[1], b[1], t)]; if (q) ln.push(...q, ...p); q = p; } } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(ln, 3)); W.grp.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x0a0d0c })));
    /* เส้นขอบฟ้าไกล ๆ */
    const F = []; for (let i = 0; i < 90; i++) { const a = R() * 6.283, d = rr(270, 560), h = rr(30, 150) * (R() < .15 ? 1.6 : 1), w = rr(16, 42); F.push(W.wall(w, h, w * rr(.6, 1.2), Math.cos(a) * d, h / 2 - 2, Math.sin(a) * d, '#a7b0aa')); }
    T.add(G.merge(F), T.mats[1], false);

    },
  },

  /* ================= ท่าเรือคอนเทนเนอร์กลางคืน : ประชิด-กลาง ซอยแคบ กองตู้พังได้ ================= */
  port: {
    th: 'ท่าเรือแหลมเหล็ก', en: 'IRON CAPE PORT', d: 'ประชิดถึงกลาง ซอยตู้คอนเทนเนอร์แคบ กองตู้พังได้', boss: 'crab', street: 0, water: false, storm: true, grav: 1, fall: 'rain', dustC: [.2, .23, .24], expo: 1.22, ground: 'asphalt',
    env: { sun: [.42, .5, -.76], sunC: [.3, .42, .62], fog: [.052, .083, .105], zen: [.008, .016, .03], mid: [.026, .046, .066], sea: [.01, .025, .032], misc: [.0042, .25, .9], sunL: [.55, .72, 1, .95], fill: .5, hemi: [[.3, .42, .55], [.32, .2, .1], .62], sunY: .8 },
    spawn: [[0, 192, Math.PI], [0, -192, 0]], duel: [[0, 56], [0, -56]], area: [0, 0, 150], avoid: [], bossAt: [0, 0], show: [0, .02, 0, 1.25, .42], beacons: [{ n: 'A', x: -110, z: 88, y: 0 }, { n: 'B', x: 0, z: 0, y: 0 }, { n: 'C', x: 110, z: -88, y: 0 }],
    build(T) {
      const { R, rr, pl, slab } = T, c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d2d2cc'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,.34)' : 'rgba(255,255,255,.2)'; x.fillRect(i * 8, 8, 4, 112); } x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, 0, 256, 7); x.fillRect(0, 121, 256, 7); x.fillRect(0, 0, 5, 128); x.fillRect(251, 0, 5, 128); for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(70,38,18,${R() * .25})`; x.fillRect(R() * 256, R() * 128, 2 + R() * 7, 8 + R() * 40); }
      const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 4; const cm = new THREE.MeshLambertMaterial({ map: tx, vertexColors: true }), cols = ['#b8452f', '#2d6d8c', '#d79a2b', '#4a7c50', '#8b3a52', '#c9c4b4', '#34506e', '#d2622a', '#5b6a70'];
      const box = (w, h, d, X, Y, Z, col) => { const g = new THREE.BoxGeometry(w - .12, h - .1, d - .12).toNonIndexed(), k = new THREE.Color(col).convertSRGBToLinear(), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [k.r, k.g, k.b][i % 3]), 3)); g.translate(X, Y, Z); return g; };
      const CW = 5, CH = 5.2, CL = 14, stack = (X, Z, nx, lv, turn) => { const Q = []; let mh = 0; for (let i = 0; i < nx; i++) { const n = Math.max(1, lv - (R() < .3 ? 1 : 0)); mh = Math.max(mh, n); for (let k = 0; k < n; k++) { const o = (i - (nx - 1) / 2) * CW, col = cols[Math.floor(R() * cols.length)]; Q.push(turn ? box(CL, CH, CW, X + rr(-.3, .3), CH * (k + .5), Z + o, col) : box(CW, CH, CL, X + o, CH * (k + .5), Z + rr(-.3, .3), col)); } } T.prop(Q, X, Z, turn ? CL : CW * nx, turn ? CW * nx : CL, 0, CH * mh, 500 + nx * mh * 260, { mat: cm }); };
      const clear = (X, Z) => Math.abs(X) < 24 && Math.abs(Z) < 40 || W.beacons.some(b => Math.hypot(X - b.x, Z - b.z) < 27) || Math.hypot(X, Z) > 205 || Math.abs(Z) > 168 && Math.abs(X) < 42 || Math.abs(X) < 11;
      for (let X = -190; X <= 190; X += 27) for (let Z = -190; Z <= 190; Z += 21) { const X2 = X + (Math.round(Z / 21) % 2 ? 5 : -5); if (clear(X2, Z)) continue; const t = _hx(X, Z); if (t < .17) continue; if (Math.abs(X2) > 125 && Math.abs(Z) < 56) continue; stack(X2, Z, 2 + Math.floor(R() * 2.2), 1 + Math.floor(t * 4.4), R() < .22); }
      /* โกดัง */
      for (const s of [1, -1]) { const w = T.tower(s * 152, s * 26, 42, 30, 15, 2, false, { tint: '#9aa39b' }); T.tower(s * 152, -s * 30, 30, 26, 20, 0, false); }
      /* เครนหน้าท่า: ถาวร ขาเป็นที่กำบัง คานเป็นที่ยืนสูง */
      const crane = (X, Z, ln, col) => { for (const a of [-1, 1]) for (const b of [-1, 1]) { slab(3, 44, 3, X + a * 15, 22, Z + b * 11, col); pl(1, .8, 22, X + a * 15, 14, Z, col); } for (const b of [-1, 1]) { slab(ln, 2.6, 2.6, X, 45, Z + b * 11, col); for (let i = -ln / 2 + 4; i < ln / 2; i += 9) { pl(.7, 9, .7, X + i, 50, Z + b * 11, col); pl(9.8, .5, .5, X + i + 4, 54.4, Z + b * 11, col); } } for (let i = -ln / 2 + 3; i < ln / 2; i += 11) pl(1.2, .8, 22, X + i, 46, Z, col); slab(11, 7, 11, X + ln * .18, 50, Z, '#d8d6c8'); pl(11.2, 2.2, 11.2, X + ln * .18, 50.6, Z, '#22363c'); pl(9, 2, 6, X - ln * .22, 40, Z, '#3a4448'); for (const a of [-1, 1]) { pl(.25, 24, .25, X - ln * .22 + a * 3, 30, Z, '#1b2022'); T.lamp(X + a * 15, 43.4, Z + 12.8, 1.3, '#ff4a33'); T.lamp(X + a * 15, 20, Z + 12.7, 1.5); T.pool(X + a * 15, .12, Z + 17, 21); } };
      crane(0, 0, 118, '#d8902b'); crane(-74, -128, 86, '#b8452f'); crane(74, 128, 86, '#2f6f8f');
      /* เสาไฟ ถนน และเรือที่ขอบท่า */
      for (let X = -165; X <= 165; X += 66) for (let Z = -165; Z <= 165; Z += 66) { if (Math.hypot(X, Z) > 200 || Math.abs(X) < 20 && Math.abs(Z) < 50) continue; const X1 = X - 13.5; pl(.6, 25, .6, X1, 12.5, Z, '#6c7672'); pl(4, .5, 1, X1 + 1.6, 25, Z, '#6c7672'); T.lamp(X1 + 3, 24.6, Z, 1.8); T.pool(X1 + 3, .12, Z, 27); }
      for (let Z = -186; Z < 190; Z += 12) { pl(.5, .04, 6, 0, .05, Z, '#d8c86a'); } for (const s of [1, -1]) for (let Z = -186; Z < 190; Z += 40) pl(.35, .04, 40, s * 10.5, .05, Z, '#c9ccc0');
      for (let i = 0; i < 9; i++) { const X = rr(-160, 160), Z = rr(-160, 160); if (clear(X, Z) && Math.abs(X) > 13) { pl(4, 4, 8, X, 3.4, Z, '#d8902b'); pl(3.4, 1.6, 6.6, X, 6, Z, '#24353a'); } }
      const ship = (X, Z, l, col) => { pl(26, 16, l, X, 4, Z, col); pl(26.6, 2, l + 1, X, 12, Z, '#d8d4c6'); pl(22, 24, 20, X, 24, Z + l * .38, '#dedbd0'); pl(22.4, 3, 20.4, X, 33, Z + l * .38, '#1e3036'); for (let k = 0; k < 5; k++) for (let q = -1; q < 2; q++) T.L.push(...[0, 1, 2].filter(() => R() < .85).map(v => T.geo(new THREE.BoxGeometry(6.6, 5, 17), cols[Math.floor(R() * 9)], X + q * 7.4, 15.6 + v * 5.1, Z - l * .4 + k * 19))); for (let v = 0; v < 6; v++) T.lamp(X - 11.4, 20 + v * 2.4, Z + l * .38 + rr(-8, 8), .8, '#ffe0a0'); };
      ship(268, 20, 190, '#6e2c26'); ship(-268, -20, 190, '#23404c'); for (let i = 0; i < 60; i++) { const a = rr(0, 6.28), d = rr(420, 640), h = rr(20, 90); pl(rr(14, 34), h, 20, Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d, '#0e1c22'); for (let q = 0; q < 3; q++) T.lamp(Math.cos(a) * (d - 14), rr(4, h), Math.sin(a) * (d - 14), 2, ['#ffb057', '#ffe0a0', '#8fd6ff'][q]); }
    },
  },

  /* ================= เหมืองเปิด : กลาง-ไกล โล่ง ขั้นบันไดลงสู่ก้นบ่อ ================= */
  mine: {
    th: 'เหมืองทรายแดง', en: 'RED PIT MINE', d: 'กลางถึงไกล โล่ง ไล่ระดับเป็นขั้นบันได ใครคุมที่สูงได้เปรียบ', boss: 'naga', street: 0, water: false, grav: 1, fall: 'dust', dustC: [.6, .38, .24], expo: 1.0, ground: 'sand',
    env: { sun: [.55, .42, -.72], sunC: [1, .74, .44], fog: [.5, .34, .22], zen: [.16, .24, .3], mid: [.46, .4, .32], sea: [.1, .08, .05], misc: [.0029, 0, .35], sunL: [1, .84, .62, 2.5], fill: .55, hemi: [[.62, .6, .56], [.36, .22, .12], .85], sunY: .85 },
    spawn: [[0, 192, Math.PI], [0, -192, 0]], duel: [[0, 60], [0, -60]], area: [0, 0, 64], avoid: [], bossAt: [0, 0], show: [0, .02, 0, 1.25, .42], beacons: [{ n: 'A', x: -119, z: 85, y: 20 }, { n: 'B', x: 0, z: 0, y: 0 }, { n: 'C', x: 119, z: -85, y: 20 }],
    build(T) {
      const { R, rr, pl, slab } = T, M = terrMat('#b9764a', '#a4552f', '#7c3c24', { band: .5 });
      T.terrain(17, 238, (x, z) => { const d = Math.hypot(x, z) + (_hx(Math.round(x / 34), Math.round(z / 34)) - .5) * 26; let h = d < 74 ? 0 : d < 112 ? 10 : d < 156 ? 20 : 30; if (Math.abs(x) < 26 && d > 74) h = Math.max(0, h - 10); for (const b of W.beacons) if (Math.hypot(x - b.x, z - b.z) < 26) h = b.y; if (d > 215) h += 12 + _hx(x, z) * 16; return h; }, M, 0);
      const H = T.H;
      /* รถขุดล้อยักษ์: จุดหมายตากลางแมพ */
      const Y = '#d8a03a', ex = 44, ez = -30; slab(20, 5, 30, ex, 2.5, ez, '#4c4a44'); for (const s of [1, -1]) { slab(6, 5, 34, ex + s * 13, 2.5, ez, '#33322e'); } slab(16, 12, 20, ex, 11, ez, Y); pl(17, 2, 21, ex, 15, ez, '#26302f'); slab(7, 16, 7, ex, 25, ez + 6, Y); pl(4, 4, 62, ex, 22, ez + 26, Y); W.solid(ex, 22, ez + 26, 4, 4, 62); pl(4, 3, 50, ex, 27, ez - 24, Y); slab(12, 9, 9, ex, 25, ez - 46, '#6a6b63'); for (let i = -40; i < 56; i += 8) pl(.6, 7, .6, ex - 1.6, 27 + (i < 0 ? 2 : 0), ez + i, Y);
      const wl = T.geo(new THREE.TorusGeometry(11, 1.4, 6, 26), '#8a8c84'); wl.rotateY(Math.PI / 2); const wh = [wl]; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; wh.push(T.geo(new THREE.BoxGeometry(5, 3.4, 3.6), Y, 0, Math.cos(a) * 12.6, Math.sin(a) * 12.6, -a)); if (i < 6) wh.push(T.geo(new THREE.BoxGeometry(1, 22, 1), '#8a8c84', 0, 0, 0, a)); } const wm = T.add(G.merge(wh), T.plain); wm.position.set(ex, 21, ez + 60); MAPS.mine._w = wm; W.solid(ex, 14, ez + 60, 6, 28, 22);
      /* สายพานลำเลียง พังเป็นช่วงได้ */
      for (let i = 0; i < 6; i++) { const X = -34 - i * 30, y = 13 + i * 5; T.prop([W.wall(29.6, 1.6, 5, X, y, -44, '#8f938a'), W.wall(29.6, .5, 3.8, X, y + 1, -44, '#26231f'), W.wall(.5, y, .5, X - 12, y / 2, -44, '#6a6b63'), W.wall(29.6, .3, .3, X, y + 3.4, -46.4, Y)], X, -44, 29.6, 5, y - .8, y + .8, 1500); }
      /* กองแร่ รถบรรทุกยักษ์ อาคารสำนักงาน */
      for (const [x, z, r] of [[-30, 34, 9], [-44, 12, 7], [20, 44, 8], [-12, -48, 8]]) { T.put(new THREE.ConeGeometry(r, r * 1.1, 9), '#6d3a24', x, r * .5, z); W.solid(x, r * .3, z, r * 1.1, r * .62, r * 1.1); }
      const truck = (x, z, ry) => { const y = H(x, z), q = [[8, 2, 15, 0, 4.4, 0, '#4a4842'], [10, 5, 10, 0, 8, -2.4, Y], [8, 4.5, 4, 0, 8, 5.4, Y], [8.2, 1.6, 4.2, 0, 9, 5.5, '#22302f']]; const g = q.map(a => W.wall(...a)); for (const s of [1, -1]) for (const k of [5, -4]) g.push(T.geo(new THREE.CylinderGeometry(2.9, 2.9, 2.6, 12), '#1e1e1b', s * 4.2, 2.9, k, 0, 0, Math.PI / 2)); g.forEach(k => { k.rotateY(ry); k.translate(x, y, z); }); T.prop(g, x, z, ry ? 15 : 10, ry ? 10 : 15, y, y + 11, 1700, { by: y }); };
      truck(-52, -14, 0); truck(26, 16, Math.PI / 2); truck(-100, 34, 0); truck(98, -30, 0); truck(66, 96, Math.PI / 2); truck(-66, -98, Math.PI / 2);
      for (const [x, z] of [[-144, -44], [144, 44], [-92, 128], [92, -128], [-128, -110], [128, 110], [-40, 134], [40, -134]]) T.tower(x, z, rr(15, 21), rr(13, 18), rr(12, 22), 0, false, { by: H(x, z), tint: '#c9b08e' });
      for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = rr(50, 208), x = Math.cos(a) * d, z = Math.sin(a) * d, r = rr(1, 3.4); if (Math.abs(x) < 20 || W.beacons.some(b => Math.hypot(x - b.x, z - b.z) < 20)) continue; const g = G.ball(r, 0); g.scale(1, rr(.6, .9), rr(.8, 1.3)); T.put(g, i % 3 ? '#9a5534' : '#7c4128', x, H(x, z) + r * .3, z, 0, R() * 6); }
      for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = rr(330, 620), h = rr(40, 130); T.put(new THREE.CylinderGeometry(rr(20, 60), rr(60, 110), h, 7), i % 2 ? '#a3603c' : '#8d5033', Math.cos(a) * d, h / 2 - 6, Math.sin(a) * d, 0, R() * 6); }
      for (const [x, z] of [[20, 70], [-24, 66], [58, -58], [-60, 40]]) { const y = H(x, z); pl(.6, 15, .6, x, y + 7.5, z, '#6a6b63'); T.lamp(x, y + 15, z, 1.8, '#ffe9b8'); }
    },
    tick(t, dt) { if (this._w) this._w.rotation.x += dt * .22; },
  },

  /* ================= วงแหวนโคจร : กลาง-ไกล แรงโน้มถ่วงต่ำ ตกขอบได้ ================= */
  ring: {
    th: 'วงแหวนตะวันเก้า', en: 'TAWAN-9 ORBITAL', d: 'กลางถึงไกล แรงโน้มถ่วงต่ำ ลอยตัวนาน ระวังตกขอบ', boss: 'hong', street: 0, water: false, void: true, grav: .4, fall: null, dustC: [.5, .54, .58], expo: 1.12,
    env: { sun: [-.62, .34, -.7], sunC: [1, .93, .82], fog: [.01, .018, .03], zen: [.004, .006, .012], mid: [.01, .016, .028], sea: [0, 0, 0], misc: [.0006, 2, 0], sunL: [1, .95, .86, 2.7], fill: .42, hemi: [[.34, .44, .58], [.12, .2, .3], .6], sunY: .6 },
    spawn: [[0, 166, Math.PI], [0, -166, 0]], duel: [[0, 46], [0, -46]], area: [0, 0, 34], avoid: [], bossAt: [0, 0], show: [0, .02, 0, 1.25, .42], beacons: [{ n: 'A', x: -112, z: 62, y: 12 }, { n: 'B', x: 0, z: 0, y: 0 }, { n: 'C', x: 112, z: -62, y: 12 }],
    build(T) {
      const { R, rr, pl, slab } = T, W1 = '#d5d8d6', W2 = '#8d979c', DK = '#2a3338', OR = '#dd7d2c', deck = (x, z, w, d, y, o = {}) => { slab(w, 4, d, x, y - 2, z, W2); pl(w - 2, .3, d - 2, x, y + .02, z, W1); for (const s of [1, -1]) { pl(w, .8, 1.2, x, y + .2, z + s * (d / 2 - .6), OR); pl(1.2, .8, d, x + s * (w / 2 - .6), y + .2, z, OR); } for (let i = -w / 2 + 9; i < w / 2 - 4; i += 11) pl(.25, .1, d - 4, x + i, y + .2, z, DK); for (let i = -d / 2 + 9; i < d / 2 - 4; i += 11) pl(w - 4, .1, .25, x, y + .2, z + i, DK); pl(w * .5, 9, d * .5, x, y - 8, z, DK); pl(w * .3, 14, d * .3, x, y - 18, z, W2); for (const a of [-1, 1]) for (const b of [-1, 1]) T.lamp(x + a * (w / 2 - 2), y + 1, z + b * (d / 2 - 2), 1, o.c || '#7fe3ff'); };
      deck(0, 0, 124, 112, 0); deck(0, 158, 66, 44, 4); deck(0, -158, 66, 44, 4); for (const b of [W.beacons[0], W.beacons[2]]) deck(b.x, b.z, 54, 48, b.y, { c: '#ffb057' }); deck(-104, -66, 48, 48, 22); deck(104, 66, 48, 48, 22); deck(-60, 118, 32, 32, 20); deck(60, -118, 32, 32, 20); deck(-160, 0, 36, 44, 8); deck(160, 0, 36, 44, 8);
      for (const s of [1, -1]) { slab(14, 2, 34, s * 0, 1, s * 95.5, W2); for (let i = 0; i < 4; i++) T.lamp(s * 0 - 6, 2.3, s * (82 + i * 9), .8); slab(26, 2, 12, s * 72, -1, -s * 40, W2); }
      /* โมดูลและเครื่องกำบังบนฐานกลาง */
      const mod = (x, z, y, h, w = 11) => { const g = [W.wall(w, h, w, x, y + h / 2, z, W1), W.wall(w + .8, 1, w + .8, x, y + h * .3, z, DK), W.wall(w + .8, 1, w + .8, x, y + h * .75, z, OR), W.wall(w * .5, 2, w * .5, x, y + h + 1, z, W2), W.wall(.3, 7, .3, x + 2, y + h + 5, z, W2)]; T.prop(g, x, z, w, w, y, y + h, 1500 + h * 60, { by: y }); T.lamp(x, y + h * .52, z + w / 2 + .1, 1.4, '#7fe3ff'); };
      for (const [x, z, h] of [[-42, 34, 17], [42, -34, 17], [-40, -30, 11], [40, 30, 11], [-16, 44, 8], [16, -44, 8]]) mod(x, z, 0, h); mod(-104, -66, 22, 12, 13); mod(104, 66, 22, 12, 13); mod(-18, 160, 4, 10); mod(18, -160, 4, 10); mod(-164, 8, 8, 13); mod(164, -8, 8, 13); mod(-124, 72, 12, 10, 9); mod(124, -72, 12, 10, 9);
      for (const s of [1, -1]) { for (let k = 0; k < 3; k++) { pl(44, .5, 15, s * 220, 30 + k * 2, s * (40 - k * 40), '#1c3a66'); pl(44.4, .8, .5, s * 220, 30 + k * 2, s * (40 - k * 40), W1); } }
      /* หินอวกาศลอย: กำบังกลางอากาศ */
      for (let i = 0; i < 18; i++) { const a = i * 2.4, d = rr(80, 200), x = Math.cos(a) * d, z = Math.sin(a) * d, y = rr(24, 58), r = rr(4, 9); const g = G.ball(r, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const q = 1 + (_hx(Math.round(p.getX(k) * 9), Math.round(p.getY(k) * 9 + p.getZ(k) * 5)) - .5) * .42; p.setXYZ(k, p.getX(k) * q, p.getY(k) * q, p.getZ(k) * q); } g.computeVertexNormals(); T.put(g, i % 2 ? '#6a645e' : '#57524d', x, y, z, R(), R()); W.solid(x, y, z, r * 1.4, r * 1.4, r * 1.4); }
      const Q = [T.geo(new THREE.TorusGeometry(330, 13, 8, 90), W2), T.geo(new THREE.TorusGeometry(330, 5, 6, 90), OR, 0, 0, 14), T.geo(new THREE.TorusGeometry(300, 2.4, 5, 90), W1)]; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; Q.push(T.geo(new THREE.BoxGeometry(34, 26, 34), i % 3 ? W1 : DK, Math.cos(a) * 330, Math.sin(a) * 330, 0, 0, 0, a)); } const rg = T.add(G.merge(Q), T.plain, false); rg.rotation.x = Math.PI / 2 - .3; rg.position.y = -30; MAPS.ring._r = rg;
      const rw = []; for (let i = 0; i < 150; i++) { const a = i * Math.PI / 75; rw.push(T.geo(new THREE.BoxGeometry(2.5, 5, 1), i % 5 ? '#ffe2a8' : '#7fe3ff', Math.cos(a) * 316, Math.sin(a) * 316, 3, 0, 0, a)); } const w = new THREE.Mesh(G.merge(rw), T.glow); rg.add(w);
    },
    tick(t, dt) { if (this._r) this._r.rotation.z += dt * .012; },
  },

  /* ================= เขื่อนกลางหุบเขาหมอก : ต่างระดับมาก หมอกตัดสายตา ================= */
  dam: {
    th: 'เขื่อนหุบหมอก', en: 'MISTFALL DAM', d: 'ต่างระดับมาก หมอกตัดสายตา สู้กันบนสันเขื่อน', boss: 'ace', street: -1.3, water: true, grav: 1, fall: 'snow', dustC: [.44, .46, .4], expo: .95,
    env: { sun: [-.3, .52, .8], sunC: [.82, .86, .78], fog: [.34, .43, .43], zen: [.28, .36, .38], mid: [.4, .48, .48], sea: [.03, .07, .06], misc: [.0034, 0, .8], sunL: [1, .97, .86, 1.9], fill: .75, hemi: [[.68, .78, .78], [.2, .25, .17], 1.0], sunY: .9 },
    spawn: [[0, 190, Math.PI], [0, -190, 0]], duel: [[0, 96], [0, 30]], area: [0, 98, 56], avoid: [], bossAt: [0, 96], show: [0, 40.02, -27, 1.25, .42], lake: 34, beacons: [{ n: 'A', x: -52, z: 118, y: 4 }, { n: 'B', x: 0, z: -27, y: 40 }, { n: 'C', x: 52, z: -128, y: 37 }],
    build(T) {
      const { R, rr, pl, slab } = T, M = terrMat('#5d7046', '#77786a', '#5b5e55', { band: .3, top: 't=mix(t,vec3(.2,.19,.15),smoothstep(.62,.8,tF(vWp.xz*.16+5.))*.7);' }), base = RULES.street;
      T.terrain(17, 238, (x, z) => { const a = Math.abs(x) + (_hx(Math.round(x / 51), Math.round(z / 34)) - .5) * 30; if (z > -14) { if (a < 66) return 0 + base; if (a < 98) return 8; if (a < 134) return 20; return a > 190 ? 58 + _hx(x, z) * 14 : 34; } return a < 104 ? base : a < 150 ? 44 : a > 190 ? 70 + _hx(x, z) * 12 : 54; }, M, base);
      const H = T.H, CC = '#b5b7ab', C2 = '#989b90';
      /* ตัวเขื่อน อ่างเก็บน้ำ และทางน้ำล้นแบบขั้นบันได */
      slab(214, 41.3, 18, 0, 19.35, -27, CC); for (const s of [1, -1]) { pl(214, 1.6, .8, 0, 40.8, -27 + s * 8.6, '#d9dacd'); for (let x = -100; x <= 100; x += 25) { pl(3, 41, 3, x, 19, -27 + s * 9.6, C2); T.lamp(x, 45, -27 + s * 8, 1, '#ffe6b0'); pl(.4, 5, .4, x, 42.6, -27 + s * 8, '#5e665f'); } }
      for (let i = 0; i < 4; i++) slab(46, 32 - i * 8.6, 9, 0, (32 - i * 8.6) / 2 - 1.3, -13.5 + i * 9, i % 2 ? CC : C2); for (const s of [1, -1]) slab(3, 24, 38, s * 25, 10.6, 1, C2);
      const lake = new THREE.Mesh(new THREE.PlaneGeometry(260, 230), W.lakeMat); lake.rotation.x = -Math.PI / 2; lake.position.set(0, 34.1, -150); lake.layers.set(1); W.grp.add(lake); W.solid(0, 16, -139, 216, 34.6, 206);
      const fall = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t; varying vec2 u; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ float a=n(vec2(u.x*34.,u.y*3.+t*1.7))*.6+n(vec2(u.x*90.,u.y*7.+t*2.8))*.4; gl_FragColor=vec4(vec3(.72,.8,.8),smoothstep(.3,.75,a)*.75*smoothstep(0.,.06,u.x)*smoothstep(1.,.94,u.x)); }' }); MAPS.dam._f = fall;
      for (let i = 0; i < 4; i++) { const y1 = i ? 30.7 - (i - 1) * 8.6 : 40, y0 = i < 4 ? 30.7 - i * 8.6 : 0; const m = new THREE.Mesh(new THREE.PlaneGeometry(40, y1 - y0), fall); m.position.set(0, (y1 + y0) / 2, -17.7 + i * 9 + (i ? 0 : -.2)); m.layers.set(1); W.grp.add(m); const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), fall); f.rotation.x = -Math.PI / 2; f.position.set(0, y0 + .12, -13.4 + i * 9); f.layers.set(1); W.grp.add(f); } { const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 5.2), fall); m.position.set(0, 2.3, 18.2); m.layers.set(1); W.grp.add(m); }
      /* โรงไฟฟ้า หมู่บ้าน เกาะกลางอ่าง */
      T.tower(-44, 22, 26, 20, 18, 1, false, { nosign: true, tint: '#b9bdae' }); T.tower(44, 22, 26, 20, 18, 1, false, { nosign: true, tint: '#b9bdae' }); slab(34, 5.3, 34, -52, 1.35, 118, C2); slab(38, 3.2, 38, 52, 35.4, -128, '#7a7c6c'); slab(24, 3.2, 26, -56, 35.4, -96, '#7a7c6c'); T.tower(-56, -96, 13, 13, 16, 0, false, { by: 37 });
      for (const [x, z] of [[-82, 60], [82, 84], [-84, 150], [82, 160], [-116, 96], [116, 40], [-112, 20], [114, 130]]) for (let k = 0; k < 2; k++) { const X = x + k * 13 - 6; T.tower(X, z + rr(-4, 4), rr(9, 12), rr(9, 12), rr(8, 14), 2, false, { by: H(X, z), tint: '#c9a47c' }); }
      for (const [x, z] of [[26, 66], [-24, 84], [30, 128], [-10, 150], [-34, 52]]) { const r = rr(4, 7), g = G.ball(r, 1); g.scale(1.2, .8, 1); T.put(g, '#6d7065', x, r * .2, z, 0, R() * 6); W.solid(x, r * .3 - .6, z, r * 1.5, r * 1.1, r * 1.3); }
      /* เสาไฟฟ้าแรงสูง */
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const x = s * 86, z = 8 + i * 52, y = H(x, z); for (const a of [-1, 1]) for (const b of [-1, 1]) pl(.5, 30, .5, x + a * 1.8, y + 15, z + b * 1.8, '#7d867f'); for (const q of [18, 24, 29]) { pl(12, .5, .5, x, y + q, z, '#7d867f'); } W.solid(x, y + 15, z, 4, 30, 4); }
      /* ป่าสน */
      const N = 460, tr = [new THREE.ConeGeometry(2.6, 6.5, 7), new THREE.ConeGeometry(2, 5.4, 7), new THREE.ConeGeometry(1.3, 4.2, 7)].map((g, i) => T.geo(g, ['#2f4a34', '#375640', '#41634a'][i], 0, 4.4 + i * 2.9, 0)); tr.push(T.geo(new THREE.CylinderGeometry(.35, .5, 2.4, 6), '#4a3a2b', 0, 1, 0)); const im = new THREE.InstancedMesh(G.merge(tr), T.plain, N); let c = 0; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new V3(0, 1, 0); for (let i = 0; i < 2600 && c < N; i++) { const x = rr(-236, 236), z = rr(-236, 236), y = H(x, z); if (y < 7 || Math.hypot(x, z) > 240 || (Math.abs(x) < 120 && z < -14) || W.blds.some(b => Math.abs(b.x - x) < b.w && Math.abs(b.z - z) < b.d) || (y < 33 && R() < .45)) continue; const s = rr(.7, 1.6); im.setMatrixAt(c++, m4.compose(new V3(x, y - .3, z), q4.setFromAxisAngle(up, R() * 6), new V3(s, s * rr(.9, 1.3), s))); } im.count = c; im.castShadow = true; W.grp.add(im);
      for (let i = 0; i < 40; i++) { const a = R() * 6.28, d = rr(300, 520), h = rr(110, 240); T.put(new THREE.ConeGeometry(rr(70, 130), h, 7), '#4c5c4a', Math.cos(a) * d, h / 2 - 20, Math.sin(a) * d, 0, R() * 6); }
    },
    tick(t) { if (this._f) this._f.uniforms.t.value = t; },
  },
};

/* ---------- โหลดแมพ ---------- */
Object.assign(W, {
  load(id) {
    if (!MAPS[id]) id = 'bkk'; if (W.map && W.map.id === id) { W.resetCity(); return; }
    if (W.grp) { W.scene.remove(W.grp); W.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== W.signMat && o.material !== W.lakeMat) { for (const k of ['map', 'emissiveMap']) if (o.material[k]) o.material[k].dispose(); o.material.dispose(); } }); }
    const M = W.map = MAPS[id]; M.id = id; W.grp = new THREE.Group(); W.scene.add(W.grp); W.boxes = []; W.blds = []; RULES.street = M.street; W.base = M.void ? -400 : M.street; W.beacons = M.beacons.map(b => ({ ...b })); W.mirrorOK = !!M.water;
    const e = M.env, s = new V3(...e.sun).normalize(), set = (k, v) => { for (let i = 0; i < 3; i++) ENV[k][i] = v[i]; }; set('eSun', [s.x, s.y, s.z]); set('eSunC', e.sunC); set('eFog', e.fog); set('eZen', e.zen); set('eMid', e.mid); set('eSea', e.sea); set('eMisc', e.misc);
    W.sunHi = new V3(s.x, e.sunY, s.z).normalize(); W.sunL.color.setRGB(...e.sunL.slice(0, 3)); W.sunL.intensity = e.sunL[3]; W.fill.intensity = e.fill; W.hemi.color.setRGB(...e.hemi[0]); W.hemi.groundColor.setRGB(...e.hemi[1]); W.hemi0 = W.hemi.intensity = e.hemi[2]; W.fin.uniforms.ex.value = M.expo;
    W.waterM.visible = W.bed.visible = !M.void; W.waterM.position.y = M.water ? 0 : -4; W.bed.visible = !!M.water; W.waterMat.uniforms.refl.value = W.q.refl && M.water ? 1 : 0;
    const f = W.rainMat.uniforms; W.rainM.visible = !!M.fall; if (M.fall === 'rain') { f.f.value.set(14, -92, 0); f.col.value.set(.72, .8, .8, .34); f.ln.value = 2.1; } if (M.fall === 'dust') { f.f.value.set(11, .6, 5); f.col.value.set(1, .78, .5, .5); f.ln.value = .3; } if (M.fall === 'snow') { f.f.value.set(-3.4, -1.1, 2); f.col.value.set(.9, .95, .92, .42); f.ln.value = .28; } f.fl0.value = M.street;
    const T = builder(W.seed + id.charCodeAt(0) * 97 + id.length); W.plain = T.plain; if (M.ground) { const g = new THREE.Mesh(new THREE.PlaneGeometry(M.ground === 'sand' ? 1600 : 464, M.ground === 'sand' ? 1600 : 700).rotateX(-Math.PI / 2), M.ground === 'sand' ? terrMat('#b06f44', '#a4552f', '#7c3c24') : terrMat('#5e6766', '#4a5250', '#3c4342', { top: 'vec2 q=abs(fract(vWp.xz/22.)-.5); t*=1.-.35*smoothstep(.485,.5,max(q.x,q.y)); t*=1.-.4*smoothstep(.55,.75,tF(vWp.xz*.05+9.));' })); g.receiveShadow = true; g.position.y = M.street; W.grp.add(g); }
    M.build(T); T.finish();
    for (const b of W.beacons) {
      const g = new THREE.CylinderGeometry(17, 17, 5, 48, 1, true), m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(.7, .75, .7) }, t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c; uniform float t; varying vec2 u; void main(){ float a=pow(1.-u.y,2.)*.55+step(.97,1.-u.y)*.8; a*=.75+.25*sin(u.x*150.+t*3.); gl_FragColor=vec4(c*a,a); }' });
      b.m = new THREE.Mesh(g, m); b.m.position.set(b.x, b.y + 2.4, b.z); b.m.layers.set(1); W.grp.add(b.m); b.beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 90, 8, 1, true), m); b.beam.position.set(b.x, b.y + 45, b.z); b.beam.layers.set(1); W.grp.add(b.beam); b.own = 0; b.p = 0; b.m.visible = b.beam.visible = false;
    }
  },
  wet: y => W.map.water && y < .3 && y > -2 || W.map.lake && Math.abs(y - W.map.lake) < 1 && true,
});
