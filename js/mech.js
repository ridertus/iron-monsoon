/* ============================================================
   mech.js : โรงงานปั้นหุ่น (ไม่มีไฟล์โมเดล ทุกชิ้นสร้างจากโค้ด)

   หลักออกแบบ
   1. หน้าที่กำหนดรูปร่าง: ตัวเร็วมวลอยู่ที่สะโพก หน้าแข้งผอม / ตัวหนักเท้ากว้าง
   2. ทุกข้อต่อมีแกนหมุนที่มองเห็น (hinge) เข่าและศอกมีกระบอกไฮดรอลิกขยับจริง
   3. เกราะ (A) ยึดกับโครงใน (F) เสมอ เปิด "ดูโครงใน" ในโรงซ่อมเพื่อถอดเกราะดูได้
   4. ไหล่เปิดโล่ง แผ่นเกราะไหล่หมุนหลบตามแขน
   ทิศหน้าของโมเดลคือ +Z, มือขวาอยู่ -X
   ============================================================ */

/* ---------- เครื่องมือปั้นเพิ่มเติม ---------- */
Object.assign(G, {
  /* รูปด้านข้าง (z,y) ยืดออกตามแกน X : ใช้ปั้นทรงแบบตัวถังรถถัง/ห้องนักบิน */
  prof(pts, w, o = {}) {
    const b = o.b === undefined ? .07 : o.b, s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    let g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, w - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 }); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv');
    g.translate(0, 0, -w / 2 + b); const p = g.attributes.position; /* (z,y,depth) -> (x,y,z) */
    for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i), x = -p.getZ(i); let k = 1; if (o.ty) k *= lerp(o.ty[2], o.ty[3], clamp((y - o.ty[0]) / (o.ty[1] - o.ty[0]), 0, 1)); if (o.tz) k *= lerp(o.tz[2], o.tz[3], clamp((z - o.tz[0]) / (o.tz[1] - o.tz[0]), 0, 1)); p.setXYZ(i, x * k, y, z); }
    g.computeVertexNormals(); return g;
  },
  /* รูปด้านหน้า (x,y) หนาตามแกน Z */
  front(pts, d, b = .06) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); let g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, d - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1 }); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.translate(0, 0, -d / 2 + b); g.computeVertexNormals(); return g; },
  hose(pts, r, n = 6) { let g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), pts.length * 4, r, n).toNonIndexed(); g.deleteAttribute('uv'); return g; },
  /* งาโค้ง: รัศมีเรียวลงตามเส้น */
  horn(pts, r0, r1, n = 8) { const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), N = 12; let g = new THREE.TubeGeometry(c, N, 1, n).toNonIndexed(); const src = new THREE.TubeGeometry(c, N, 1, n), P = src.attributes.position; for (let i = 0; i <= N; i++) { const o = c.getPointAt(i / N), r = lerp(r0, r1, i / N); for (let j = 0; j <= n; j++) { const k = i * (n + 1) + j; P.setXYZ(k, o.x + (P.getX(k) - o.x) * r, o.y + (P.getY(k) - o.y) * r, o.z + (P.getZ(k) - o.z) * r); } } g = src.toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; },
  cx(r, l, n = 10) { const g = G.cyl(r, r, l, n); g.rotateZ(Math.PI / 2); return g; },
  cz(r, l, n = 10, r2) { const g = G.cyl(r2 === undefined ? r : r2, r, l, n); g.rotateX(Math.PI / 2); return g; },
  tor(r, t, a = 6.2832, n = 24) { const g = new THREE.TorusGeometry(r, t, 5, n, a).toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; },
  /* แผ่นลาย: เลือกช่องจากแผ่นรวม 4x4 */
  decal(i, w, h) { const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, (i % 4 + .02 + u.getX(k) * .96) / 4, 1 - (Math.floor(i / 4) + .98 - u.getY(k) * .96) / 4); return g; },
});
G.paint = (g, col, glow = 0, arm = 0) => {
  const n = g.attributes.position.count, c = new THREE.Color(col).convertSRGBToLinear(), a = new Float32Array(n * 3), e = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; e[i] = glow; r[i] = arm; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('glow', new THREE.BufferAttribute(e, 1)); g.setAttribute('arm', new THREE.BufferAttribute(r, 1)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(.995), 2)); return g;
};

/* แผ่นลายรวม: เลขหน่วย ป้ายเตือน ลายกระหนกแบบจาง ช่องซ่อมบำรุง (คูณกับสีเกราะ) */
const DECAL = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 1024); const S = 256, K = 'rgba(18,22,22,.86)';
  const T = (i, f) => { x.save(); x.beginPath(); x.rect((i % 4) * S, Math.floor(i / 4) * S, S, S); x.clip(); x.translate((i % 4) * S, Math.floor(i / 4) * S); x.fillStyle = K; x.strokeStyle = K; f(); x.restore(); };
  const num = (i, t) => T(i, () => { x.font = '700 190px "Chakra Petch",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 142); });
  ['10', '44', '07', '19', '60', '03', '21', '12'].forEach((t, i) => num(i, t));
  T(8, () => { for (let i = -3; i < 9; i++) { x.beginPath(); x.moveTo(i * 52, 256); x.lineTo(i * 52 + 26, 256); x.lineTo(i * 52 + 154, 0); x.lineTo(i * 52 + 128, 0); x.fill(); } });
  T(9, () => { x.lineWidth = 9; x.strokeRect(16, 60, 224, 136); x.font = '700 50px "Chakra Petch","Noto Sans Thai",sans-serif'; x.textAlign = 'center'; x.fillText('ระวังไอพ่น', 128, 122); x.font = '600 34px "Chakra Petch",sans-serif'; x.fillText('JET BLAST', 128, 172); });
  T(10, () => { x.lineWidth = 7; x.strokeRect(20, 20, 216, 216); for (const [a, b] of [[44, 44], [212, 44], [44, 212], [212, 212]]) { x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); } x.fillRect(96, 116, 64, 22); });
  T(11, () => { for (let i = 0; i < 6; i++) x.fillRect(22, 26 + i * 36, 212, 19); });
  T(12, () => { x.globalAlpha = .62; for (let i = 0; i < 4; i++) { x.save(); x.translate(i * 64 + 32, 200); x.beginPath(); x.moveTo(-30, 44); x.bezierCurveTo(-34, -40, 6, -50, -4, -150); x.bezierCurveTo(30, -90, 34, -20, 30, 44); x.bezierCurveTo(16, 10, 4, 4, 0, -30); x.bezierCurveTo(-4, 4, -16, 10, -30, 44); x.fill(); x.restore(); } x.fillRect(0, 232, 256, 12); });
  T(13, () => { x.lineWidth = 15; x.beginPath(); x.arc(128, 128, 96, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { x.save(); x.translate(128, 128); x.rotate(i * Math.PI / 4); x.beginPath(); x.moveTo(0, -12); x.quadraticCurveTo(24, -46, 0, -76); x.quadraticCurveTo(-24, -46, 0, -12); x.fill(); x.restore(); } });
  T(14, () => { x.beginPath(); x.moveTo(128, 26); x.lineTo(226, 150); x.lineTo(166, 150); x.lineTo(166, 232); x.lineTo(90, 232); x.lineTo(90, 150); x.lineTo(30, 150); x.fill(); });
  T(15, () => { for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, i * 70 - 20); x.lineTo(150 + (i % 2) * 60, i * 70 + 22); x.lineTo(0, i * 70 + 16); x.fill(); } x.clearRect(236, 236, 20, 20); x.fillStyle = '#fff'; x.fillRect(236, 236, 20, 20); });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
})();

/* ---------- วัสดุ: สีด้านแบบรถถัง ไล่แสงนุ่มกว่าเดิม มีคราบและขอบสีลอก ---------- */
const TOON = (() => { const d = new Uint8Array([62, 66, 84, 122, 158, 178, 206, 232, 246, 255]), t = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
function mechMat() {
  const u = { uFlash: { value: 0 }, uGlow: { value: 1 }, uFade: { value: 1 }, uStrip: { value: 0 }, uFit: { value: 0 }, uFitY: { value: 40.5 }, uRim: { value: new THREE.Color(.42, .5, .48) } };
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON, map: DECAL }); m.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; attribute float arm; varying float vGl; varying vec3 vOb; uniform float uStrip,uFit,uFitY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl=glow; vOb=position; if(arm>.5){ transformed*=1.-uStrip; if(uFit>.001){ vec3 mo=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; float hy=mo.y-uFitY, fq=clamp(uFit*2.-1.+hy/9.5,0.,1.); fq=fq*fq*(3.-2.*fq); transformed=fq>.96?vec3(0.):position*(1.-fq*.55)+vec3(clamp(mo.x,-1.,1.)*1.5,.5,2.7)*fq; } }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl; varying vec3 vOb; uniform float uFlash,uGlow,uFade; uniform vec3 uRim;\nfloat h3(vec3 p){return fract(sin(dot(p,vec3(17.1,113.5,71.7)))*43758.5);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}')
      .replace('#include <clipping_planes_fragment>', 'if(uFade<.99){ vec2 q=floor(gl_FragCoord.xy); if(fract(dot(q,vec2(.7548,.5698)))>uFade) discard; }')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif(vGl<.01){ float g1=n3(vOb*1.7), g2=n3(vOb*vec3(6.,1.3,6.)+9.); diffuseColor.rgb*=.86+.24*g1; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.05,.045),smoothstep(.62,.95,g2)*.34); }')
      .replace('#include <emissivemap_fragment>', `float rm=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.); totalEmissiveRadiance+=uRim*smoothstep(.3,.85,rm)*.3; totalEmissiveRadiance+=vColor*vGl*uGlow*2.4+vec3(1.,.9,.75)*uFlash;`);
  };
  return m;
}
const INK = new THREE.ShaderMaterial({
  side: THREE.BackSide, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, envU()]),
  vertexShader: '#define USE_FOG\n varying vec3 vFogW; void main(){ vec4 mvPosition=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); mvPosition.xyz+=n*(.018+min(-mvPosition.z,120.)*.0009); vFogW=mvPosition.xyz*mat3(viewMatrix); gl_Position=projectionMatrix*mvPosition; }',
  fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nvoid main(){ gl_FragColor=vec4(.018,.022,.024,1.);\n#include <fog_fragment>\n}'
});
function hull(g) { /* เส้นขอบ: เฉลี่ย normal ของจุดเดียวกัน */
  const p = g.attributes.position, n = g.attributes.normal, M = new Map(), K = i => `${Math.round(p.getX(i) * 60)},${Math.round(p.getY(i) * 60)},${Math.round(p.getZ(i) * 60)}`, ks = new Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = ks[i] = K(i); let a = M.get(k); if (!a) M.set(k, a = [0, 0, 0]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
  const o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = M.get(ks[i]), l = Math.hypot(...a) || 1; o[i * 3] = a[0] / l; o[i * 3 + 1] = a[1] / l; o[i * 3 + 2] = a[2] / l; }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', p); h.setAttribute('normal', new THREE.BufferAttribute(o, 3)); return h;
}
const FLAME = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
  vertexShader: 'varying float y; varying float e; void main(){ y=uv.y; vec3 n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); e=abs(dot(n,normalize(-p.xyz))); gl_Position=projectionMatrix*p; }',
  fragmentShader: 'uniform float t; varying float y; varying float e; void main(){ float a=pow(y,1.5)*(.55+.45*e)*(.85+.15*sin(t*90.+y*22.)); vec3 c=mix(vec3(1.,.42,.12),vec3(.75,1.5,1.7),pow(y,1.7)); gl_FragColor=vec4(c*a*2.3,a); }'
});
const PISM = [new THREE.MeshLambertMaterial({ color: 0x2b3033 }), new THREE.MeshLambertMaterial({ color: 0xc9d0d2 })], PISG = [(() => { const g = new THREE.CylinderGeometry(1, 1, 1, 8); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); return g; })()];

function Rig(mat) {
  const pt = (list, x = 0, y = 0, z = 0, parent) => {
    const o = new THREE.Group(); o.position.set(x, y, z); list = list && list.flat(Infinity).filter(Boolean);
    if (list && list.length) { const g = G.merge(list), m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; const k = new THREE.Mesh(hull(g), INK); k.userData.ink = 1; o.add(m, k); }
    if (parent) parent.add(o); return o;
  };
  const flame = (x, y, z, r, l, rx, parent, rz = 0) => { const g = new THREE.CylinderGeometry(r, r * .12, l, 10, 4, true); g.translate(0, -l / 2, 0); const m = new THREE.Mesh(g, FLAME); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.scale.setScalar(.01); m.layers.set(1); m.userData.fl = 1; parent.add(m); return m; };
  const at = (x, y, z, parent) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  return { pt, flame, at };
}

/* ============================================================
   อาวุธในมือ (ปากกระบอกชี้ +Z ก่อนหมุนเข้ามือ)
   ============================================================ */
