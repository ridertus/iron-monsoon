/* ============================================================
   world.js : ตัวเรนเดอร์ ท้องฟ้า น้ำ ฝน และกรุงเทพจมน้ำ
   เมืองสร้างจาก seed เดียวกันทุกเครื่อง จึงเล่นออนไลน์แล้วแมพตรงกัน
   ============================================================ */
const V3 = THREE.Vector3;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrapA = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- เครื่องมือปั้นรูปทรง ---------- */
const G = {
  /* กล่องลบมุม ปรับหัวเรียวได้ : ชิ้นส่วนหลักของหุ่นทุกตัว */
  box(w, h, d, o = {}) {
    const c = o.c === undefined ? Math.min(w, h, d) * .16 : o.c, tx = o.tx === undefined ? 1 : o.tx, tz = o.tz === undefined ? 1 : o.tz, sx = o.sx || 0, sz = o.sz || 0;
    const ring = (y, inset, kx, kz, ox, oz) => {
      const X = w / 2 * kx - inset, Z = d / 2 * kz - inset, q = Math.min(c, X * .9, Z * .9);
      return [[X, Z - q], [X - q, Z], [-X + q, Z], [-X, Z - q], [-X, -Z + q], [-X + q, -Z], [X - q, -Z], [X, -Z + q]].map(p => [p[0] + ox, y, p[1] + oz]);
    };
    const t = y => (y + h / 2) / h, L = y => [lerp(1, tx, t(y)), lerp(1, tz, t(y)), sx * t(y), sz * t(y)];
    const R = [ring(-h / 2, c, ...L(-h / 2)), ring(-h / 2 + c, 0, ...L(-h / 2 + c)), ring(h / 2 - c, 0, ...L(h / 2 - c)), ring(h / 2, c, ...L(h / 2))];
    const P = [], tri = (a, b, e) => P.push(...a, ...b, ...e);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; tri(R[i][j], R[i + 1][j], R[i][k]); tri(R[i][k], R[i + 1][j], R[i + 1][k]); }
    for (let j = 1; j < 7; j++) { tri(R[3][0], R[3][j + 1], R[3][j]); tri(R[0][0], R[0][j], R[0][j + 1]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    G.fixWinding(g); g.computeVertexNormals(); return g;
  },
  fixWinding(g) { /* ทำให้ทุกหน้าหันออกจากแกนกลาง */
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 9) {
      const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (p[i] + p[i + 3] + p[i + 6]) / 3, my = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, mz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
      if (nx * mx + ny * my + nz * mz < 0) for (let k = 0; k < 3; k++) { const q = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = q; }
    }
  },
  cyl(r1, r2, h, n = 10) { const g = new THREE.CylinderGeometry(r1, r2, h, n).toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; },
  cone(r, h, n = 6) { return G.cyl(0.001, r, h, n); },
  ball(r, n = 1) { const g = new THREE.IcosahedronGeometry(r, n); g.deleteAttribute('uv'); return g; },
  /* แผ่นแบนรูปอิสระ (ปีก แผงคอ ครีบ) */
  plate(pts, th) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); let g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; },
  put(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)); m.setPosition(x, y, z); g.applyMatrix4(m); return g; },
  paint(g, col, glow = 0) {
    const n = g.attributes.position.count, c = new THREE.Color(col).convertSRGBToLinear(), a = new Float32Array(n * 3), e = new Float32Array(n);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; e[i] = glow; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('glow', new THREE.BufferAttribute(e, 1)); return g;
  },
  merge(list) {
    const out = new THREE.BufferGeometry(), names = Object.keys(list[0].attributes);
    for (const n of names) {
      const sz = list[0].attributes[n].itemSize; let len = 0; for (const g of list) len += g.attributes[n].array.length;
      const a = new Float32Array(len); let o = 0; for (const g of list) { a.set(g.attributes[n].array, o); o += g.attributes[n].array.length; }
      out.setAttribute(n, new THREE.BufferAttribute(a, sz));
    }
    return out;
  },
};