function gunGeo(k, C) {
  const L = [], a = (g, c, gl) => L.push(G.paint(g, c, gl || 0)), D = 0x24292c, M = 0x5b646a, W0 = 0x8b9499, w = WEAPONS[k], glc = w.col; let tip = 4;
  const B = (w, h, d, x, y, z, c, o, gl) => a(G.put(G.box(w, h, d, o), x, y, z), c, gl), T = (r1, r2, l, x, y, z, c, gl, n = 8) => a(G.put(G.cyl(r1, r2, l, n), x, y, z, Math.PI / 2), c, gl), P = (pts, w, x, c, o) => a(G.put(G.prof(pts, w, o), x, 0, 0), c), N = (i, w, h, x, y, z, ry, c) => a(G.put(G.decal(i, w, h), x, y, z, 0, ry), c);
  if (k === 'rifle') { P([[-1, .42], [1.7, .5], [2.1, .2], [2.1, -.25], [1, -.4], [-.7, -.4], [-1.2, 0]], .56, 0, D); P([[.3, .62], [2.4, .62], [2.7, .3], [.3, .42]], .44, 0, C.b); T(.12, .12, 2.9, 0, .08, 3.4, M); T(.2, .2, .55, 0, .08, 4.8, D); a(G.put(G.box(.34, 1.25, .62), 0, -.85, .65, .22), D); B(.16, .3, .7, .2, .84, .7, M); tip = 5.1; }
  if (k === 'burst') { P([[-1.4, .3], [1.9, .46], [2.2, 0], [1.6, -.44], [-1, -.44]], .62, 0, C.b); for (const y of [.18, -.16]) T(.11, .11, 2.6, 0, y, 3.2, M); B(.5, .66, .5, 0, 0, 4.3, D, { c: .08 }); a(G.put(G.cx(.52, .5, 12), 0, -.72, .5), D); B(.18, .3, .8, 0, .62, .3, D); tip = 4.6; }
  if (k === 'shotgun') { P([[-1.1, .5], [1.7, .55], [1.9, -.1], [.8, -.55], [-1, -.5]], .8, 0, D); for (const s of [1, -1]) { T(.25, .25, 2.7, s * .25, .2, 2.7, M); T(.31, .31, .3, s * .25, .2, 3.95, D); } P([[1.5, -.1], [3.1, -.1], [2.9, -.55], [1.7, -.55]], .8, 0, C.b); tip = 4.1; }
  if (k === 'bazooka') { T(.6, .6, 6.2, 0, .3, .9, C.b, 0, 12); T(.78, .62, 1, 0, .3, 4.4, D, 0, 12); T(.66, .86, 1, 0, .3, -2.5, D, 0, 12); for (const z of [-.7, 1, 2.7]) T(.67, .67, .16, 0, .3, z, D, 0, 12); B(.44, 1.1, 1, 0, -.6, .7, D); B(.36, .42, 1.3, -.72, .8, .7, D); a(G.put(G.box(.3, .24, .08, { c: .03 }), -.72, .82, 1.38), 0x7ff6ff, .8); N(8, .7, .4, 0, .98, 1.8, 0, 0xe8b63a); tip = 5; }
  if (k === 'beam') { P([[-1.3, .36], [1.9, .46], [2.4, .1], [2, -.42], [-1, -.42]], .56, 0, C.b); for (const y of [.26, -.14]) P([[2, y + .13], [4.9, y + .09], [4.9, y - .07], [2, y - .13]], .32, 0, D, { b: .03 }); B(.1, .1, 2.6, 0, .06, 3.5, glc, {}, .9); B(.5, .3, 1, 0, .62, .1, D); a(G.put(G.hose([[.3, -.2, -.8], [.62, -.5, .2], [.34, -.3, 1.3]], .07), 0, 0, 0), D); tip = 5.1; }
  if (k === 'gatling') { B(1.05, 1.15, 2.2, 0, 0, .3, D, { c: .2 }); a(G.put(G.cx(.74, 1.3, 14), 0, -.95, -.3), C.b); T(.56, .56, .36, 0, 0, 1.6, M, 0, 12); for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3; T(.12, .12, 3.1, Math.cos(q) * .33, Math.sin(q) * .33, 3.1, W0, 0, 6); } T(.5, .5, .22, 0, 0, 3.2, D, 0, 12); T(.5, .5, .26, 0, 0, 4.4, D, 0, 12); N(8, .9, .5, .54, 0, .3, Math.PI / 2, 0xe8b63a); tip = 4.8; }
  if (k === 'sniper') { P([[-2.1, .16], [-1.6, .5], [1.5, .5], [1.9, .1], [1.5, -.38], [-.4, -.38], [-.8, -.1], [-2.1, -.34]], .5, 0, C.b); T(.15, .19, 6.2, 0, .1, 4.8, D); T(.27, .27, .8, 0, .1, 7.9, M, 0, 6); for (let i = 0; i < 4; i++) T(.25, .25, .1, 0, .1, 2.4 + i * .5, M); T(.24, .24, 1.6, 0, .88, .3, D); T(.19, .19, .08, 0, .88, 1.13, 0xff5a4a, 1); for (const s of [1, -1]) a(G.put(G.box(.1, 1.5, .14, { c: .03 }), s * .34, -.45, 3.3, .5, 0, s * .3), M); tip = 8.3; }
  if (k === 'plasma') { P([[-1.1, .5], [1.4, .62], [2, .1], [1.4, -.6], [-1, -.5]], .84, 0, D); a(G.put(G.ball(.55, 2), 0, .05, 2.2), glc, .9); for (let i = 0; i < 3; i++) { const q = i * 2.094 + .5; a(G.put(G.box(.18, .3, 2, { c: .05, tz: .6 }), Math.cos(q) * .66, .05 + Math.sin(q) * .66, 2.5, 0, 0, q), M); } a(G.put(G.cx(.34, 1.1, 10), 0, .62, -.2), C.b); tip = 3.6; }
  if (k === 'flame') { P([[-1, .4], [1.6, .4], [2, -.1], [1, -.46], [-1, -.46]], .6, 0, D); for (const s of [1, -1]) a(G.put(G.cz(.36, 2.2, 10), s * .52, -.55, -.1), 0xb5472c); T(.3, .24, 1.6, 0, .05, 2.7, M, 0, 10); T(.42, .3, .4, 0, .05, 3.6, D, 0, 10); a(G.put(G.ball(.1, 1), 0, -.3, 3.8), 0xffa84a, 1.2); N(9, .9, .7, .32, .1, .3, Math.PI / 2, 0xe9c34b); tip = 3.9; }
  if (k === 'smg') { P([[-.6, .36], [1.3, .4], [1.5, -.1], [.8, -.34], [-.6, -.34]], .46, 0, D); T(.12, .12, 1.1, 0, .08, 1.9, M); a(G.put(G.box(.28, 1.3, .4), 0, -.8, .7, -.12), C.b); tip = 2.5; }
  if (k === 'pulse') { P([[-.7, .3], [1.2, .5], [1.6, 0], [1.2, -.4], [-.7, -.3]], .7, 0, C.b); for (const s of [1, -1]) P([[1.1, .18], [2.6, .1], [2.6, -.1], [1.1, -.14]], .16, s * .26, D, { b: .02 }); for (let i = 0; i < 3; i++) a(G.put(G.tor(.3, .05), 0, .02, 1.4 + i * .4), glc, .8); tip = 2.7; }
  if (k === 'shield') { a(G.put(G.front([[-1.5, 2.9], [1.5, 2.9], [1.9, 1.6], [1.6, -2.4], [.8, -3.4], [-.8, -3.4], [-1.6, -2.4], [-1.9, 1.6]], .42, .1), 1.2, 0, .3, 0, Math.PI / 2), C.a); a(G.put(G.front([[-1, 1.6], [1, 1.6], [.8, -1.7], [-.8, -1.7]], .2, .05), 1.5, .1, .3, 0, Math.PI / 2), C.b); a(G.put(G.box(.12, 2.6, .2, { c: .03 }), 1.63, -.5, .3), glc, .7); B(.7, .5, .5, .65, .3, .2, D); N(13, 1.2, 1.2, 1.63, 1.55, .3, Math.PI / 2, C.b); N(8, 1.9, .5, 1.44, 2.3, .3, Math.PI / 2, 0xe0ad32); for (const y of [2.5, -2.7]) for (const z of [-.9, 1.5]) a(G.put(G.cx(.14, .1, 8), 1.42, y, z), M); return { g: L, tip: 1, raw: true }; }
  if (k === 'saber') { T(.17, .17, 1.7, 0, 0, .3, D); for (let i = 0; i < 4; i++) T(.21, .21, .1, 0, 0, -.2 + i * .3, M); T(.3, .24, .4, 0, 0, 1.25, C.b); tip = 1.5; }
  if (k === 'spear') { T(.15, .15, 7.6, 0, 0, .1, D); a(G.put(G.front([[-.16, -.6], [-.46, .2], [0, 1.7], [.46, .2], [.16, -.6]], .2, .05), 0, 0, 3.9, Math.PI / 2), W0); T(.26, .26, .5, 0, 0, 3.1, C.b); T(.24, .24, .7, 0, 0, -3.5, D); tip = 4.4; }
  if (k === 'hammer') { T(.2, .2, 5.6, 0, 0, 1.2, D); a(G.put(G.box(1.5, 3, 1.5, { c: .22 }), 0, 0, 4), C.b); for (const s of [1, -1]) { a(G.put(G.cyl(.62, .74, .5, 10), 0, s * 1.7, 4), W0); a(G.put(G.cyl(.4, .4, .3, 10), 0, s * 1.25, 4), D); } B(1.56, .5, 1.56, 0, 0, 4, D, { c: .1 }); N(8, 1.1, .45, .8, 0, 4, Math.PI / 2, 0xe8b63a); tip = 4.6; }
  if (k === 'claw') { B(1.1, .8, 1, 0, 0, .3, D, { c: .16 }); for (const s of [-1, 0, 1]) a(G.put(G.prof([[.4, .22], [1.7, .34], [3.3, -.5], [1.8, -.04], [.4, -.2]], .2, { b: .03 }), s * .4, .1, 0), W0); a(G.put(G.box(1.2, .14, .16, { c: .03 }), 0, .44, .7), glc, .8); tip = 2.4; }
  if (k === 'hook') { P([[-.8, .5], [1, .5], [1.4, 0], [1, -.5], [-.8, -.5]], .8, 0, D); a(G.put(G.cx(.62, .9, 14), 0, .1, -.2), C.b); a(G.put(G.cz(.22, 1, 8), 0, 0, 1.6), M); for (let i = 0; i < 3; i++) { const q = i * 2.094; a(G.put(G.prof([[1.9, 0], [2.6, .1], [2.2, .62], [1.8, .5], [2.1, .16]], .16, { b: .02 }), 0, 0, 0, 0, 0, q), W0); } tip = 2.6; }
  L.forEach(g => g.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  return { g: L, tip };
}
/* อาวุธหลัง คืน [ชิ้นส่วน, ปลายกระบอก] */
function backGeo(k, C) {
  const D = 0x24292c, M = 0x5b646a, q = (g, c, gl) => G.paint(g, c, gl || 0), b = (w, h, d, x, y, z, c, o, gl) => q(G.put(G.box(w, h, d, o), x, y, z), c, gl), both = f => [f(1), f(-1)];
  if (k === 'missile') return [both(s => [b(.3, .3, 1.1, s * .75, .1, -.1, D), q(G.put(G.prof([[-1, -.5], [-1, .5], [.8, .75], [1.05, .5], [1.05, -.6], [.6, -.75]], 1.3), s * 1.45, .45, 0), C.a), b(1.06, 1.06, .12, s * 1.45, .4, 1.04, D, { c: .06 }), [0, 1, 2, 3].map(i => q(G.put(G.cz(.19, .14, 8), s * 1.45 + (i % 2 - .5) * .5, .4 + (i > 1 ? .26 : -.26), 1.1), 0xc4552e, .35)), q(G.put(G.decal(9, .8, .8), s * 2.11, .4, -.1, 0, s * Math.PI / 2), C.a)]), [0, .9, 1.3]];
  if (k === 'cannon') return [[b(.5, .5, 1.4, .8, .2, -.2, D), q(G.put(G.prof([[-1.5, -.3], [-1.3, .7], [1.2, .85], [1.7, .4], [1.5, -.4], [-1, -.6]], 1.1), 1.45, .6, 0), C.b), q(G.put(G.cz(.3, 5.4, 10, .26), 1.45, .75, 3.6), D), q(G.put(G.cz(.44, .7, 8), 1.45, .75, 6), M), q(G.put(G.cz(.4, .3, 10), 1.45, .75, 2.2), M), q(G.put(G.cx(.6, 1.3, 12), 1.45, .1, -1.2), C.a), q(G.put(G.decal(8, .9, .4), 2.02, .5, .2, 0, Math.PI / 2), 0xe8b63a)], [1.45, .75, 6.4]];
  if (k === 'drone') return [both(s => [b(.3, .3, .8, s * .7, .1, 0, D), b(.7, 2.1, 1.2, s * 1.2, .5, -.1, D, { c: .12 }), [0, 1].map(i => q(G.put(G.ball(.4, 1), s * 1.35, 1 - i * .95, .5), 0x7d8a4c)), [0, 1].map(i => q(G.put(G.ball(.16, 1), s * 1.35, 1 - i * .95, .86), 0xb8ff6a, 1))]), [0, 1, 1]];
  if (k === 'heal') return [[b(1.9, 1.5, 1.1, 0, .6, -.1, 0xd9dcd2, { c: .18 }), b(.9, .24, .1, 0, .7, .48, 0x4dffa6, { c: .04 }, .8), b(.24, .9, .1, 0, .7, .49, 0x4dffa6, { c: .04 }, .8), both(s => q(G.put(G.cyl(.2, .2, 1.5, 8), s * 1.15, .5, -.1), D)), q(G.put(G.cyl(.05, .07, 1.7, 6), .7, 2.1, -.2), D)], [0, 1, 1]];
  if (k === 'mortar') return [[b(1.9, .5, 1.2, 0, -.1, -.1, D), [-1, 0, 1].map(i => [q(G.put(G.cyl(.34, .38, 2.7, 10), i * .82, 1.3, -.35, .28), C.b), q(G.put(G.cyl(.4, .4, .3, 10), i * .82, 2.5, 0, .28), D)]), b(2.6, .3, .4, 0, .9, -.35, D)], [0, 3, .4]];
  if (k === 'mine') return [both(s => [b(.3, .3, .7, s * .65, .3, 0, D), [0, 1, 2].map(i => q(G.put(G.cyl(.58, .66, .4, 10), s * 1.25, 1.3 - i * .52, -.1), i % 2 ? C.b : D)), [0, 1, 2].map(i => q(G.put(G.ball(.12, 1), s * 1.25, 1.55 - i * .52, .46), 0xff5a4a, 1))]), [0, 0, -1.6]];
  if (k === 'turret') return [[b(1.5, 1.2, 1.2, 0, .5, -.2, C.b, { c: .16 }), both(s => [q(G.put(G.box(.24, 1.9, .3), s * .95, .3, -.3, 0, 0, s * .1), D), q(G.put(G.cz(.12, 1.8, 8), s * .28, 1.25, .2), D)]), b(.9, .5, .8, 0, 1.25, -.4, D, { c: .1 })], [0, 1, 1]];
  return [[], [0, 1, 1]];
}

/* ============================================================
   แบบแปลนหุ่น : แต่ละตัวมีสัดส่วนและโครงของตัวเอง
   A = เกราะ (ถอดได้)  F = โครงใน  E = ไฟ/เซนเซอร์  N = ลาย
   ============================================================ */
const HAZ = 0xe0ad32, FR0 = 0x2a2f32, FR1 = 0x565f64, STEEL = 0x99a2a5;
function kit(C) {
  const A = (g, x = 0, y = 0, z = 0, c = C.a, rx = 0, ry = 0, rz = 0) => G.paint(G.put(g, x, y, z, rx, ry, rz), c, 0, 1), F = (g, x = 0, y = 0, z = 0, c = FR0, rx = 0, ry = 0, rz = 0) => G.paint(G.put(g, x, y, z, rx, ry, rz), c, 0, 0), E = (g, x, y, z, c, gl = 1, rx = 0, ry = 0, rz = 0) => G.paint(G.put(g, x, y, z, rx, ry, rz), c, gl, 0), N = (i, w, h, x, y, z, ry = 0, c = C.a, rx = 0) => G.paint(G.put(G.decal(i, w, h), x, y, z, rx, ry), c, 0, 1);
  const both = f => [f(1), f(-1)], hinge = (r, w, y = 0, z = 0) => [F(G.cx(r, w, 12), 0, y, z, FR1), both(s => F(G.cx(r * .62, .1, 8), s * (w / 2 + .03), y, z, STEEL))], bone = (w, l, d, y0 = 0, z = 0) => F(G.box(w, l, d, { c: Math.min(w, d) * .2 }), 0, y0 - l / 2, z);
  return { A, F, E, N, both, hinge, bone, C };
}