/* ---------- บรรยากาศ: ทุกแมพใช้เชดเดอร์ชุดเดียว เปลี่ยนแค่ค่าในตัวแปร ENV ---------- */
const ENV = {}; for (const k of ['eSun', 'eSunC', 'eFog', 'eZen', 'eMid', 'eSea', 'eMisc']) ENV[k] = new Float32Array(3); /* eMisc = [หมอก, ดาว, เมฆ] */
const envU = () => { const o = {}; for (const k in ENV) o[k] = { value: ENV[k] }; return o; };
for (const k in THREE.ShaderLib) if (THREE.ShaderLib[k].uniforms && THREE.ShaderLib[k].uniforms.fogDensity) Object.assign(THREE.ShaderLib[k].uniforms, envU());
const HAZE = `
uniform vec3 eSun,eSunC,eFog,eZen,eMid,eSea,eMisc;
vec3 hazeCol(vec3 dir){ float s=max(dot(dir,eSun),0.); vec3 c=mix(eFog,eSunC*.86,pow(s,4.)*.55); return c+eSunC*pow(s,36.)*.4; }`;
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogW = mvPosition.xyz * mat3(viewMatrix);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vFogW; ${HAZE}\n#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 float fD=length(vFogW); float fH=cameraPosition.y+vFogW.y; float fF=1.-exp(-pow(fD*eMisc.x,1.4)*(1.+.7*exp(-max(fH,0.)*.05)));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeCol(vFogW/max(fD,.001))+fogColor*0.,clamp(fF,0.,1.));
#endif`;