const PLAN = {
  /* ---- สิงห์ KW-10 : มาตรฐานของทั้งตระกูล Semi-Monocoque ลำตัวแบบห้องนักบินเฮลิคอปเตอร์ แผงคอคือครีบระบายความร้อน ---- */
  singh(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0xffb347;
    return { L1: 2.15, L2: 2.3, fh: .66, lx: 1.08, sx: 2.2, sy: 2.25, ua: 1.75, fa: 2.05, hd: [0, 3.05, .25], bk: [0, 2.7, -1.35],
      hip: [F(G.box(1.5, .8, 1.1)), F(G.cyl(.8, .66, .5, 12), 0, .5), both(s => hinge(.5, .5).map(g => g)), both(s => F(G.cx(.5, .7, 12), s * 1.05, -.2, 0, FR1)), A(G.prof([[.42, .35], [.85, .15], [.8, -.95], [.5, -1.15], [.36, -.3]], .95), 0, 0, 0, C.b), both(s => [F(G.box(.2, .3, .3), s * 1.5, .15), A(G.prof([[-.75, .3], [.75, .3], [.62, -1.35], [.1, -1.6], [-.62, -1.3]], .24), s * 1.72, .05, 0, C.a, 0, 0, s * .12)]), A(G.prof([[-.4, .3], [-.9, .1], [-.85, -.9], [-.45, -1]], 1.3), 0, 0, 0, C.a)],
      torso: [F(G.cyl(.52, .6, 1.2, 10), 0, .35), F(G.box(3.9, .42, .55), 0, 2.25, -.15), F(G.box(1.7, 1.9, 1.1), 0, 1.9, -.7),
        A(G.prof([[-.2, .75], [1.05, .95], [1.62, 1.55], [1.5, 2.15], [.7, 2.8], [-.9, 2.8], [-1.05, 1.1]], 2.05, { ty: [.8, 2.6, .78, 1.12] })), A(G.prof([[1.0, 1.0], [1.7, 1.52], [1.62, 1.72], [.95, 1.3]], 1.1), 0, 0, 0, C.b),
        E(G.box(.86, .16, .1, { c: .04 }), 0, 2.02, 1.55, eye, .9, -.5), both(s => [A(G.prof([[-.7, 1.1], [.9, 1.2], [1.25, 1.75], [.9, 2.45], [-.7, 2.5]], .5), s * 1.32, 0, 0, C.b, 0, s * .12), N(11, .7, .7, s * 1.48, 1.8, .35, s * (Math.PI / 2 + .12), C.b), F(G.cyl(.16, .16, 1.1, 8), s * .62, .75, -.75, STEEL, .35)]), A(G.prof([[.2, 2.75], [.95, 2.62], [.9, 2.95], [.35, 3.2], [.1, 3.1]], 1.9), 0, 0, 0, C.a), N(0, .8, .8, -.62, 1.85, -1.09, Math.PI, C.a),
        F(G.box(1.9, 1.5, .8), 0, 1.7, -1.35), both(s => [F(G.cyl(.4, .56, .9, 12), s * .62, .95, -1.85, FR1, .6), A(G.prof([[-2, 1.2], [-1.2, 1], [-1.2, 2.4], [-1.75, 2.35]], .8), s * .62, 0, 0, C.a)])],
      mane: { r: 1.25, n: 9, at: [0, 3.1, -.55], w: .3, h: 1.15 },
      head: [F(G.cyl(.34, .42, .4, 10), 0, 0), A(G.prof([[-.72, .12], [-.7, .62], [-.25, .92], [.5, .84], [1.02, .5], [.96, .14], [.3, .02]], 1.0, { tz: [.2, 1, 1, .72] }), 0, 0, 0, C.b), A(G.prof([[-.5, .84], [.4, .98], [.7, .84], [-.4, .72]], .5), 0, .02, 0, C.a), E(G.box(.72, .15, .2, { c: .04 }), 0, .5, .92, 0x15191b, 0), E(G.cz(.12, .16, 10), -.2, .5, 1, eye, 1.2), E(G.cz(.06, .14, 8), .1, .5, 1, eye, .8), F(G.box(.05, .95, .12, { c: .02 }), .56, 1.05, -.35, FR0, -.25), both(s => F(G.cx(.2, .16, 8), s * .54, .42, -.15, FR1))],
      pad: s => [[F(G.box(.6, .24, .36), s * -.35, .35), A(G.prof([[-.95, -.2], [-.8, .75], [-.2, 1], [.5, .92], [.95, .3], [.9, -.35]], .3), -s * .62, .1, 0, C.a, 0, 0, s * .1), A(G.prof([[-.7, .62], [.6, .62], [.8, .34], [-.8, .34]], 1.05), -s * .1, .28, 0, C.b), A(G.prof([[-.6, -.45], [.62, -.45], [.5, -1.05], [-.48, -1.05]], .2), -s * .7, .05, 0, C.b, 0, 0, s * .16), s < 0 && N(13, .75, .75, -s * .8, .45, 0, -s * Math.PI / 2, C.a)], 0, .1, 0],
      upper: s => [F(G.ball(.46, 1), 0, 0, 0, FR1), bone(.42, 1.7, .5), A(G.box(.82, .95, .88, { c: .14, tx: 1.08 }), 0, -.95, 0, C.a), hinge(.4, .86, -1.75)],
      fore: s => [bone(.4, 1.9, .42), A(G.prof([[-.52, -.2], [.42, -.15], [.58, -.7], [.48, -1.7], [-.46, -1.7], [-.62, -.8]], .86), 0, 0, 0, C.b), A(G.box(.24, 1.1, .62, { c: .08 }), -s * .5, -.95, 0, C.a), F(G.cyl(.3, .3, .24, 10), 0, -1.85), F(G.box(.56, .5, .6, { c: .12 }), 0, -2.1)],
      thigh: s => [bone(.56, 2.1, .66), A(G.prof([[.18, .05], [.72, -.2], [.74, -1.45], [.4, -1.8], [-.35, -1.6], [-.55, -.7], [-.3, -.1]], 1.02), 0, 0, 0, C.b), N(10, .6, .6, -s * .52, -.9, .15, -s * Math.PI / 2, C.b)],
      shin: s => [hinge(.46, 1.12), bone(.5, 2.1, .56), A(G.front([[-.4, .42], [.4, .42], [.52, .05], [.3, -.42], [-.3, -.42], [-.52, .05]], .3), 0, .05, .58, C.a, -.1), A(G.prof([[.3, -.4], [.72, -.55], [.82, -1.1], [.5, -2.1], [-.1, -2.1], [-.12, -.6]], 1.18, { ty: [-2.1, -.5, .82, 1] }), 0, 0, 0, C.a), A(G.prof([[-.2, -.5], [-.78, -.75], [-.86, -1.35], [-.5, -1.95], [-.18, -1.9]], .94), 0, 0, 0, C.b), F(G.cyl(.2, .28, .4, 10), 0, -1.85, -.7, FR1, .4), N(12, .9, .4, 0, -1.15, .84, 0, C.a, -.1)],
      foot: s => [hinge(.32, .78), A(G.prof([[-.62, -.12], [-.35, .22], [.42, .3], [.98, -.1], [1.02, -.66], [-.7, -.66]], 1.2), 0, 0, 0, C.b), A(G.prof([[1.06, -.12], [1.66, -.44], [1.68, -.66], [1.06, -.66]], 1.14), 0, 0, 0, C.a), A(G.prof([[-.74, -.3], [-1.12, -.5], [-1.12, -.66], [-.74, -.66]], .8), 0, 0, 0, C.a)],
      pist: s => [['thigh', 'shin', [0, -.9, -.42], [0, -.75, -.5], .13], ['arm', 'fore', [0, -.7, -.4], [0, -.7, -.4], .09]],
      fl: [['torso', .62, .62, -2.1, .42, 5, .72], ['torso', -.62, .62, -2.1, .42, 5, .72], ['leg', 0, -2, -.78, .24, 2.6, .35]] };
  },
  /* ---- คชา KW-44 : บุกหนัก โครงในเสริม + ไฮดรอลิก หัวจมระหว่างไหล่ แผ่นหูคือโล่บานพับ เท้ากลมกว้าง ---- */
  kocha(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0x7dffc4;
    return { L1: 1.9, L2: 1.95, fh: .95, lx: 1.62, sx: 2.95, sy: 2.3, ua: 1.75, fa: 2.05, hd: [0, 2.55, 1.35], bk: [0, 3.55, -1.5],
      hip: [F(G.box(2.5, 1.1, 1.7, { c: .2 })), F(G.cyl(1.25, 1.1, .5, 14), 0, .6, 0, FR1), both(s => F(G.cx(.78, .9, 14), s * 1.6, -.15, 0, FR1)), A(G.prof([[.7, .4], [1.35, .2], [1.3, -.9], [.8, -1.3], [.6, -.4]], 1.5), 0, 0, 0, C.a), N(8, 1.3, .42, 0, -.35, 1.38, 0, HAZ), both(s => A(G.prof([[-1, .4], [1, .4], [.95, -1.3], [-.9, -1.3]], .34), s * 2.5, 0, 0, C.b, 0, 0, s * .14)), A(G.prof([[-.6, .4], [-1.25, .2], [-1.2, -.9], [-.7, -1]], 2.1), 0, 0, 0, C.b)],
      torso: [F(G.cyl(.95, 1.05, 1, 12), 0, .3), F(G.box(5, .7, .9), 0, 2.3, -.2), F(G.box(2.6, 2.6, 1.6), 0, 1.9, -.9),
        A(G.prof([[-1.2, .7], [1.1, .7], [2.15, 1.35], [2.3, 2.05], [1.6, 2.7], [.6, 3.25], [-1.1, 3.25], [-1.5, 2]], 3.3, { ty: [.7, 3, .84, 1.05] })), A(G.prof([[1.15, .82], [2.22, 1.4], [2.3, 1.75], [1.1, 1.2]], 2.3), 0, 0, 0, C.b), both(s => [A(G.prof([[-1, 1], [1.2, 1.1], [1.75, 1.7], [1.1, 2.9], [-1, 2.95]], .55), s * 1.95, 0, 0, C.b, 0, s * .1), F(G.cz(.3, .8, 10), s * 1.05, 1.15, 1.9, FR1), A(G.cz(.34, 2.2, 8, .1), s * 1.05, 1.15, 3, 0xd8d2bd, -.06, s * .05), N(11, 1, .8, s * 2.25, 1.9, .3, s * (Math.PI / 2 + .1), C.b)]), N(1, 1.1, 1.1, 1.05, 2.05, -1.72, Math.PI, C.a),
        both(s => [F(G.cyl(.62, .62, 2.9, 12), s * 1.05, 2, -2.35, C.b), F(G.cyl(.66, .66, .2, 12), s * 1.05, 2.9, -2.35, FR1), F(G.cyl(.66, .66, .2, 12), s * 1.05, 1.2, -2.35, FR1), F(G.cyl(.2, .24, 1.6, 8), s * 1.95, 3.5, -1.4, FR0, -.15), F(G.cyl(.46, .7, .9, 12), s * .95, .3, -2.1, FR1, .4)]), F(G.hose([[-1.4, 1, -2.2], [-2.2, .6, -1.4], [-1.7, .5, .2]], .14), 0, 0, 0, FR0), F(G.hose([[1.4, 1, -2.2], [2.2, .6, -1.4], [1.7, .5, .2]], .14), 0, 0, 0, FR0)],
      head: [F(G.cyl(.62, .7, .4, 12), 0, .05), A(G.prof([[-.8, .1], [-.7, .75], [.1, .95], [.85, .6], [.95, .1]], 1.35, { tz: [.2, .9, 1, .8] }), 0, 0, 0, C.a), E(G.box(1, .15, .14, { c: .04 }), 0, .5, .85, eye, 1, -.4), both(s => F(G.cx(.26, .2, 10), s * .76, .4, -.1, FR1))],
      trunk: true,
      pad: s => [[F(G.box(.9, .4, .5), -s * .3, .55), A(G.prof([[-1.05, .3], [-.8, .95], [.8, .95], [1.05, .3]], 1.7), -s * .25, .1, 0, C.a), F(G.cyl(.2, .2, 1.5, 8), -s * 1.12, .1, .75, STEEL), A(G.front([[0, 1.25], [.95, 1.1], [1.35, .2], [1.15, -1.1], [.5, -1.9], [0, -1.5]].map(p => [p[0] * -s, p[1]]), .34, .09), -s * 1.1, .1, .85, C.b, 0, s * .62, 0), N(13, .85, .85, -s * 1.47, .1, 1.37, s * .62, C.b)], 0, .1, 0],
      upper: s => [F(G.ball(.68, 1), 0, 0, 0, FR1), bone(.62, 1.7, .7), A(G.box(1.2, 1, 1.25, { c: .2 }), 0, -.85, 0, C.b), hinge(.56, 1.25, -1.75)],
      fore: s => [bone(.6, 1.9, .62), A(G.prof([[-.8, -.15], [.7, -.15], [.95, -.7], [.8, -1.75], [-.75, -1.75], [-.95, -.8]], 1.32), 0, 0, 0, C.a), A(G.box(1.42, .32, 1.7, { c: .08 }), 0, -1.35, 0, C.b), F(G.cyl(.42, .42, .3, 12), 0, -1.9), F(G.box(.8, .55, .8, { c: .14 }), 0, -2.15)],
      thigh: s => [bone(.9, 1.85, .95), A(G.prof([[.1, .1], [1, -.15], [1.05, -1.2], [.6, -1.55], [-.7, -1.45], [-.9, -.6], [-.5, .05]], 1.6), 0, 0, 0, C.a)],
      shin: s => [hinge(.7, 1.7), bone(.9, 1.8, .95), A(G.front([[-.65, .5], [.65, .5], [.8, 0], [.5, -.5], [-.5, -.5], [-.8, 0]], .42), 0, 0, .9, C.b), A(G.cyl(1.05, 1.32, 1.35, 12), 0, -1.15, 0, C.a), A(G.cyl(1.42, 1.42, .3, 12), 0, -1.55, 0, C.b), N(8, 1.2, .4, 0, -1.02, 1.17, 0, HAZ, -.2)],
      foot: s => [F(G.cyl(.6, .7, .5, 12), 0, 0, 0, FR1), A(G.cyl(1.2, 1.62, .55, 14), 0, -.42, 0, C.b), A(G.cyl(1.68, 1.72, .28, 14), 0, -.81, 0, FR0), [-1, 0, 1].map(i => A(G.box(.72, .5, .55, { c: .12, tz: .7 }), i * .86, -.7, 1.5 - Math.abs(i) * .34, 0xcfcab6, 0, i * .5))],
      pist: s => [['thigh', 'shin', [s * .55, -.6, .5], [s * .62, -.8, .6], .16], ['thigh', 'shin', [-s * .55, -.6, .5], [-s * .62, -.8, .6], .16], ['arm', 'fore', [0, -.6, -.62], [0, -.7, -.66], .13]],
      fl: [['torso', .95, -.1, -2.3, .56, 4.4, .5], ['torso', -.95, -.1, -2.3, .56, 4.4, .5], ['leg', 0, -1.7, -1, .34, 2, .5]] };
  },
  /* ---- กินรี BA-07 : สกัดกั้น มวลอยู่ที่สะโพก หน้าแข้งผอม ขานก 3 ท่อน ปีกคือแขนหัวฉีดปรับทิศ ---- */
  kinnari(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0xff6fa6;
    return { L1: 1.95, L2: 2.35, fh: 1.85, lx: .82, sx: 1.62, sy: 1.95, ua: 1.6, fa: 1.95, rest: { t: -.72, s: 1.32 }, hd: [0, 2.55, .55], bk: [0, 2.35, -1.0],
      hip: [F(G.box(.9, .7, .8)), both(s => [F(G.cx(.74, .62, 14), s * .78, -.05, 0, FR1), A(G.cx(.8, .14, 14), s * 1.14, -.05, 0, C.b), A(G.prof([[-1.15, .35], [.55, .5], [.85, .1], [.2, -.35], [-1.35, -.1]], .16), s * 1.3, 0, 0, C.a, 0, 0, s * .22)]), A(G.prof([[.3, .3], [.72, .12], [.55, -.8], [.32, -.5]], .5), 0, 0, 0, C.b), [-1, 0, 1].map(i => A(G.prof([[-.4, .1], [-1.6, -.25], [-3, -1.25 + Math.abs(i) * .25], [-2.7, -.7], [-1.4, .28]], .12, { b: .03 }), i * .34, .1, -.1, i ? C.a : C.b, 0, i * -.3))],
      torso: [F(G.cyl(.36, .42, 1.1, 10), 0, .35), F(G.box(2.7, .28, .4), 0, 1.95, -.1), F(G.box(.9, 1.4, .8), 0, 1.5, -.55),
        A(G.prof([[-.3, .85], [.7, .95], [1.5, 1.45], [1.75, 1.75], [1, 2.15], [.1, 2.45], [-.9, 2.35], [-.95, 1.3]], 1.25, { tz: [.4, 1.7, 1.05, .5] })), A(G.prof([[.4, 1.9], [1.45, 1.72], [.9, 2.22], [0, 2.52], [-.3, 2.4]], .62), 0, .05, 0, C.b), both(s => [A(G.prof([[-.9, 1.4], [.5, 1.3], [.95, 1.62], [.4, 2.1], [-.9, 2.15]], .42), s * .82, 0, 0, C.b, 0, s * .16), E(G.box(.05, .22, .5, { c: .02 }), s * 1.02, 1.68, .3, eye, .7, 0, s * .16)]), N(2, .55, .55, 0, 1.75, -.97, Math.PI, C.a), F(G.box(1, 1, .6), 0, 1.75, -1), F(G.cyl(.34, .46, .7, 12), 0, .95, -1.15, FR1, .55)],
      head: [F(G.cyl(.2, .26, .4, 8), 0, 0), A(G.prof([[-.6, .2], [-.45, .58], [.3, .62], [1.5, .22], [1.45, .1], [.3, .02], [-.4, .02]], .62, { tz: [.2, 1.5, 1, .3] }), 0, 0, 0, C.b), E(G.prof([[.25, .36], [1.05, .26], [1.05, .16], [.25, .2]], .66, { b: .01, tz: [.2, 1.1, 1, .62] }), 0, 0, 0, eye, .9), A(G.prof([[-.1, .55], [-1.5, 1.35], [-1.3, 1], [-.5, .4]], .1, { b: .02 }), 0, 0, 0, C.a), both(s => A(G.prof([[-.1, .3], [-1.2, .8], [-1, .5], [-.4, .15]], .08, { b: .02 }), s * .34, 0, 0, C.a, 0, -s * .2))],
      wing: true,
      pad: s => [[F(G.box(.3, .2, .3), -s * .2, .3), A(G.prof([[-1, .15], [-.3, .62], [.5, .5], [.85, 0], [.3, -.3], [-.5, -.25]], .2), -s * .42, .15, 0, C.a, 0, 0, s * .32)], 0, .05, 0],
      upper: s => [F(G.ball(.34, 1), 0, 0, 0, FR1), bone(.28, 1.55, .34), A(G.box(.5, .85, .56, { c: .1 }), 0, -.8, 0, C.b), hinge(.28, .56, -1.6)],
      fore: s => [bone(.26, 1.85, .3), A(G.prof([[-.34, -.1], [.3, -.1], [.42, -.5], [.26, -1.75], [-.28, -1.7], [-.62, -.7]], .5), 0, 0, 0, C.a), F(G.cyl(.2, .2, .2, 8), 0, -1.8), F(G.box(.4, .42, .44, { c: .1 }), 0, -2)],
      thigh: s => [bone(.5, 1.9, .6), A(G.prof([[.1, .35], [.85, .1], [.9, -.75], [.35, -1.75], [-.2, -1.75], [-.7, -.8], [-.5, .2]], .82, { ty: [-1.8, 0, .72, 1.08] }), 0, 0, 0, C.a), N(12, .7, .34, 0, -.35, .93, 0, C.a)],
      shin: s => [hinge(.36, .72), bone(.24, 2.2, .3), A(G.prof([[.24, .3], [.42, -.1], [.3, -1.6], [.1, -2.1], [-.16, -2.1], [-.34, -.9], [-.2, .1]], .44), 0, 0, 0, C.b), A(G.prof([[.2, .5], [.62, .12], [.44, -.4], [.24, -.1]], .5), 0, 0, 0, C.a)],
      foot: s => [hinge(.26, .5), bone(.22, 1.5, .26), A(G.prof([[-.22, -.2], [.2, -.2], [.26, -.9], [.12, -1.3], [-.24, -1.2]], .4), 0, 0, 0, C.a), F(G.cx(.2, .44, 8), 0, -1.5, 0, FR1), [-1, 0, 1].map(i => A(G.prof([[-.05, -1.4], [.35, -1.45], [1.25, -1.74], [1.3, -1.85], [0, -1.85]], .24, { b: .04 }), i * .14, 0, 0, C.b, 0, i * .42)), A(G.prof([[0, -1.45], [-.75, -1.76], [-.75, -1.85], [0, -1.85]], .22, { b: .04 }), 0, 0, 0, C.b)],
      pist: s => [['thigh', 'shin', [0, -1, -.35], [0, -.65, -.22], .09], ['shin', 'foot', [0, -1.3, -.26], [0, -.5, -.2], .07]],
      fl: [['torso', 0, .65, -1.35, .36, 5, .75]] };
  },
  /* ---- เค้าแมว BA-19 : สไนเปอร์ เลนส์ใหญ่ข้างเดียว ผ้าเกราะกันความร้อนคลุมไหล่ซ้าย แขนค้ำปืน ขายาว ---- */
  khaomaew(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0xff5340;
    return { L1: 2.45, L2: 2.6, fh: .62, lx: .86, sx: 1.72, sy: 2.25, ua: 1.8, fa: 2.1, hd: [0, 2.95, .1], bk: [0, 2.7, -1.0],
      hip: [F(G.box(1.1, .8, .9)), both(s => F(G.cx(.44, .6, 12), s * .86, -.15, 0, FR1)), A(G.prof([[.35, .35], [.7, .1], [.6, -1.1], [.38, -1.3], [.3, -.3]], .7), 0, 0, 0, C.b), A(G.prof([[-.7, .35], [.65, .35], [.5, -2], [-.2, -2.5], [-.6, -1.9]], .16), 1.35, 0, 0, C.a, 0, 0, .1), A(G.prof([[-.55, .3], [.55, .3], [.4, -.9], [-.4, -.9]], .16), -1.3, 0, 0, C.a, 0, 0, -.1), A(G.prof([[-.35, .3], [-.75, .1], [-.9, -1.9], [-.6, -2.1]], 1.2), 0, 0, 0, C.a)],
      torso: [F(G.cyl(.42, .48, 1.4, 10), 0, .4), F(G.box(3, .32, .44), 0, 2.25, -.1), F(G.box(1.1, 1.8, .8), 0, 1.7, -.55), A(G.prof([[-.4, .9], [.8, 1], [1.05, 1.5], [.95, 2.2], [.5, 2.75], [-.7, 2.75], [-.85, 1.2]], 1.55, { ty: [.9, 2.6, .8, 1.06] })), A(G.prof([[.75, 1.05], [1.12, 1.5], [1.04, 1.9], [.7, 1.6]], .8), 0, 0, 0, C.b), N(3, .7, .7, .38, 2.2, .98, 0, C.a, -.2), both(s => F(G.cyl(.12, .12, 1, 8), s * .5, .7, -.6, STEEL, .3)), F(G.box(1.5, 1.9, .5), 0, 1.75, -1.05), [-2, -1, 0, 1, 2].map(i => F(G.box(.1, 1.7, .5, { c: .02 }), i * .28, 1.75, -1.4, FR1)), F(G.cyl(.3, .42, .6, 10), 0, .75, -1.2, FR1, .5)],
      head: [F(G.cyl(.3, .36, .4, 10), 0, -.02), A(G.prof([[-.75, .1], [-.75, .85], [-.3, 1.2], [.35, 1.12], [.62, .7], [.58, .1]], 1.3, { ty: [.1, 1.1, .82, 1] }), 0, 0, 0, C.b), F(G.cz(.5, .4, 16), -.24, .62, .62, FR0), E(G.cz(.37, .1, 16), -.24, .62, .82, 0x2b0d0b, .3), E(G.cz(.17, .12, 12), -.24, .62, .87, eye, 1.4), F(G.tor(.5, .06), -.24, .62, .8, STEEL), both(s => null), [0, 1, 2].map(i => E(G.cz(.08, .1, 8), .42, .86 - i * .24, .68, eye, .8)), both(s => A(G.prof([[-.3, .95], [.1, 1], [-.35, 1.75], [-.6, 1.6]], .14, { b: .03 }), s * .52, 0, 0, C.a, 0, 0, -s * .22)), F(G.cyl(.03, .05, 1.5, 6), .4, 1.7, -.5)],
      cape: true,
      pad: s => s > 0 ? [[F(G.box(.4, .26, .4), -.25, .3), A(G.prof([[-.7, -.1], [-.5, .6], [.4, .6], [.7, .05], [.4, -.5], [-.5, -.5]], .26), -.52, .1, 0, C.a, 0, 0, .1), F(G.cx(.28, .4, 10), -.75, .05, .1, FR1), F(G.box(.18, .22, 1.7, { c: .04 }), -.9, -.1, .9, FR1, .2), F(G.cx(.16, .3, 8), -.9, -.28, 1.7, STEEL)], 0, .1, 0] : [[F(G.box(.4, .26, .4), .25, .3)], 0, .1, 0],
      upper: s => [F(G.ball(.4, 1), 0, 0, 0, FR1), bone(.34, 1.75, .4), A(G.box(.62, .95, .66, { c: .1 }), 0, -.9, 0, C.b), hinge(.32, .66, -1.8)],
      fore: s => [bone(.32, 1.95, .36), A(G.prof([[-.42, -.15], [.36, -.12], [.46, -.6], [.32, -1.75], [-.34, -1.75], [-.46, -.7]], .62), 0, 0, 0, C.a), F(G.cyl(.24, .24, .22, 8), 0, -1.88), F(G.box(.46, .46, .5, { c: .1 }), 0, -2.12)],
      thigh: s => [bone(.42, 2.4, .5), A(G.prof([[.15, 0], [.55, -.25], [.52, -1.7], [.25, -2.05], [-.3, -1.95], [-.42, -.6]], .74), 0, 0, 0, C.a)],
      shin: s => [hinge(.38, .84), bone(.36, 2.4, .42), A(G.prof([[.2, .7], [.62, .25], [.6, -.5], [.3, -.3]], .56), 0, 0, 0, C.b), A(G.prof([[.24, -.5], [.52, -.7], [.42, -2.35], [-.1, -2.35], [-.4, -1.4], [-.3, -.4]], .72, { ty: [-2.3, -.6, .8, 1] }), 0, 0, 0, C.a), F(G.box(.16, 1.7, .2, { c: .03 }), s * -.48, -1.1, .1, FR1)],
      foot: s => [hinge(.26, .6), A(G.prof([[-.45, -.1], [-.2, .2], [.36, .22], [.8, -.2], [1.55, -.5], [1.6, -.62], [-.5, -.62]], .74, { tz: [.4, 1.6, 1, .6] }), 0, 0, 0, C.b), A(G.prof([[-.5, -.3], [-1.15, -.56], [-1.15, -.62], [-.5, -.62]], .4), 0, 0, 0, C.a)],
      pist: s => [['thigh', 'shin', [0, -1.1, -.32], [0, -.75, -.3], .09]],
      fl: [['torso', 0, .5, -1.4, .34, 4.4, .6], ['leg', 0, -2.2, -.4, .18, 2.2, .3]] };
  },
  /* ---- กาสร KW-60 : ปืนใหญ่ ไม่มีหัว เข่ากลับแบบรถขุด เท้ามีพลั่วกันแรงถอย เขาคือแขนวัดระยะ ---- */
  kasorn(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0xffc23d;
    return { L1: 2.3, L2: 2.5, fh: .85, lx: 1.75, sx: 2.5, sy: 1.6, ua: 1.55, fa: 1.9, rest: { t: .62, s: -1.18 }, hd: [0, 2.35, 1.35], bk: [0, 3.05, -.6],
      hip: [F(G.box(2.6, .9, 1.4, { c: .16 })), F(G.cyl(1.15, 1.2, .45, 16), 0, .6, 0, FR1), both(s => [F(G.cx(.72, .8, 14), s * 1.6, -.1, 0, FR1), A(G.cx(.82, .2, 14), s * 2.12, -.1, 0, C.b)]), A(G.prof([[.6, .4], [1, .2], [.9, -.6], [.6, -.7]], 1.4), 0, 0, 0, C.a), N(8, 1.1, .4, 0, -.15, 1.0, 0, HAZ)],
      torso: [F(G.cyl(.9, 1, .7, 14), 0, .2), F(G.box(4.4, .6, .8), 0, 1.6, 0), F(G.box(2, 2, 2), 0, 1.5, -.7), A(G.prof([[-1.6, .55], [1.3, .5], [2.35, 1.1], [2.5, 1.75], [1.7, 2.45], [.4, 2.85], [-1.5, 2.75], [-1.95, 1.6]], 2.7, { tz: [.6, 2.5, 1.04, .78] })), A(G.prof([[1.35, .55], [2.42, 1.12], [2.5, 1.42], [1.2, 1]], 1.7), 0, 0, 0, C.b), F(G.box(1.7, .34, .3), 0, 1.98, 2.12), E(G.box(1.3, .1, .1, { c: .03 }), 0, 1.98, 2.28, eye, 1.1), E(G.cz(.15, .1, 10), .45, 1.98, 2.3, eye, 1.2), both(s => [A(G.prof([[-1.4, .9], [1.2, .9], [1.7, 1.5], [1.1, 2.2], [-1.4, 2.3]], .4), s * 1.6, 0, 0, C.b, 0, s * .06), N(4, .9, .9, s * 1.82, 1.55, -.3, s * (Math.PI / 2 + .06), C.b)]), F(G.cx(1.25, 2.9, 16), 0, 1.4, -2.5, C.b), both(s => F(G.cx(1.32, .18, 16), s * 1.2, 1.4, -2.5, FR1)), F(G.hose([[1.5, 1.9, -2.3], [2.3, 2.6, -1.4], [1.4, 3, -.4]], .2), 0, 0, 0, FR0), F(G.box(1.6, .5, 1.2), 0, .5, -1.8), both(s => F(G.cyl(.34, .5, .7, 10), s * .85, .1, -1.9, FR1, .4))],
      head: [both(s => [F(G.cx(.3, .5, 10), s * .75, .15, -.3, FR1), A(G.horn([[s * .9, .15, -.3], [s * 2, .3, -.2], [s * 2.75, 1.1, .2], [s * 2.6, 2.1, .7]], .34, .07), 0, 0, 0, C.a), A(G.horn([[s * .98, .15, -.3], [s * 1.5, .2, -.28]], .4, .38), 0, 0, 0, C.b)]), F(G.box(1.5, .3, .5), 0, .15, -.3)],
      outr: true,
      pad: s => [[A(G.prof([[-.9, -.4], [-.8, .5], [.6, .62], [1, .1], [.8, -.5]], .4), -s * .5, .2, 0, C.a, 0, 0, s * .06), F(G.box(.5, .3, .5), -s * .15, .3)], 0, .05, 0],
      upper: s => [F(G.ball(.52, 1), 0, 0, 0, FR1), bone(.5, 1.5, .56), A(G.box(.92, .8, .95, { c: .14 }), 0, -.8, 0, C.b), hinge(.44, .96, -1.55)],
      fore: s => [bone(.48, 1.8, .5), A(G.prof([[-.6, -.15], [.55, -.15], [.7, -.6], [.6, -1.6], [-.55, -1.6], [-.7, -.7]], 1.02), 0, 0, 0, C.a), F(G.cyl(.34, .34, .24, 10), 0, -1.7), F(G.box(.62, .5, .64, { c: .12 }), 0, -1.95)],
      thigh: s => [bone(.8, 2.2, .85), A(G.prof([[-.2, .3], [.75, .1], [.8, -.9], [.45, -1.75], [-.6, -1.75], [-.95, -.8]], 1.3), 0, 0, 0, C.a), N(10, .7, .7, -s * .66, -.8, -.05, -s * Math.PI / 2, C.a)],
      shin: s => [hinge(.6, 1.4), bone(.6, 2.3, .66), A(G.prof([[-.5, .35], [-.85, -.1], [-.7, -1.4], [-.3, -2.15], [.35, -2.15], [.6, -1.3], [.45, -.3]], 1.05), 0, 0, 0, C.b)],
      foot: s => [hinge(.46, 1.05), F(G.box(1, .4, 1.2), 0, -.35), [-1, 0, 1].map(i => A(G.prof([[-.1, -.25], [.7, -.25], [1.9, -.66], [1.95, -.85], [-.1, -.85]], .62), i * .42, 0, 0, i ? C.a : C.b, 0, i * .38)), A(G.prof([[-.3, -.25], [-1.2, -.35], [-1.7, -.95], [-1.45, -.95], [-.9, -.7], [-.3, -.85]], 1.2), 0, 0, 0, FR1)],
      pist: s => [['thigh', 'shin', [s * .5, -.6, .55], [s * .5, -.9, .45], .16], ['thigh', 'shin', [-s * .5, -.6, .55], [-s * .5, -.9, .45], .16], ['shin', 'foot', [0, -1.2, -.6], [0, -.35, -.7], .12]],
      fl: [['torso', .85, -.25, -2.05, .46, 3.8, .45], ['torso', -.85, -.25, -2.05, .46, 3.8, .45]] };
  },
  /* ---- วานร SL-03 : ประชิด แขนยาวท่อนล่างใหญ่ ขาสั้น ศูนย์ถ่วงต่ำ หางถ่วงสมดุล ---- */
  wanorn(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0x8df2ff;
    return { L1: 1.75, L2: 1.8, fh: .62, lx: 1.12, sx: 2.55, sy: 2.45, ua: 2.15, fa: 2.7, hd: [0, 2.5, 1.0], bk: [0, 3.0, -1.0], lean: .16,
      hip: [F(G.box(1.5, .8, 1)), F(G.cyl(.72, .62, .5, 12), 0, .5, 0, FR1), both(s => F(G.cx(.54, .7, 12), s * 1.1, -.15, 0, FR1)), A(G.prof([[.35, .35], [.8, .15], [.75, -.7], [.42, -.9]], 1), 0, 0, 0, C.b), both(s => A(G.prof([[-.6, .3], [.6, .3], [.45, -.8], [-.45, -.8]], .24), s * 1.6, 0, 0, C.a, 0, 0, s * .2))],
      torso: [F(G.cyl(.5, .6, 1.3, 10), 0, .4), both(s => F(G.cyl(.18, .18, 1.3, 8), s * .5, .7, .25, STEEL, -.1, 0, -s * .3)), F(G.box(4.7, .6, .8), 0, 2.45, -.1), A(G.prof([[-.6, 1.25], [.8, 1.3], [1.35, 1.8], [1.3, 2.5], [.5, 3], [-.95, 3.05], [-1.2, 2]], 2.9, { ty: [1.3, 2.7, .62, 1.12] })), both(s => A(G.prof([[.4, 1.6], [1.36, 1.85], [1.36, 2.35], [.5, 2.75]], 1.1), s * .72, 0, .12, C.b, 0, s * .22)), F(G.box(.3, 1, .3), 0, 2, 1.35), E(G.box(.12, .7, .1, { c: .03 }), 0, 2, 1.52, eye, .8), N(5, .9, .9, 0, 2.2, -1.17, Math.PI, C.a), F(G.box(1.8, 1.1, .8), 0, 1.9, -1.3), both(s => [F(G.cyl(.34, .5, .8, 10), s * .6, 1.2, -1.65, FR1, .6), A(G.prof([[-1.9, 1.4], [-1.2, 1.3], [-1.1, 2.6], [-1.6, 2.6]], .66), s * .6, 0, 0, C.b)])],
      head: [F(G.cyl(.32, .4, .4, 10), 0, 0, -.1), A(G.prof([[-.62, .05], [-.6, .7], [-.1, .95], [.45, .8], [.6, .45], [.5, .05]], 1), 0, 0, 0, C.b), E(G.box(.86, .16, .12, { c: .05 }), 0, .5, .55, eye, 1), A(G.prof([[.35, .3], [.85, .2], [.8, -.15], [.3, -.1]], .7), 0, 0, 0, C.a), F(G.tor(.68, .08, 3.6), 0, .52, -.12, C.a, 0, 0, -.23), both(s => F(G.cx(.26, .16, 10), s * .56, .45, -.1, FR1))],
      tail: { n: 5, r: .34, at: [0, .1, -.6], l: .95, tip: 'weight' },
      pad: s => [[F(G.box(.7, .4, .5), -s * .1, .35), A(G.prof([[-.8, -.2], [-.65, .7], [.55, .75], [.85, .1], [.6, -.4]], .9), -s * .35, .25, 0, C.a, 0, 0, s * .12), A(G.prof([[-.5, .72], [.45, .75], [.2, 1.15], [-.3, 1.1]], .5), -s * .4, .25, 0, C.b)], 0, .1, 0],
      upper: s => [F(G.ball(.54, 1), 0, 0, 0, FR1), bone(.46, 2.1, .5), A(G.box(.8, 1.1, .85, { c: .14 }), 0, -1.05, 0, C.b), hinge(.5, 1.1, -2.15)],
      fore: s => [bone(.56, 2.5, .6), A(G.prof([[-.7, -.2], [.6, -.15], [1, -.8], [1.05, -1.9], [.7, -2.3], [-.7, -2.3], [-1, -1.3]], 1.36, { ty: [-2.3, -.3, 1.05, .74] }), 0, 0, 0, C.a), A(G.prof([[-.2, -.6], [.6, -.7], [.7, -1.9], [-.2, -2]], .2), -s * .76, 0, 0, C.b), F(G.cz(.26, 1.7, 10), 0, -1.2, -.9, FR1, Math.PI / 2), F(G.cyl(.2, .2, 1.1, 8), 0, -.7, -.95, STEEL), N(8, .9, .4, 0, -1.6, 1.07, 0, HAZ), F(G.box(.9, .62, .95, { c: .16 }), 0, -2.6)],
      thigh: s => [bone(.56, 1.7, .62), A(G.prof([[.1, .05], [.72, -.15], [.74, -1.1], [.4, -1.4], [-.4, -1.3], [-.6, -.5]], 1.08), 0, 0, 0, C.a)],
      shin: s => [hinge(.46, 1.1), bone(.5, 1.6, .56), A(G.prof([[.3, .4], [.72, .1], [.8, -.7], [.5, -1.6], [-.4, -1.6], [-.66, -.8], [-.3, 0]], 1.12, { ty: [-1.6, 0, 1.1, .9] }), 0, 0, 0, C.b)],
      foot: s => [hinge(.32, .8), A(G.prof([[-.6, -.1], [-.3, .22], [.42, .24], [.85, -.2], [.85, -.62], [-.7, -.62]], 1.1), 0, 0, 0, C.a), both(q => A(G.prof([[.8, -.2], [1.5, -.42], [1.55, -.62], [.8, -.62]], .46), q * .3, 0, 0, C.b, 0, q * .12)), A(G.prof([[-.2, -.1], [.6, -.3], [.6, -.62], [-.2, -.62]], .3), s * .72, 0, 0, C.b, 0, s * .5)],
      pist: s => [['thigh', 'shin', [0, -.7, -.42], [0, -.65, -.5], .13], ['arm', 'fore', [0, -1, .46], [0, -.9, .6], .14]],
      fl: [['torso', .6, .85, -1.95, .4, 4.8, .7], ['torso', -.6, .85, -1.95, .4, 4.8, .7], ['leg', 0, -1.5, -.62, .24, 2.2, .4]] };
  },
  /* ---- โหรา SL-21 : สงครามอิเล็กทรอนิกส์ ลอยด้วยแผ่นไอพ่น วงแหวนเรดาร์หลัง เสาเซนเซอร์สูง ---- */
  hora(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0x9db4ff;
    return { L1: 1.9, L2: 2.1, fh: .5, lx: .95, sx: 1.7, sy: 2.1, ua: 1.6, fa: 1.95, hov: 1.15, hd: [0, 2.65, .1], bk: [0, 1.6, -1.0],
      hip: [F(G.cyl(.75, .6, .8, 12)), both(s => F(G.cx(.36, .5, 10), s * .9, -.15, 0, FR1)), [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 + Math.PI / 6; return [F(G.box(.14, .2, .7), Math.sin(a) * .9, .1, Math.cos(a) * .9, FR1, 0, a), A(G.front([[-.52, .35], [.52, .35], [.78, -1.5], [.4, -2], [-.4, -2], [-.78, -1.5]], .15), Math.sin(a) * 1.35, .1, Math.cos(a) * 1.35, i % 2 ? C.b : C.a, -.26, a), E(G.front([[-.2, 0], [.2, 0], [.26, -.7], [-.26, -.7]], .04, .01), Math.sin(a) * 1.56, -.2, Math.cos(a) * 1.56, eye, .3, -.26, a)]; })],
      torso: [F(G.cyl(.4, .5, 1.3, 10), 0, .4), F(G.box(3, .3, .4), 0, 2.1, -.1), A(G.prof([[-.6, .9], [.6, .9], [1, 1.4], [.85, 2.2], [.4, 2.6], [-.6, 2.6], [-.9, 1.6]], 1.6, { ty: [.9, 2.5, .72, 1] })), A(G.front([[0, 1.1], [.42, 1.6], [.36, 2.2], [0, 2.45], [-.36, 2.2], [-.42, 1.6]], .16), 0, 0, .93, C.b, -.05), E(G.cz(.22, .1, 14), 0, 1.75, 1.03, eye, 1), both(s => [F(G.box(.3, .9, .5), s * .92, 1.6, -.1), [0, 1, 2].map(i => E(G.box(.05, .1, .34, { c: .02 }), s * 1.08, 1.35 + i * .25, -.1, eye, .5))]), N(6, .7, .7, .3, 2.25, -.86, Math.PI, C.a), F(G.box(.9, 1.5, .7), 0, 1.7, -1), F(G.cz(.36, .5, 12), 0, 1.9, -1.5, FR1)],
      ring: { r: 2.75, at: [0, 1.9, -1.8] },
      head: [F(G.cyl(.22, .3, .4, 8), 0, 0), A(G.prof([[-.4, .1], [-.42, 1.5], [-.1, 1.85], [.35, 1.6], [.46, .5], [.34, .1]], .66, { ty: [.1, 1.7, 1, .66] }), 0, 0, 0, C.b), [0, 1, 2].map(i => E(G.cz(.13 - i * .02, .1, 10), 0, .5 + i * .38, .5 - i * .04, eye, 1.2)), both(s => A(G.prof([[-.3, .5], [.2, .6], [.1, 1.3], [-.4, 1.5]], .1, { b: .02 }), s * .44, 0, 0, C.a, 0, 0, -s * .12)), F(G.cyl(.02, .04, 1.3, 6), 0, 2.3, -.2)],
      pad: s => [[F(G.box(.4, .2, .3), -s * .15, .25), A(G.prof([[-.6, -.1], [-.45, .5], [.45, .5], [.6, -.1], [0, -.5]], .22), -s * .42, .15, 0, C.b, 0, 0, s * .2), F(G.cyl(.02, .03, 1.2, 5), -s * .45, 1.1, -.2)], 0, .05, 0],
      upper: s => [F(G.ball(.34, 1), 0, 0, 0, FR1), bone(.28, 1.55, .32), A(G.box(.5, .8, .54, { c: .1 }), 0, -.8, 0, C.a), hinge(.28, .54, -1.6)],
      fore: s => [bone(.26, 1.8, .3), A(G.prof([[-.4, -.1], [.36, -.1], [.52, -.8], [.42, -1.65], [-.4, -1.65], [-.5, -.8]], .56), 0, 0, 0, C.b), F(G.cyl(.2, .2, .2, 8), 0, -1.76), F(G.box(.4, .42, .44, { c: .1 }), 0, -1.98)],
      thigh: s => [bone(.34, 1.85, .4), A(G.prof([[.1, 0], [.44, -.2], [.4, -1.3], [.1, -1.6], [-.34, -1.4], [-.4, -.4]], .58), 0, 0, 0, C.a)],
      shin: s => [hinge(.3, .62), bone(.28, 1.9, .32), A(G.prof([[.2, .2], [.46, -.2], [.3, -1.5], [.06, -2.1], [-.3, -1.4], [-.36, -.3]], .5), 0, 0, 0, C.b)],
      foot: s => [F(G.cyl(.3, .24, .3, 10), 0, 0, 0, FR1), A(G.prof([[-.6, .1], [.3, .1], [1.2, -.4], [.6, -.42], [-.7, -.3]], .4), 0, 0, 0, C.a), E(G.cyl(.22, .26, .1, 12), 0, -.2, 0, eye, .7)],
      pist: s => [], fl: [['torso', 0, .8, -1.4, .3, 4.4, .7], ['leg', 0, -2.3, 0, .26, 2.4, 0]] };
  },
  /* ---- ชาละวัน SL-12 : สะเทินน้ำ ตัวถังปิดผนึกโค้งมน หัวยื่นหน้าแบบเรือดำน้ำ ตาเป็นกล้องส่องผิวน้ำ หางมีปั๊มเจ็ต ---- */
  chalawan(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0xd8ff5a, sph = (rx, ry, rz) => { const g = G.ball(1, 2); g.scale(rx, ry, rz); g.computeVertexNormals(); return g; };
    return { L1: 1.8, L2: 1.85, fh: .75, lx: 1.45, sx: 2.35, sy: 1.75, ua: 1.6, fa: 1.95, hd: [0, 2.35, 1.1], bk: [0, 2.95, -.9], lean: .1,
      hip: [F(G.cyl(1, .9, .9, 14)), both(s => [F(G.cx(.6, .8, 14), s * 1.4, -.1, 0, FR1), A(sph(.5, .8, .85), s * 1.75, -.15, 0, C.a)]), A(sph(1.35, .85, 1.1), 0, -.05, 0, C.b)],
      torso: [F(G.cyl(.85, .95, .8, 14), 0, .25), F(G.box(4.2, .5, .7), 0, 1.75, 0), A(sph(1.75, 1.45, 1.75), 0, 1.6, .05, C.a), A(sph(1.35, 1.05, 1.4), 0, 1.25, .65, C.b), F(G.tor(1.62, .09), 0, 1.6, .05, FR0, Math.PI / 2), F(G.tor(1.5, .07, Math.PI), 0, 1.6, .05, FR0, 0, Math.PI / 2, 0), [0, 1, 2, 3].map(i => A(G.prof([[.3 - i * .62, 2.95 - i * i * .14], [-.05 - i * .62, 3.5 - i * i * .15], [-.42 - i * .62, 2.8 - i * i * .16]], .3, { b: .05 }), 0, 0, 0, C.c)), N(7, .8, .8, 0, 2.05, -1.67, Math.PI, C.a, .2), both(s => [F(G.cz(.42, 1, 12), s * 1.05, 1.1, -1.45, FR1), F(G.tor(.42, .08), s * 1.05, 1.1, -1.95, STEEL)])],
      head: [F(G.cyl(.7, .8, .5, 14), 0, -.1, -.3), A(G.prof([[-1, .1], [-.8, .75], [.1, .85], [.8, .6], [2.5, .42], [2.75, .2], [2.6, .02], [.6, -.02]], 1.5, { tz: [.3, 2.7, 1, .5] }), 0, 0, 0, C.a), A(G.prof([[-.4, -.05], [2.4, -.05], [2.2, -.3], [.6, -.5], [-.3, -.4]], 1.2, { tz: [.3, 2.4, 1, .5] }), 0, 0, 0, C.b), both(s => [A(sph(.3, .3, .42), s * .42, .92, .35, C.a), E(G.cz(.17, .12, 10), s * .42, .96, .74, eye, 1.2), F(G.cz(.08, .1, 8), s * .2, .5, 2.45)]), N(12, .9, .4, 0, .72, .9, 0, C.a, -1.25)],
      tail: { n: 6, r: .72, at: [0, .15, -.8], l: 1.0, tip: 'jet' },
      pad: s => [[A(sph(.72, .78, .85), -s * .35, .2, 0, C.b), F(G.tor(.7, .07), -s * .02, .1, 0, FR0, 0, Math.PI / 2)], 0, .05, 0],
      upper: s => [F(G.ball(.5, 1), 0, 0, 0, FR1), bone(.46, 1.5, .5), A(G.cyl(.5, .56, .85, 12), 0, -.85, 0, C.a), hinge(.42, .92, -1.6)],
      fore: s => [bone(.46, 1.8, .5), A(sph(.7, 1, .74), 0, -.95, 0, C.a), A(G.cyl(.56, .62, .3, 12), 0, -1.6, 0, C.b), F(G.cyl(.36, .36, .24, 12), 0, -1.75), F(G.box(.66, .5, .7, { c: .14 }), 0, -1.98)],
      thigh: s => [bone(.7, 1.75, .76), A(sph(.78, 1.05, .86), 0, -.8, .05, C.a)],
      shin: s => [hinge(.52, 1.2), bone(.6, 1.7, .66), A(G.cyl(.62, .86, 1.45, 12), 0, -.95, 0, C.b), A(sph(.5, .46, .4), 0, .02, .42, C.a), F(G.tor(.84, .06), 0, -1.62, 0, FR0, Math.PI / 2)],
      foot: s => [F(G.cyl(.5, .56, .4, 12), 0, 0, 0, FR1), A(G.front([[-.7, -.7], [-1.15, 1.7], [-.5, 1.35], [-.36, 2.1], [0, 1.6], [.36, 2.1], [.5, 1.35], [1.15, 1.7], [.7, -.7], [0, -1.1]], .3, .07), 0, -.58, 0, C.a, Math.PI / 2), A(G.prof([[-.6, -.1], [.6, -.05], [1.1, -.45], [-.8, -.45]], 1.1), 0, 0, 0, C.b)],
      pist: s => [['arm', 'fore', [0, -.6, -.5], [0, -.6, -.6], .11]],
      fl: [['torso', 1.05, 1.1, -2, .4, 4.6, 1.2], ['torso', -1.05, 1.1, -2, .4, 4.6, 1.2]] };
  },
  /* ---- สมิง : หุ่นเอซของศัตรู ไม่สมมาตร แขนซ้ายกรงเล็บ ลายพาดกลอน ---- */
  saming(k) {
    const { A, F, E, N, both, hinge, bone, C } = k, eye = 0xff3b1f;
    return { L1: 2.25, L2: 2.4, fh: .68, lx: 1.05, sx: 2.1, sy: 2.3, ua: 1.8, fa: 2.15, hd: [0, 2.85, .75], bk: [0, 2.8, -1.1], lean: .2,
      hip: [F(G.box(1.3, .8, 1)), both(s => [F(G.cx(.52, .7, 12), s * 1.05, -.15, 0, FR1), A(G.prof([[-1.3, .4], [.6, .4], [.85, 0], [.1, -1.3], [-.5, -1.1]], .22), s * 1.55, 0, 0, C.a, 0, 0, s * .2), N(15, 1.1, 1, s * 1.68, -.25, -.1, s * (Math.PI / 2), C.a)]), A(G.prof([[.3, .3], [.85, .1], [.6, -1.2], [.36, -.8]], .8), 0, 0, 0, C.b)],
      torso: [F(G.cyl(.46, .54, 1.2, 10), 0, .35), F(G.box(3.8, .4, .5), 0, 2.3, -.1), F(G.box(1.4, 1.8, .9), 0, 1.8, -.6), A(G.prof([[-.4, .85], [.9, 1], [1.9, 1.7], [1.7, 2.1], [.5, 2.9], [-1, 3], [-1.15, 1.4]], 2.1, { tz: [.4, 1.9, 1.08, .55] })), A(G.prof([[.95, 1.05], [1.95, 1.68], [1.4, 1.75], [.8, 1.4]], 1.5, { tz: [.8, 1.9, 1, .5] }), 0, 0, 0, C.b), both(s => N(15, 1.2, 1.2, s * 1.13, 2.1, -.2, s * Math.PI / 2, C.a)), both(s => [A(G.prof([[-2.6, 3.6], [-1, 2.2], [-.9, 1.4], [-1.8, 1.9]], .22), s * .9, 0, 0, C.a, 0, -s * .25), F(G.cyl(.36, .5, .8, 10), s * .55, 1, -1.6, FR1, .6)])],
      head: [F(G.cyl(.3, .36, .4, 10), 0, 0, -.1), A(G.prof([[-.8, .2], [-.6, .75], [.1, .9], [1.05, .5], [1.15, .2], [.4, .05]], .96, { tz: [.2, 1.1, 1, .6] }), 0, 0, 0, C.a), E(G.prof([[.3, .56], [.95, .44], [.95, .34], [.3, .4]], .98, { b: .01, tz: [.2, 1, 1, .66] }), 0, 0, 0, eye, 1.3), A(G.prof([[.2, .1], [1.1, .16], [.9, -.25], [.2, -.2]], .7, { tz: [.2, 1, 1, .6] }), 0, 0, 0, C.b), both(s => A(G.prof([[-.6, .7], [-.1, .8], [-.7, 1.35]], .16, { b: .03 }), s * .4, 0, 0, C.a, 0, 0, -s * .3))],
      pad: s => s > 0 ? [[F(G.box(.4, .26, .4), -.25, .3), A(G.prof([[-.9, -.3], [-.7, .6], [.6, .7], [1.2, .1], [.6, -.5]], .3), -.6, .15, 0, C.a, 0, 0, .15)], 0, .1, 0] : [[F(G.box(.6, .3, .5), .3, .4), A(G.prof([[-1.3, -.5], [-1.1, .9], [.2, 1.5], [1.3, .6], [1, -.7]], .5), .75, .2, 0, C.a, 0, 0, -.12), N(15, 1.5, 1.4, 1.03, .4, 0, Math.PI / 2, C.a), A(G.prof([[-.4, 1.1], [.5, 1.2], [.9, 2.2]], .2, { b: .04 }), .6, .2, 0, C.b)], 0, .1, 0],
      upper: s => [F(G.ball(.46, 1), 0, 0, 0, FR1), bone(.42, 1.75, .48), A(G.box(.8, .9, .82, { c: .12 }), 0, -.9, 0, C.b), hinge(.4, .84, -1.8)],
      fore: s => [bone(.4, 2, .44), A(G.prof([[-.5, -.15], [.42, -.12], [.7, -.8], [.5, -1.8], [-.5, -1.8], [-.7, -.7]], s < 0 ? 1.15 : .8), 0, 0, 0, C.a), F(G.box(.6, .5, .62, { c: .12 }), 0, -2.1)],
      thigh: s => [bone(.5, 2.2, .6), A(G.prof([[.15, .1], [.8, -.2], [.7, -1.5], [.3, -1.9], [-.35, -1.7], [-.6, -.6]], .96), 0, 0, 0, C.a)],
      shin: s => [hinge(.42, 1), bone(.42, 2.2, .5), A(G.prof([[.2, .7], [.85, .1], [.62, -1.2], [.36, -2.2], [-.2, -2.2], [-.8, -1.1], [-.4, -.1]], .9, { ty: [-2.2, 0, .8, 1] }), 0, 0, 0, C.b)],
      foot: s => [hinge(.3, .7), A(G.prof([[-.6, -.1], [-.3, .22], [.4, .24], [1, -.2], [1.7, -.56], [1.7, -.68], [-.7, -.68]], 1), 0, 0, 0, C.a)],
      pist: s => [['thigh', 'shin', [0, -1, -.4], [0, -.7, -.46], .11], ['arm', 'fore', [0, -.7, -.36], [0, -.7, -.4], .09]],
      fl: [['torso', .55, .65, -1.9, .4, 5.4, .75], ['torso', -.55, .65, -1.9, .4, 5.4, .75], ['leg', 0, -2, -.7, .22, 2.6, .35]] };
  },
};

/* ประกอบแบบแปลนเป็นหุ่นที่ขยับได้ */
function buildMech(frame, load, paint) {
  const C = frame === 'saming' ? { a: 0xc9691f, b: 0x23272a, c: 0x14171a } : PAINTS[paint] || PAINTS[0], mat = mechMat(), R = Rig(mat), S = {}, root = new THREE.Group(), kk = kit(C), P = PLAN[frame](kk), { A, F, E } = kk;
  const re = P.rest || { t: -.04, s: .08 }, ext = P.L1 * Math.cos(re.t) + P.L2 * Math.cos(re.t + re.s), hipY = P.fh + ext + .1 + (P.hov || 0), m = { root, mat, S, frame, P, fl: [], ph: 0, k: {}, pist: [], re, ext, hipY, arm: 0 };
  S.body = R.pt(null, 0, 0, 0, root); S.hip = R.pt(null, 0, hipY, 0, S.body); R.pt(P.hip, 0, 0, 0, S.hip); S.torso = R.pt(null, 0, .55, 0, S.hip); R.pt(P.torso, 0, 0, 0, S.torso);
  S.head = R.pt(P.head, ...P.hd, S.torso);
  if (P.mane) { const q = P.mane, L = [F(G.tor(q.r * .8, .07, 3.6), 0, 0, 0, FR1, 0, 0, -.23)]; for (let i = 0; i < q.n; i++) { const a = (i - (q.n - 1) / 2) * .39; L.push(F(G.box(.12, .4, .12, { c: .02 }), Math.sin(a) * q.r * .9, Math.cos(a) * q.r * .9, 0, FR1, 0, 0, -a), A(G.front([[-q.w / 2, 0], [q.w / 2, 0], [q.w * .42, q.h * .8], [0, q.h], [-q.w * .42, q.h * .8]], .12, .03), Math.sin(a) * q.r, Math.cos(a) * q.r, 0, i % 2 ? 0xb98a45 : 0x94703c, -.12, 0, -a)); } S.mane = R.pt(L, ...q.at, S.torso); }
  if (P.trunk) { S.trunk = []; let p = S.head; for (let i = 0; i < 5; i++) { const r = .36 - i * .035; p = R.pt([F(G.cyl(r * .92, r, .52, 10), 0, -.26, 0, i % 2 ? FR1 : FR0), i === 4 && F(G.cyl(.1, .1, .6, 8), 0, -.7), i === 4 && E(G.cyl(.05, .05, .1, 6), 0, -1.02, 0, 0xffb347, .8)], 0, i ? -.5 : .15, i ? 0 : .95, p); S.trunk.push(p); } }
  if (P.ring) { const q = P.ring, L = [F(G.tor(q.r, .13, 6.2832, 40), 0, 0, 0, FR1), F(G.tor(q.r * .72, .05, 6.2832, 32), 0, 0, 0, STEEL)]; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = Math.sin(a), y = Math.cos(a); L.push(A(G.front(i % 2 ? [[-.14, 0], [.14, 0], [.1, .45], [-.1, .45]] : [[-.24, 0], [.24, 0], [.3, .5], [0, .95], [-.3, .5]], .12, .03), x * q.r, y * q.r, 0, i % 2 ? C.b : C.a, 0, 0, -a)); if (i % 3 === 0) L.push(F(G.box(.07, q.r * .74, .1, { c: .02 }), x * q.r * .64, y * q.r * .64, 0, FR1, 0, 0, -a)); if (i % 2 === 0) L.push(E(G.ball(.12, 1), x * q.r, y * q.r, .16, 0x9db4ff, .9)); } S.ring = R.pt(L, ...q.at, S.torso); }
  if (P.wing) for (const s of [1, -1]) { const n = s > 0 ? 'R' : 'L', W0 = S['wing' + n] = R.pt([F(G.box(.2, .24, 1.2, { c: .05 }), -s * .1, .1, -.5, FR1, .3), F(G.cx(.26, .4, 10), -s * .1, 0, 0, FR1)], -s * .62, 1.95, -1.05, S.torso); for (let j = 0; j < 2; j++) { const Q = R.pt([F(G.cx(.24, .3, 10), 0, 0, 0, FR1), F(G.cyl(.3, .4, .8, 10), -s * .15, -.55, -.35, FR0, .5), A(G.prof([[.35, .35], [-.2, .55], [-1.5, .1], [-3.9 + j * .8, -1.5 + j * .5], [-3.6 + j * .8, -1.7 + j * .5], [-1.3, -.7], [-.2, -.5]], .24, { b: .05, tz: [-4, 0, .4, 1] }), -s * .3, 0, 0, j ? C.b : C.a), A(G.prof([[-1.7, .02], [-3.6 + j * .8, -1.5 + j * .5], [-3.2 + j * .8, -1.35 + j * .5], [-1.4, .28]], .06, { b: .01 }), -s * .46, 0, 0, C.b)], -s * .15, .2 - j * .55, -.95, W0); S['bl' + n + j] = Q; m.fl.push(Object.assign(R.flame(-s * .15, -.9, -.6, .28, 4.6 - j, .6, Q), { kd: 'back' })); } }
  if (P.cape) { S.cape = []; let p = S.torso; for (let i = 0; i < 4; i++) { p = R.pt([F(G.cx(.1, 1.1 - i * .05, 6), 0, 0, 0, FR1), A(G.front([[-.72, 0], [.72, 0], [.78, -1.25], [i === 3 ? 0 : .5, i === 3 ? -1.75 : -1.4], [-.78, -1.25]], .15, .04), 0, 0, .04, i % 2 ? C.b : C.a), i === 1 && A(G.decal(12, 1.2, .5), 0, -.75, .13, C.b)], i ? 0 : 1.95, i ? -1.2 : 2.55, i ? .02 : -.15, p); if (!i) p.rotation.y = 1.15; S.cape.push(p); } }
  if (P.tail) { const q = P.tail; S.tail = []; let p = S.hip; for (let i = 0; i < q.n; i++) { const r = q.r * (1 - i / q.n * .62), L = [F(G.cz(r * .7, q.l * .4, 10), 0, 0, 0, FR1), A(G.cz(r, q.l * .82, 10, r * .88), 0, 0, -q.l * .5, i % 2 ? C.b : C.a)]; if (q.tip === 'jet') L.push(A(G.prof([[-.1, r * .8], [-.5, r + .5], [-.8, r * .7]], .18, { b: .03 }), 0, 0, 0, C.c)); if (i === q.n - 1) L.push(q.tip === 'jet' ? [F(G.tor(.55, .12), 0, 0, -q.l - .1, C.b), F(G.cz(.24, .5, 10), 0, 0, -q.l), A(G.prof([[-.6, .3], [-1.6, 1.4], [-1.5, -1.4], [-.6, -.3]], .14, { b: .03 }), 0, 0, 0, C.a)] : [F(G.ball(.46, 1), 0, 0, -q.l - .1, C.b), F(G.tor(.5, .07), 0, 0, -q.l - .1, STEEL)]); p = R.pt(L, ...(i ? [0, 0, -q.l] : q.at), p); S.tail.push(p); } }
  if (P.outr) for (const s of [1, -1]) { const o = S['out' + (s > 0 ? 'R' : 'L')] = R.pt([F(G.cx(.3, .5, 10), 0, 0, 0, FR1), F(G.box(.4, 3.2, .5), 0, -1.6, 0), A(G.box(.55, 1.4, .66, { c: .1 }), 0, -1.1, 0, C.a), F(G.box(1.1, .3, 1.3), 0, -3.25, 0, FR1)], -s * 1.75, .9, -1.6, S.torso); o.rotation.x = 2.75; }
  for (const s of [1, -1]) {
    const n = s > 0 ? 'R' : 'L', U = S['arm' + n] = R.pt(P.upper(s), -s * P.sx, P.sy, 0, S.torso), pd = P.pad(s); S['pad' + n] = R.pt(pd[0], -s * P.sx + pd[1], P.sy + pd[2], pd[3], S.torso);
    const Fo = S['fore' + n] = R.pt(P.fore(s), 0, -P.ua, 0, U), wk = s > 0 ? load.R : load.L, gg = gunGeo(wk, C), H2 = S['gun' + n] = R.pt(gg.g, 0, -P.fa, 0, Fo); S['tip' + n] = R.at(0, -gg.tip, 0, H2);
    if (WEAPONS[wk].type === 'melee' && !WEAPONS[wk].solid) { const sp = wk === 'spear', l = sp ? 3.2 : 7.6, bl = new THREE.Mesh(new THREE.CylinderGeometry(sp ? .42 : .28, sp ? .02 : .16, l, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(WEAPONS[wk].col).convertSRGBToLinear().multiplyScalar(2.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), co = new THREE.Mesh(new THREE.CylinderGeometry(.12, .05, l, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.2) })); bl.add(co); bl.layers.set(1); co.layers.set(1); H2.add(bl); S.blade = bl; m.bl = [gg.tip, l]; S.bladeEnd = R.at(0, -l / 2, 0, bl); S.bladeBase = R.at(0, l / 2, 0, bl); }
    else if (WEAPONS[wk].type === 'melee') { S.bladeBase = R.at(0, -gg.tip * .5, 0, H2); S.bladeEnd = R.at(0, -gg.tip - 1.4, 0, H2); }
    const T = S['thigh' + n] = R.pt(P.thigh(s), -s * P.lx, -.1, 0, S.hip), Sh = S['shin' + n] = R.pt(P.shin(s), 0, -P.L1, 0, T); S['foot' + n] = R.pt(P.foot(s), 0, -P.L2, 0, Sh);
    for (const [a, b, pa, pb, r] of P.pist(s)) { const pr = S[a + n], ch = S[b + n], c1 = new THREE.Mesh(PISG[0], PISM[0]), c2 = new THREE.Mesh(PISG[0], PISM[1]); pr.add(c1, c2); m.pist.push({ c1, c2, ch, a: new V3(...pa), b: new V3(...pb), r }); }
  }
  const bg = backGeo(load.B, C); S.back = R.pt(bg[0], ...P.bk, S.torso); S.tipB = R.at(...bg[1], S.back); if (load.B === 'missile') { S.back.scale.setScalar(.8); S.back.position.y -= .15; }
  for (const [w, x, y, z, r, l, rx] of P.fl) { if (w === 'leg') for (const n of ['R', 'L']) m.fl.push(Object.assign(R.flame(x, y, z, r, l, rx, S['shin' + n]), { kd: 'leg' })); else m.fl.push(Object.assign(R.flame(x, y, z, r, l, rx, S[w]), { kd: 'back' })); }
  root.scale.setScalar(FRAMES[frame].sc || 1); return m;
}
const _pb = new V3(), _pd = new V3(), _pz = new V3(0, 0, 1);
function pistons(m) { for (const p of m.pist) { p.ch.updateMatrix(); _pb.copy(p.b).applyMatrix4(p.ch.matrix); _pd.subVectors(_pb, p.a); const l = _pd.length() || .01; _pd.multiplyScalar(1 / l); p.c1.position.copy(p.a); p.c1.quaternion.setFromUnitVectors(_pz, _pd); p.c1.scale.set(p.r, p.r, l * .58); p.c2.position.copy(p.a); p.c2.quaternion.copy(p.c1.quaternion); p.c2.scale.set(p.r * .55, p.r * .55, l); } }