const W = {
  time: 0, boxes: [], blds: [], beacons: [], flash: 0, seed: 7331, base: 0, grp: null, map: null,
  q: { refl: true, bloom: true, shadow: true, px: 1.5, rain: 1 },

  init(canvas) {
    const r = W.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.outputEncoding = THREE.LinearEncoding; r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    const s = W.scene = new THREE.Scene(); s.fog = new THREE.FogExp2(0xffffff, .0034);
    W.cam = new THREE.PerspectiveCamera(62, 1, .4, 2600); W.cam.layers.enable(1);
    W.sunL = new THREE.DirectionalLight(new THREE.Color(1, .66, .4), 1.85); W.sunL.castShadow = true;
    const sc = W.sunL.shadow; sc.mapSize.set(2048, 2048); sc.camera.left = sc.camera.bottom = -85; sc.camera.right = sc.camera.top = 85; sc.camera.near = 10; sc.camera.far = 420; sc.bias = -.0006; sc.normalBias = .35;
    s.add(W.sunL, W.sunL.target);
    W.fill = new THREE.DirectionalLight(new THREE.Color(.55, .74, .78), .85); W.fill.position.set(60, 90, 120); s.add(W.fill);
    W.hemi = new THREE.HemisphereLight(new THREE.Color(.5, .62, .62), new THREE.Color(.16, .17, .13), .8); s.add(W.hemi);
    W.sky(); W.water(); W.rain(); W.signs(); W.post(); W.resize(); W.load('bkk');
  },

  sky() {
    W.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, fl: { value: 0 }, ...envU() },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform float t,fl; ${HAZE}
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
      void main(){ vec3 r=normalize(d); float y=max(r.y,0.); float s=max(dot(r,eSun),0.); vec3 c;
        if(eMisc.y>1.5){ /* อวกาศ: ดาว ดาวเคราะห์ และขอบบรรยากาศ */
          c=eZen; vec3 q=abs(r); vec2 g=q.x>q.y&&q.x>q.z?r.yz/q.x+3.*sign(r.x):q.y>q.z?r.xz/q.y+7.*sign(r.y):r.xy/q.z+13.*sign(r.z); vec2 k=g*70.; float st=h(floor(k)); float l=length(fract(k)-.5); c+=vec3(.8,.9,1.)*smoothstep(.985,1.,st)*smoothstep(.32,.0,l)*(1.4+sin(t*3.+st*90.)*.5); c+=mix(vec3(.1,.05,.16),vec3(.03,.12,.17),fb(g*1.6))*pow(fb(g*2.2+4.),3.)*1.3;
          vec3 P=normalize(vec3(.25,-.72,-.64)); float R=.82, b=dot(r,P), D=b*b-1.+R*R; if(b>0.&&D>0.){ float tt=b-sqrt(D); vec3 N=(r*tt-P)/R; float li=max(dot(N,eSun),0.); vec2 u=vec2(atan(N.z,N.x)*2.4,N.y*3.6); float la=smoothstep(.48,.6,fb(u*1.3+3.)), cl=smoothstep(.5,.75,fb(u*2.6+vec2(t*.008,1.)));
            vec3 pc=mix(vec3(.02,.09,.17),vec3(.12,.17,.07),la); pc=mix(pc,vec3(.75,.8,.82),cl*.85); float rim=pow(1.-max(dot(N,-r),0.),3.); c=pc*(li*1.35+.012)+vec3(.2,.55,.9)*rim*(li*1.5+.06); vec2 z=u*14.; c+=vec3(1.,.62,.25)*la*(1.-cl)*smoothstep(.12,0.,li)*step(.86,h(floor(z)))*.35; } else { float ed=acos(clamp(b,-1.,1.))-asin(R); c+=vec3(.2,.5,.85)*exp(-max(ed,0.)*26.)*max(dot(normalize(r-P*b),eSun)+.35,0.)*.7; }
          c+=eSunC*(smoothstep(.9993,.9996,s)*7.+pow(s,420.)*1.3+pow(s,30.)*.09);
        } else {
        c=mix(hazeCol(normalize(vec3(r.x,max(r.y,0.)*.6,r.z))),eMid,smoothstep(0.,.3,y)); c=mix(c,eZen,smoothstep(.18,.85,y));
        if(eMisc.y>.01){ vec2 k=r.xz/(y+.3)*90.; float st=h(floor(k)); c+=vec3(.8,.85,1.)*smoothstep(.988,1.,st)*smoothstep(.35,0.,length(fract(k)-.5))*eMisc.y*smoothstep(.05,.4,y); }
        vec2 u=r.xz/(y+.16); float c1=fb(u*.9+vec2(t*.012,0.)), c2=fb(u*2.1-vec2(0.,t*.02)+c1*1.4);
        float cl=smoothstep(.38,.78,c1*.65+c2*.45)*eMisc.z; vec3 dark=eZen*.75, lit=mix(eFog*1.25,eSunC*1.25,pow(s,3.)*.95);
        vec3 cc=mix(lit,dark,smoothstep(.45,.85,c2)); c=mix(c,cc,cl*smoothstep(.02,.2,y)*.9);
        float disc=smoothstep(.9975,.9988,s); c+=eSunC*(disc*2.6*(1.-cl*.7)+pow(s,90.)*.5);
        c+=vec3(.6,.72,.8)*fl*(cl*.9+.15)*smoothstep(.75,.2,abs(fb(u*.5+9.)-.5)*2.); }
        gl_FragColor=vec4(c,1.); }` });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), W.skyMat); m.frustumCulled = false; m.renderOrder = -10; W.scene.add(m);
  },

  water() {
    W.rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType });
    W.mcam = new THREE.PerspectiveCamera(); W.tm = new THREE.Matrix4();
    W.waterMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, tm: { value: W.tm }, map: { value: W.rt.texture }, refl: { value: 1 }, fl: { value: 0 }, ...envU() },
      vertexShader: 'uniform mat4 tm; varying vec4 q; varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; q=tm*p; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `uniform float t,refl,fl; uniform sampler2D map; varying vec4 q; varying vec3 w; ${HAZE}
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} vec2 h2(vec2 p){return vec2(h(p),h(p+17.3));}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float wv(vec2 p){return n(p*.16+vec2(t*.35,t*.1))*.9+n(p*.42-vec2(t*.3,t*.52))*.5+n(p*1.1+vec2(-t*.7,t*.6))*.22;}
      vec2 drop(vec2 p){ vec2 o=vec2(0.); for(int k=0;k<2;k++){ vec2 s=p*(.55+.35*float(k))+float(k)*5.7; vec2 i=floor(s); vec2 r=h2(i); float a=fract(t*1.1+r.x*7.); vec2 c=fract(s)-.25-.5*r; float l=length(c); float g=sin((l-a*.45)*42.)*smoothstep(.09,.0,abs(l-a*.45))*(1.-a); o+=c/max(l,.01)*g; } return o; }
      void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; float e=.35; float a=wv(w.xz);
        vec2 g=vec2(wv(w.xz+vec2(e,0.))-a,wv(w.xz+vec2(0.,e))-a)/e; float near=smoothstep(75.,10.,D); g*=mix(.35,1.,smoothstep(260.,20.,D)); g+=drop(w.xz)*near*.55;
        vec3 N=normalize(vec3(-g.x*.55,1.,-g.y*.55)); float F=.05+.95*pow(1.-max(dot(V,N),0.),3.6);
        vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 sk=mix(hazeCol(normalize(vec3(R.x,R.y*.5,R.z))),eMid*.8,smoothstep(.0,.55,R.y));
        vec2 uv=q.xy/q.w+N.xz*vec2(.055,.12)*(1.-.4*near); vec3 rf=texture2D(map,uv).rgb*.5+texture2D(map,uv+vec2(0.,.012)).rgb*.3+texture2D(map,uv-vec2(0.,.016)).rgb*.2;
        vec3 c=mix(eSea*(1.+a*.5),mix(sk,rf,refl),clamp(F*.92+.1,0.,1.));
        float sp=pow(max(dot(R,eSun),0.),160.); c+=eSunC*sp*1.7; c+=vec3(.5,.6,.65)*fl*.25*F;
        float f=1.-exp(-pow(D*eMisc.x,1.4)*1.7); c=mix(c,hazeCol(-V),clamp(f,0.,1.)); gl_FragColor=vec4(c,.97); }`, transparent: false });
    const m = W.waterM = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), W.waterMat); m.rotation.x = -Math.PI / 2; m.layers.set(1); W.scene.add(m);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: 0x0c100e })); st.rotation.x = -Math.PI / 2; st.position.y = -1.3; st.layers.set(1); W.scene.add(st); W.bed = st;
    W.lakeMat = W.waterMat.clone(); W.lakeMat.uniforms = { ...W.waterMat.uniforms, refl: { value: 0 } };
  },

  /* เรนเดอร์ภาพสะท้อนน้ำ: กล้องกลับหัวใต้ผิวน้ำ */
  mirror() {
    const c = W.cam, m = W.mcam, p = new V3().setFromMatrixPosition(c.matrixWorld), rot = new THREE.Matrix4().extractRotation(c.matrixWorld);
    const look = new V3(0, 0, -1).applyMatrix4(rot).add(p), up = new V3(0, 1, 0).applyMatrix4(rot);
    m.position.set(p.x, -p.y, p.z); m.up.set(up.x, -up.y, up.z).negate(); m.up.set(up.x, -up.y, up.z);
    m.lookAt(look.x, -look.y, look.z); m.near = c.near; m.far = c.far; m.updateMatrixWorld(); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.projectionMatrix.copy(c.projectionMatrix);
    W.tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const pl = new THREE.Plane(new V3(0, 1, 0), 0.02).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = m.projectionMatrix, q = new THREE.Vector4();
    q.x = (Math.sign(cp.x) + P.elements[8]) / P.elements[0]; q.y = (Math.sign(cp.y) + P.elements[9]) / P.elements[5]; q.z = -1; q.w = (1 + P.elements[10]) / P.elements[14];
    cp.multiplyScalar(2 / cp.dot(q)); P.elements[2] = cp.x; P.elements[6] = cp.y; P.elements[10] = cp.z + 1; P.elements[14] = cp.w; m.projectionMatrixInverse.copy(P).invert();
    const r = W.renderer, au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(W.rt); r.clear(); r.render(W.scene, m); r.setRenderTarget(null); r.shadowMap.autoUpdate = au;
  },

  rain() {
    const n = 2600, a = new Float32Array(n * 6), k = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); a.set([x, y, z, x, y, z], i * 6); k[i * 2] = 0; k[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    W.rainMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new V3() }, v: { value: new V3() }, f: { value: new V3(14, -92, 0) }, col: { value: new THREE.Vector4(.72, .8, .8, .34) }, ln: { value: 2.1 }, fl0: { value: 0 } },
      vertexShader: `attribute float k; uniform float t,ln,fl0; uniform vec3 c,v,f; varying float al; void main(){ vec3 B=vec3(84.,56.,84.); vec3 p=position*B+f*t; p+=vec3(sin(t+position.y*40.),0.,cos(t*.8+position.x*40.))*step(ln,1.)*1.5; p=mod(p-c,B)-B*.5+c; vec3 dir=normalize(-f+v*.55); p+=dir*k*ln; al=(1.-k*.8)*smoothstep(44.,10.,distance(p,c))*step(fl0,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: 'varying float al; uniform vec4 col; void main(){ gl_FragColor=vec4(col.rgb,al*col.a); }' });
    W.rainM = new THREE.LineSegments(g, W.rainMat); W.rainM.frustumCulled = false; W.rainM.layers.set(1); W.scene.add(W.rainM);
  },

  /* ---------- ลวดลายตึกและป้ายไทย ---------- */
  facade(style, R) {
    const S = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, a = mk(), b = mk(), x = a.getContext('2d'), y = b.getContext('2d');
    const base = ['#a9aca2', '#8f9a98', '#b7a68f', '#6f7f82', '#9aa595'][style], glass = ['#3d5355', '#2f4a50', '#4a5148', '#25474e', '#3d5a50'][style];
    x.fillStyle = base; x.fillRect(0, 0, S, S); y.fillStyle = '#000'; y.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${R() < .5 ? '20,30,28' : '240,235,220'},${R() * .07})`; x.fillRect(R() * S, R() * S, 3 + R() * 16, 10 + R() * 70); }
    const n = 4, q = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const px = i * q, py = j * q; let r;
      if (style === 1 || style === 3) r = [px + 3, py + 8, q - 6, q - 16]; else if (style === 2) r = [px + 12, py + 14, q - 24, q - 26]; else r = [px + 7, py + 14, q - 14, q - 30];
      x.fillStyle = glass; x.fillRect(...r); x.fillStyle = 'rgba(170,205,205,.22)'; x.fillRect(r[0], r[1], r[2] * .45, r[3]);
      x.fillStyle = 'rgba(15,22,22,.55)'; x.fillRect(r[0], r[1], r[2], 4); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(px, py + q - 6, q, 3);
      if (style === 2 || style === 0) { x.fillStyle = 'rgba(220,222,210,.8)'; x.fillRect(px + q * .6, py + q - 19, 15, 10); x.fillStyle = 'rgba(40,50,50,.8)'; x.fillRect(px + q * .6 + 2, py + q - 17, 8, 6); }
      if (R() < .24) { y.fillStyle = ['#ffcf87', '#ffd9a0', '#8fd0c8', '#ffb45e'][Math.floor(R() * 4)]; y.globalAlpha = .45 + R() * .55; y.fillRect(...r); y.globalAlpha = 1; y.fillStyle = 'rgba(0,0,0,.5)'; y.fillRect(r[0] + r[2] * .48, r[1], 3, r[3]); }
    }
    const t = [a, b].map(c => { const k = new THREE.CanvasTexture(c); k.wrapS = k.wrapT = THREE.RepeatWrapping; k.encoding = THREE.sRGBEncoding; k.anisotropy = 4; return k; });
    return new THREE.MeshLambertMaterial({ map: t[0], emissiveMap: t[1], emissive: 0xffffff, emissiveIntensity: .5, vertexColors: true });
  },
  signs() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d');
    const T = [['ก๋วยเตี๋ยวเรือ', '#d6262b', '#fff3c4'], ['อู่หุ่นเฮียชัย', '#133b36', '#7dffcb'], ['ร้านยา 24 ชม.', '#0c7a4b', '#ffffff'], ['ชานมไข่มุก', '#ff5b9a', '#ffffff'], ['หมูกระทะ', '#ffcf1f', '#b1121a'], ['ซ่อมเรือด่วน', '#0f4fae', '#ffffff'], ['คลองสาน', '#1b2a2e', '#ffb04a'], ['ทองคำแท้', '#a81118', '#ffd44d'], ['ร้านตัดผม', '#eef4f0', '#1c5fd0'], ['ห้องเช่าลอยน้ำ', '#ff8a1f', '#23160a'], ['ข้าวมันไก่', '#fff2d8', '#d6262b'], ['คาราโอเกะ', '#1a1420', '#ff66c4'], ['ท่าเรือ 9', '#17607a', '#fef6d2'], ['อะไหล่ยนต์', '#2b2f31', '#ffe14a'], ['นวดแผนไทย', '#4c7d2f', '#fff8d9'], ['ปะผุหุ่นรบ', '#ffd21f', '#1d1d1d']];
    T.forEach((s, i) => { const X = (i % 2) * 512, Y = Math.floor(i / 2) * 128; x.fillStyle = s[1]; x.fillRect(X + 4, Y + 4, 504, 120); x.strokeStyle = s[2]; x.lineWidth = 5; x.strokeRect(X + 14, Y + 14, 484, 100); x.fillStyle = s[2]; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 74; do { x.font = `700 ${f}px "Chakra Petch","Noto Sans Thai",sans-serif`; f -= 4; } while (x.measureText(s[0]).width > 450); x.fillText(s[0], X + 256, Y + 68); });
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    W.signMat = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.15, 1.15, 1.15) });
  },
  signQuad(i, w, h) { const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), u = g.attributes.uv, X = (i % 2) * .5, Y = 1 - (Math.floor(i / 2) + 1) / 8; for (let k = 0; k < u.count; k++) u.setXY(k, X + u.getX(k) * .5, Y + u.getY(k) / 8); return g; },

  /* กล่องตึกที่มี UV ตามขนาดจริง */
  wall(w, h, d, x, y, z, tint, uvs = 1) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = new Float32Array(p.count * 3), t = new THREE.Color(tint).convertSRGBToLinear();
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)) > .5, top = Math.abs(n.getY(i)) > .5; const U = (ax ? p.getZ(i) : p.getX(i)) / 13.6, V = (p.getY(i) + h / 2) / 14.4;
      if (top) u.setXY(i, .01, .01); else u.setXY(i, U * uvs, V * uvs);
      const yy = y + p.getY(i), k = top ? .55 : lerp(.42, 1, clamp((yy + 1) / 9, 0, 1)); c[i * 3] = t.r * k; c[i * 3 + 1] = t.g * k; c[i * 3 + 2] = t.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.translate(x, y, z); return g;
  },

  solid(x, y, z, w, h, d, b) { const o = { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2, z0: z - d / 2, z1: z + d / 2, b: b || null, on: true }; W.boxes.push(o); return o; },

  /* ---------- ตึกพัง ---------- */
  hitB(b, dmg) { if (b.dead) return false; b.hp -= dmg; if (b.hp <= 0) { W.kill(b); return true; } return false; },
  kill(b, quiet) {
    if (b.dead) return; b.dead = true; b.t = quiet ? 99 : 0; b.tilt = [(b.id * 7 % 5 - 2) * .035, (b.id * 13 % 5 - 2) * .035]; const rub = W.map.void ? -400 : Math.min(6, 1.6 + b.h * .07); b.box.y1 = b.by + rub; b.box.y0 = b.by + Math.min(0, rub); if (b.kids) for (const k of b.kids) W.kill(k, quiet);
    if (quiet) { b.m.position.y = b.by - b.h + rub; if (W.map.void) b.m.visible = false; } else if (W.onFall) W.onFall(b);
  },
  resetCity() { for (const b of W.blds) { b.dead = false; b.hp = b.max; b.t = 0; b.m.position.set(b.x, b.by, b.z); b.m.rotation.set(0, 0, 0); b.m.visible = true; b.box.y1 = b.by + b.h; b.box.y0 = b.y0 === undefined ? b.by : b.y0; } for (const b of W.beacons) { b.own = 0; b.p = 0; } },

  /* รังสีชนกล่อง: คืนระยะที่ชน */
  ray(o, d, max, skipLow) {
    let best = max, hit = null; const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    for (const b of W.boxes) {
      let a = (b.x0 - o.x) * ix, c = (b.x1 - o.x) * ix, lo = a < c ? a : c, hi = a < c ? c : a; if (hi < 0 || lo > best) continue;
      a = (b.z0 - o.z) * iz; c = (b.z1 - o.z) * iz; let l2 = a < c ? a : c, h2 = a < c ? c : a; if (l2 > lo) lo = l2; if (h2 < hi) hi = h2; if (lo > hi || hi < 0 || lo > best) continue;
      a = (b.y0 - o.y) * iy; c = (b.y1 - o.y) * iy; l2 = a < c ? a : c; h2 = a < c ? c : a; if (l2 > lo) lo = l2; if (h2 < hi) hi = h2; if (lo > hi || hi < 0) continue;
      if (lo < 0) lo = 0; if (lo < best) { best = lo; hit = b; }
    }
    W.hit = hit; return best;
  },
  los(a, b) { const d = W._d || (W._d = new V3()); d.subVectors(b, a); const l = d.length(); d.multiplyScalar(1 / l); return W.ray(a, d, l) >= l - .5; },
  ground(x, z, y) { let g = W.base; for (const b of W.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= y + 1.5 && b.y1 > g) g = b.y1; return g; },

  /* ดันตัวละครออกจากกำแพง และหาพื้นที่ยืน */
  collide(p, v, r, h, step) {
    let g = W.base, wall = false;
    for (const b of W.boxes) {
      if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r || p.y > b.y1 + 2 || p.y + h < b.y0) continue;
      const inX = p.x > b.x0 - r * .55 && p.x < b.x1 + r * .55, inZ = p.z > b.z0 - r * .55 && p.z < b.z1 + r * .55;
      if (p.y >= b.y1 - step) { if (inX && inZ && b.y1 > g) g = b.y1; continue; }
      if (p.y + h > b.y0 && p.y + h * .55 < b.y0 && inX && inZ) { p.y = b.y0 - h; if (v.y > 0) v.y = 0; continue; }
      const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1); let dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d >= r) continue; wall = true;
      if (d > .001) { dx /= d; dz /= d; p.x = cx + dx * r; p.z = cz + dz * r; }
      else { const a = p.x - b.x0, c = b.x1 - p.x, e = p.z - b.z0, f = b.z1 - p.z, m = Math.min(a, c, e, f); dx = m === a ? -1 : m === c ? 1 : 0; dz = dx ? 0 : m === e ? -1 : 1; if (dx) p.x = dx < 0 ? b.x0 - r : b.x1 + r; else p.z = dz < 0 ? b.z0 - r : b.z1 + r; }
      const vn = v.x * dx + v.z * dz; if (vn < 0) { v.x -= vn * dx; v.z -= vn * dz; }
    }
    W.wallHit = wall; return g;
  },

  /* ---------- ภาพหลังเรนเดอร์ ---------- */
  post() {
    W.finalSh = {
      uniforms: { tDiffuse: { value: null }, t: { value: 0 }, hurt: { value: 0 }, od: { value: 0 }, stag: { value: 0 }, asp: { value: 1 }, ex: { value: 1.06 } },
      vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float t,hurt,od,stag,asp,ex; varying vec2 u;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 c=u-.5; float r=dot(c*vec2(1.,.8),c*vec2(1.,.8)); float k=.0016+r*.004+stag*.012+hurt*.006; vec2 o=c*k*2.; vec2 j=vec2((h(vec2(floor(u.y*60.),t))-.5)*stag*.03,0.);
        vec3 a=vec3(texture2D(tDiffuse,u+o+j).r,texture2D(tDiffuse,u+j).g,texture2D(tDiffuse,u-o+j).b);
        a=aces(a*ex); a=pow(a,vec3(1./2.2)); a=mix(a,a*a*(3.-2.*a),.55); float l=dot(a,vec3(.3,.59,.11)); a=mix(vec3(l),a,1.12-stag*.55);
        a*=1.-r*1.15; a+=vec3(.42,.02,.03)*hurt*smoothstep(.08,.4,r)*1.2; a+=vec3(.5,.22,.02)*od*smoothstep(.12,.45,r)*.9; a+=(h(u*vec2(917.,613.)+t)-.5)*.022; gl_FragColor=vec4(a,1.); }` };
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    W.comp = new THREE.EffectComposer(W.renderer, rt); W.comp.addPass(new THREE.RenderPass(W.scene, W.cam));
    W.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), .34, .5, 1.12); W.comp.addPass(W.bloom);
    W.fin = new THREE.ShaderPass(W.finalSh); W.comp.addPass(W.fin);
  },
  resize() {
    const w = innerWidth || 800, h = innerHeight || 500, p = Math.min(window.devicePixelRatio || 1, W.q.px); W.renderer.setPixelRatio(p); W.renderer.setSize(w, h, false);
    W.comp.setPixelRatio(p); W.comp.setSize(w, h); W.rt.setSize(Math.max(2, w * p * .5 | 0), Math.max(2, h * p * .5 | 0)); W.cam.aspect = w / h; W.cam.updateProjectionMatrix();
  },
  quality(n) {
    W.q = [{ refl: false, bloom: false, shadow: false, px: 1, rain: .4 }, { refl: false, bloom: true, shadow: true, px: 1.25, rain: .7 }, { refl: true, bloom: true, shadow: true, px: 1.6, rain: 1 }][n];
    W.bloom.enabled = W.q.bloom; W.waterMat.uniforms.refl.value = W.q.refl && W.map.water ? 1 : 0; W.sunL.castShadow = W.q.shadow; W.rainM.geometry.setDrawRange(0, 5200 * W.q.rain | 0); W.qi = n; W.resize();
  },
  tick(dt, focus) {
    W.time += dt; const t = W.time; W.flash = Math.max(0, W.flash - dt * 2.6); if (W.map.storm && Math.random() < dt * .045) { W.flash = 1; if (W.onThunder) W.onThunder(); }
    const fl = W.flash * (Math.sin(t * 50) > -.3 ? 1 : .3);
    W.skyMat.uniforms.t.value = t; W.skyMat.uniforms.fl.value = fl; W.waterMat.uniforms.t.value = t; W.waterMat.uniforms.fl.value = fl; W.hemi.intensity = W.hemi0 + fl * 1.1;
    W.rainMat.uniforms.t.value = t; W.rainMat.uniforms.c.value.copy(W.cam.position); if (W.camVel) W.rainMat.uniforms.v.value.copy(W.camVel); W.fin.uniforms.t.value = t % 10;
    const s = 170 / 2048 * 4, fx = Math.round(focus.x / s) * s, fz = Math.round(focus.z / s) * s; W.sunL.target.position.set(fx, 0, fz); W.sunL.position.set(fx, 0, fz).addScaledVector(W.sunHi, 210);
    for (const b of W.beacons) b.m.material.uniforms.t.value = t; if (W.map.tick) W.map.tick(t, dt);
    for (const b of W.blds) if (b.dead && b.t < 4) { b.t += dt; const k = clamp(b.t / (1.3 + b.h * .018), 0, 1), e = k * k, end = W.map.void ? -260 : -b.h + Math.min(6, 1.6 + b.h * .07); b.m.position.y = b.by + end * e; if (W.map.void && k >= 1) b.m.visible = false; b.m.rotation.x = b.tilt[0] * k * 2.4; b.m.rotation.z = b.tilt[1] * k * 2.4; b.m.position.x = b.x + Math.sin(b.t * 60) * .25 * (1 - k); }
  },
  render() { W.renderer.info.reset(); W.scene.updateMatrixWorld(); W.cam.updateMatrixWorld(); if (!LN.hang && W.q.refl && W.map.water && W.cam.position.y > .05) W.mirror(); W.comp.render(); },
};