/* ============================================================
   ท่าทาง: คำนวณจากความเร็วและสถานะจริง ใช้ได้กับทุกสัดส่วน
   ============================================================ */
function poseMech(m, u, dt) {
  const S = m.S, k = m.k, P = m.P, D = (n, v, s = 12) => (k[n] = damp(k[n] === undefined ? v : k[n], v, s, dt)), kn = m.re.s < 0 ? -1 : 1, hov = P.hov || 0;
  const sy = Math.sin(u.yaw), cy = Math.cos(u.yaw), vf = u.vel.x * sy + u.vel.z * cy, vs = u.vel.x * cy - u.vel.z * sy, sp = Math.hypot(vf, vs), air = !u.ground;
  m.root.position.copy(u.pos); m.root.rotation.y = u.yaw;
  const slide = !air && (sp > 19 || hov && sp > 3), walk = !air && sp > 1.5 && !slide; m.ph += dt * (walk ? sp * .42 : slide ? 1.5 : 0); const p = m.ph;
  if (walk) { const st = Math.sin(p) > 0; if (st !== m.st) { m.st = st; if (u.onStep) u.onStep(); } }
  let tL = 0, tR = 0, sL = 0, sR = 0, bob = 0, lx = 0, lz = 0; /* ส่วนต่างจากท่ายืน: t=ต้นขา s=งอเข่า(บวกเสมอ) */
  if (walk) { const a = clamp(sp / 16, .3, 1), dr = vf < -2 ? -1 : 1; tR = -Math.sin(p) * .55 * a * dr; tL = Math.sin(p) * .55 * a * dr; sR = Math.max(0, Math.cos(p)) * .8 * a; sL = Math.max(0, -Math.cos(p)) * .8 * a; tR -= sR * .4 * kn; tL -= sL * .4 * kn; bob = -Math.abs(Math.sin(p)) * .16; }
  else if (slide) { if (hov) { tR = .3; tL = .45; sR = .25; sL = .4; } else { tR = -.62 * kn; sR = .95; tL = .12; sL = .7; bob = Math.sin(p * 4) * .05; } }
  else if (air) { const up = clamp(u.vel.y / 20, -1, 1); tR = -.3 * kn - up * .12; sR = .62 + up * .18; tL = .14; sL = .42 + up * .28; }
  if (u.ab) { tR = .4; sR = .4; tL = .62; sL = .25; }
  lx = clamp(vf / 75, -.4, .62); lz = clamp(-vs / 85, -.42, .42); if (walk) { lx *= .5; lz *= .4; }
  if (u.landT > 0) { tR = -.8 * kn; sR = 1.4; tL = -.6 * kn; sL = 1.2; lx += .16; }
  if (u.stagT > 0) { lx = -.2 + Math.sin(W.time * 26) * .04; tR = -.45 * kn; sR = .9; tL = .1; sL = .8; }
  if (u.siege) { tR = -.35 * kn; tL = -.35 * kn; sR = .7; sL = .7; lx = -.05; }
  const dn = u.downT > 0; S.body.rotation.x = D('dn', dn ? -1.45 : 0, dn ? 9 : 7); S.body.position.y = D('dny', dn ? 1.4 : 0, 9); if (dn) { tR = -.3; tL = .1; sR = .5; sL = .3; }
  D('tR', m.re.t + tR, 14); D('tL', m.re.t + tL, 14); D('sR', m.re.s + sR * kn, 14); D('sL', m.re.s + sL * kn, 14);
  S.thighR.rotation.x = k.tR; S.thighL.rotation.x = k.tL; S.shinR.rotation.x = k.sR; S.shinL.rotation.x = k.sL; const fx = air || u.ab ? .55 : 0, fk = P.fh > 1.2 ? .8 : 1; S.footR.rotation.x = lerp(-(k.tR + k.sR) * fk, .3, fx) + (P.fh > 1.2 && fx ? .4 : 0); S.footL.rotation.x = lerp(-(k.tL + k.sL) * fk, .3, fx) + (P.fh > 1.2 && fx ? .4 : 0);
  S.thighR.rotation.z = D('zR', (slide ? -.16 : -.05) - (u.siege ? .2 : 0)); S.thighL.rotation.z = D('zL', (slide ? .16 : .05) + (u.siege ? .2 : 0));
  const eR = P.L1 * Math.cos(k.tR) + P.L2 * Math.cos(k.tR + k.sR), eL = P.L1 * Math.cos(k.tL) + P.L2 * Math.cos(k.tL + k.sL); S.hip.position.y = D('hy', (air || hov ? m.hipY + (hov ? Math.sin(W.time * 1.8 + (u.seed || 0)) * .12 : 0) : P.fh + Math.max(eR, eL) + .1) + bob + (dn ? -2 : 0), 16);
  const tw = sp > 4 && !u.ab ? clamp(Math.atan2(vs, Math.abs(vf) + 6) * (vf < -2 ? -1 : 1), -.8, .8) : 0; S.hip.rotation.y = D('tw', tw, 8); S.hip.rotation.x = D('lx', lx, 8); S.hip.rotation.z = D('lz', lz, 8);
  S.torso.rotation.y = -k.tw * .9 + (u.swing > 0 ? u.twist || 0 : 0); S.torso.rotation.x = D('px', (P.lean || 0) - u.pitch * .35 - k.lx * .45, 12); S.head.rotation.x = -u.pitch * .4 - k.lx * .3 - (P.lean || 0) * .8;
  /* แขน */
  const act = u.fireHot > 0; m.arm = damp(m.arm, act && u.stagT <= 0 ? 1 : .35, act ? 22 : 4, dt); const rR = u.recR || 0, rL = u.recL || 0; u.recR = damp(rR, 0, 13, dt); u.recL = damp(rL, 0, 13, dt);
  const aim = m.arm, base = -k.lx - S.torso.rotation.x, sc = u.scope ? 1 : 0;
  S.armR.rotation.x = lerp(.1, -.55 - u.pitch + base, aim) + rR * .5; S.foreR.rotation.x = lerp(-.95, -1.02, aim) + rR * .25; S.armR.rotation.z = -.1; S.armR.rotation.y = lerp(0, .06, aim);
  const lt = u.wl ? u.wl.type : 'gun', wk = u.wlk;
  if (u.swing > 0) {
    const s = 1 - u.swing / u.swingT, w0 = wk === 'hammer' ? .42 : .28, e = s < w0 ? s / w0 : 1, f = s < w0 ? 0 : clamp((s - w0) / .26, 0, 1), c = u.combo % 3;
    const K = wk === 'spear' ? [[.6, -1.9, 0, .7], [-1.55, 0, .1, -.6]] : wk === 'hammer' ? [[-3.3, -.4, .2, .35], [-.35, -.1, 0, -.3]] : [[[-2.7, -.5, 1.1, .8], [-.5, -.1, -.5, -.9]], [[-1.2, -.6, -1, -.9], [-1.35, 0, 1.2, .9]], [[-3.2, -.3, .1, .2], [-.1, -.05, 0, -.25]]][c];
    const g = i => lerp(lerp([-.5, -1, 0, 0][i], K[0][i], e), K[1][i], f * f * (3 - 2 * f)); S.armL.rotation.set(g(0), 0, g(2)); S.foreL.rotation.x = g(1); u.twist = g(3);
  } else if (lt === 'shield') { const bl = D('bl', u.block ? 1 : 0, 20); S.armL.rotation.set(lerp(-.1, -1.15, bl), lerp(0, -.75, bl), .12); S.foreL.rotation.x = lerp(-.4, -1.1, bl); }
  else if (sc) { S.armL.rotation.set(-1.15 - u.pitch + base, -.55, .1); S.foreL.rotation.x = -.7; }
  else if (lt === 'melee') { S.armL.rotation.set(damp(S.armL.rotation.x, u.ab ? .7 : wk === 'hammer' ? .15 : -.15, 10, dt), 0, damp(S.armL.rotation.z, wk === 'hammer' ? .42 : .3, 10, dt)); S.foreL.rotation.x = damp(S.foreL.rotation.x, wk === 'hammer' ? -.75 : -.8, 10, dt); }
  else { S.armL.rotation.x = lerp(.1, -.55 - u.pitch + base, aim) + rL * .5; S.foreL.rotation.x = lerp(-.95, -1.02, aim) + rL * .25; S.armL.rotation.z = .1; }
  for (const n of ['R', 'L']) { const a = S['arm' + n].rotation, q = S['pad' + n].rotation; q.x = clamp(a.x, -2.6, 1) * .3; q.z = a.z * .5 + (n === 'R' ? -1 : 1) * Math.max(0, -a.x - 1.4) * .22; } /* เกราะไหล่หมุนหลบแขน */
  if (S.blade) { const on = u.swing > 0 || u.ab || (u.fireHot > 0 && lt === 'melee'); k.bl2 = damp(k.bl2 || 0, on ? 1 : (wk === 'spear' ? .35 : .1), 16, dt); S.blade.scale.setScalar(k.bl2); S.blade.position.y = -m.bl[0] - m.bl[1] / 2 * k.bl2; }
  /* ชิ้นส่วนเฉพาะตัว */
  if (S.wingR) { const o = D('wg', u.ab ? 1 : air || slide ? .8 : .42, 9), th = clamp(vs / 60, -.6, .6); for (const [n, s] of [['R', 1], ['L', -1]]) { S['wing' + n].rotation.set(0, s * (.3 + o * .4), -s * o * .62); S['bl' + n + 0].rotation.set(lerp(.55, -.12, o) + clamp(vf / 160, -.3, .3), th * .5, -s * o * .3); S['bl' + n + 1].rotation.set(lerp(.8, .3, o), th * .5, s * o * .12); } }
  if (S.tail) { const t = W.time * 2.1 + (u.seed || 0); S.tail.forEach((q, i) => { const cr = P.tail.tip === 'jet'; q.rotation.y = damp(q.rotation.y, Math.sin(t - i * .55) * .13 + clamp(vs / 90, -.3, .3) * .5, 9, dt); q.rotation.x = damp(q.rotation.x, (cr ? (i ? -.02 : -.32) : (i ? .24 : -.55)) + clamp(vf / 90, -.3, .4) * .22 * (cr ? 1 : -1), 9, dt); }); }
  if (S.cape) S.cape.forEach((q, i) => { q.rotation.x = damp(q.rotation.x, (i ? .03 : .16) + clamp(sp / 60, 0, 1) * .3 + Math.sin(W.time * 3 - i) * .03, 7, dt); });
  if (S.ring) { S.ring.rotation.z += dt * (u.skCd > 12 ? 4 : .25); S.ring.scale.setScalar(1); }
  if (S.trunk) S.trunk.forEach((q, i) => { q.rotation.x = damp(q.rotation.x, (i ? .1 : -.75) + Math.sin(W.time * 1.4 - i * .6) * .04 - clamp(vf / 90, -.2, .3) * .3, 8, dt); });
  if (S.outR) { const o = D('ou', u.siege ? 1 : 0, 9); S.outR.rotation.x = S.outL.rotation.x = lerp(2.75, .62, o); S.outR.rotation.z = -o * .35; S.outL.rotation.z = o * .35; }
  if (S.mane) S.mane.rotation.x = D('mn', u.odT > 0 ? -.35 : -.05, 6);
  pistons(m);
  /* ไอพ่น */
  const pw = u.ab ? 1.75 : u.qbT > 0 ? 1.6 : air ? (u.vel.y > 2 ? 1.15 : .4) : slide ? .75 : hov ? .3 : 0, od = u.odT > 0 ? 1.35 : 1;
  for (const f of m.fl) { const v = (f.kd === 'leg' ? pw * .75 + (hov ? .3 : 0) : pw) * od * (.85 + Math.random() * .3), s = f.scale; s.y = Math.max(.01, damp(s.y, v, 22, dt)); s.x = s.z = Math.max(.01, Math.min(1, s.y * 1.4)); f.visible = s.y > .04; }
  m.mat.u.uFlash.value = u.flash > 0 ? u.flash * .4 : 0; m.mat.u.uGlow.value = u.stagT > 0 ? .25 + .3 * (Math.sin(W.time * 40) > 0) : u.odT > 0 ? 2.2 + Math.sin(W.time * 18) * .5 : 1; if (u.invT > 0 && u.downT <= 0) m.mat.u.uFlash.value = Math.max(m.mat.u.uFlash.value, .08 + .08 * Math.sin(W.time * 22));
  const fade = u.veilT > 0 ? (u.seeVeil ? .42 : .1) : 1; m.mat.u.uFade.value = fade; const hide = fade < .99 || m.mat.u.uStrip.value > .5 || m.mat.u.uFit.value > .001; if (m.fd !== hide) { m.fd = hide; m.root.traverse(o => { if (o.userData.ink) o.visible = !hide; }); }
}
