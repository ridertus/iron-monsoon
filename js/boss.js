/* ============================================================
   boss.js : สมองและท่าโจมตีของบอสตัวใหญ่ 4 ตัว (เอซ "สมิง" ใช้สมองหุ่นใน game.js)
   หัวหน้าห้องเป็นคนเดินบอสและเลือกท่า ทุกเครื่องเล่นท่าตามเวลาเดียวกัน
   แล้วแต่ละเครื่องเช็กเองว่าหุ่นของตัวเองโดนหรือไม่
   ============================================================ */
const BDUR = {
  yak: { slam: 2.9, sweep: 2.9, gun: 3.9, laser: 5.4, rain: 3.3, stomp: 1.8, roar: 3, intro: 4.2, kneel: 9, die: 7 },
  naga: { breach: 2.9, coil: 6.6, spit: 6.2, roar: 2.6, intro: 1.4, kneel: 9, die: 6.5 },
  crab: { mortar: 3.4, claw: 2.8, spin: 4.9, charge: 3.1, deploy: 2.4, roar: 3, intro: 4, kneel: 10, die: 6 },
  hong: { bomb: 4, gun: 4, laser: 5.4, rain: 3.4, roar: 3, intro: 3.6, kneel: 12, die: 6.5 },
};
const ACTS = new Set(['walk', ...Object.values(BDUR).flatMap(o => Object.keys(o))]);
function bossSet(u, a) { u.act = a; u.actT = 0; u.pT = 0; u.hitS = {}; u.lz = null; u.gT = u.rT = 0; }
const ez = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const gTop = (x, z) => { const g = W.ground(x, z, 999); return g < -100 ? 0 : g; };

function stepBoss(u, dt) {
  u.pT = u.actT; u.actT += dt * (u.act === 'die' ? 1.35 : 1); if (u.flash > 0) u.flash -= dt * 8; bossFx(u, dt); if (!u.local) { u.pos.addScaledVector(u.vel, dt); return; }
  if (u.acsW > 0) u.acsW -= dt; else if (u.maxAcs < 1e8) u.acs = Math.max(0, u.acs - u.maxAcs * .06 * dt);
  u.reT = (u.reT || 0) - dt; if (u.reT <= 0 || !u.tgt || u.tgt.dead) { u.reT = rnd(4, 8); const L = Gm.units.filter(x => foes(u, x) && !x.dead && x.veilT <= 0 && !x.cut); u.tgt = Math.random() < .6 ? nearest(u, 999) : pick(L) || null; }
  const t = u.tgt, D = BDUR[u.bt]; u.cd = (u.cd || 0) - dt; let dx = 0, dz = 1, d = 99, y = u.yaw; if (t) { dx = t.pos.x - u.pos.x; dz = t.pos.z - u.pos.z; d = Math.hypot(dx, dz); y = Math.atan2(dx, dz); }
  BAI[u.bt](u, dt, t, d, y);
  if (u.act !== 'walk' && u.actT > (u.act === 'kneel' ? u.kneelT : D[u.act])) { const a = u.act; if (a === 'die') { u.dead = true; return; } if (a === 'kneel') BAI[u.bt + 'Up'](u); bossSet(u, a === 'intro' && u.bt === 'naga' ? 'roar' : 'walk'); if (Gm.bc > 0) { u.cd = Gm.bc + rnd(.6, 1.2); return; } u.cd = (u.rage ? rnd(.5, 1.2) : rnd(1.1, 2.4)) / (DIFF[Gm.diff].agg + .15); }
}
/* จำกัดบอสที่เดินพื้นไว้ในลานของแมพ และเหยียบตึก */
function bossGround(u, dt, tv, r) {
  const k = 1 - Math.exp(-1.6 * dt), M = W.map; u.vel.x += (Math.sin(u.yaw) * tv - u.vel.x) * k; u.vel.z += (Math.cos(u.yaw) * tv - u.vel.z) * k; u.vel.y = 0; u.pos.addScaledVector(u.vel, dt); u.pos.y = RULES.street;
  for (const [ax, az, ar] of M.avoid) { const px = u.pos.x - ax, pz = u.pos.z - az, l = Math.hypot(px, pz); if (l < ar) { u.pos.x = ax + px / l * ar; u.pos.z = az + pz / l * ar; } } const [cx, cz, cr] = M.area, px = u.pos.x - cx, pz = u.pos.z - cz, l = Math.hypot(px, pz); if (l > cr) { u.pos.x = cx + px / l * cr; u.pos.z = cz + pz / l * cr; }
  for (const b of W.blds) if (!b.dead && (b.y0 === undefined || b.y0 < u.h) && Math.abs(b.x - u.pos.x) < b.w / 2 + r && Math.abs(b.z - u.pos.z) < b.d / 2 + r && b.by < RULES.street + 12) W.kill(b);
}
const bChoose = (u, o) => { let a = pick(o); if (a === u.last && o.length > 1) a = pick(o); u.last = a; bossSet(u, a); };
const BAI = {
  yak(u, dt, t, d, y) {
    const A = u.act; let tv = 0; if (t) { const lock = A === 'slam' && u.actT > 1 || A === 'sweep' && u.actT > .9 || ['kneel', 'die', 'intro', 'roar'].includes(A), tr = lock ? 0 : A === 'laser' ? .3 : A === 'walk' ? .8 : .55; u.yaw += clamp(wrapA(y - u.yaw), -tr * dt, tr * dt); const hy = u.pos.y + (A === 'gun' ? 22 : 30); u.pitch += clamp(Math.atan2(t.pos.y + 6 - hy, Math.max(12, d)) - u.pitch, -.4 * dt, .4 * dt);
      if (A === 'walk') { tv = d > 34 ? u.B.speed * (u.rage ? 1.35 : 1) : 0; if (u.cd <= 0) { const o = [], fa = Math.abs(wrapA(y - u.yaw)) < .5; if (d < 46 && fa && u.parts.armR > 0) o.push('slam', 'slam', 'sweep'); if (d < 30) o.push('stomp', 'stomp'); if (d > 26 && u.parts.armL > 0) o.push('gun', 'gun'); if (d > 34) o.push('rain'); if (fa && d > 24) o.push('laser'); if (!o.length) o.push(fa ? 'laser' : 'stomp'); bChoose(u, o); } } }
    bossGround(u, dt, tv, 9);
  },
  yakUp(u) { for (const p of ['legL', 'legR']) if (u.parts[p] <= 0) u.parts[p] = u.pmax[p] = Math.round(u.pmax[p] * 1.35); },

  naga(u, dt, t, d, y) {
    const A = u.act, T = u.actT, base = RULES.street, p = u.pos;
    if (A === 'walk') { /* ดำดิน: พุ่งหาเป้าใต้พื้น */
      const sp = u.B.speed * (u.rage ? 1.25 : 1), tr = 2.1; if (d > 40 || T > 2.5) u.yaw += clamp(wrapA(y - u.yaw), -tr * dt, tr * dt); u.vel.x = damp(u.vel.x, Math.sin(u.yaw) * sp, 3, dt); u.vel.z = damp(u.vel.z, Math.cos(u.yaw) * sp, 3, dt); u.vel.y = clamp((base - 15 - p.y) * 2, -40, 20); p.addScaledVector(u.vel, dt); const l = Math.hypot(p.x, p.z); if (l > 190) { u.yaw = Math.atan2(-p.x, -p.z); p.x *= 190 / l; p.z *= 190 / l; }
      if (T > (u.rage ? 1.1 : 1.7) && u.cd <= 0 && t) { if ((u.nb || 0) > 0 || Math.random() < .5) { u.nb = u.nb > 0 ? u.nb - 1 : u.rage ? 2 : 0; if (d < 120) startBreach(u, t); } else if (d > 30 && d < 74) { u.cz = 0; bossSet(u, Math.random() < .55 ? 'coil' : 'spit'); u.cy = gTop(p.x, p.z); } }
    } else if (A === 'breach') { const k = clamp(T / BDUR.naga.breach, 0, 1), a = u.b0, b = u.b1; const ny = lerp(a.y, b.y, k) + 4 * k * (1 - k) * u.bh; u.vel.set((b.x - a.x) / BDUR.naga.breach, (ny - p.y) / Math.max(dt, .001), (b.z - a.z) / BDUR.naga.breach); p.set(lerp(a.x, b.x, k), ny, lerp(a.z, b.z, k)); u.yaw = Math.atan2(b.x - a.x, b.z - a.z); }
    else if (A === 'coil' || A === 'spit') { const up = ez(T, 0, 1.1) * (1 - ez(T, 5.4, 6.4)); u.vel.set(0, 0, 0); p.y = lerp(base - 15, (u.cy || 0) + 27, up) + Math.sin(T * 1.7) * up; if (t) { const tr = A === 'coil' && T > 1.6 ? .42 : 1.6; u.yaw += clamp(wrapA(y - u.yaw), -tr * dt, tr * dt); u.pitch += clamp(Math.atan2(t.pos.y + 5 - p.y, Math.max(10, d)) - u.pitch, -.6 * dt, .6 * dt); } }
    else if (A === 'kneel' || A === 'die') { const g = W.map.void && W.ground(p.x, p.z, 99) < -100 ? -2 : Math.max(base, W.ground(p.x, p.z, p.y)); u.vel.multiplyScalar(Math.exp(-3 * dt)); u.vel.y = 0; p.addScaledVector(u.vel, dt); p.y = damp(p.y, g + 4, 4, dt); if (W.map.void) { const q = Math.hypot(p.x, p.z); if (q > 44) { p.x *= 1 - dt * 1.5; p.z *= 1 - dt * 1.5; } } }
    else if (A === 'intro') { u.vel.set(0, 0, 0); p.y = base - 15; } else if (A === 'roar') { u.vel.set(0, 0, 0); p.y = damp(p.y, gTop(p.x, p.z) + 26, 4, dt); if (t) u.yaw += clamp(wrapA(y - u.yaw), -2 * dt, 2 * dt); }
  },
  nagaUp(u) { u.parts.head = u.pmax.head = Math.round(u.pmax.head * 1.2); },

  crab(u, dt, t, d, y) {
    const A = u.act, T = u.actT; let tv = 0; if (t) { const lock = ['kneel', 'die', 'intro', 'roar', 'spin'].includes(A) || A === 'claw' && T > 1 || A === 'charge' && T > .8, tr = lock ? 0 : A === 'charge' ? 2.2 : .9; u.yaw += clamp(wrapA(y - u.yaw), -tr * dt, tr * dt); u.pitch = 0;
      if (A === 'walk') { tv = d > 38 ? u.B.speed * (u.rage ? 1.4 : 1) : d < 24 ? -5 : 0; if (u.cd <= 0) { const o = [], fa = Math.abs(wrapA(y - u.yaw)) < .5; if (d < 44 && fa) o.push('claw', 'claw'); if (d < 70) o.push('spin'); if (d > 26) o.push('mortar', 'mortar'); if (d > 34 && fa) o.push('charge'); if (Gm.units.filter(x => x.kind === 'spider').length < 3) o.push('deploy'); if (!o.length) o.push('mortar'); bChoose(u, o); } } if (A === 'charge' && T > .8 && T < 2.5) tv = 62; }
    bossGround(u, dt, tv, 13);
    if (A === 'deploy' && u.pT < 1 && T >= 1) for (let i = 0; i < (u.rage ? 5 : 3); i++) { const a = i * 1.6 + u.yaw; spawnMob('spider', new V3(u.pos.x + Math.sin(a) * 17, RULES.street, u.pos.z + Math.cos(a) * 17)); }
  },
  crabUp(u) { for (const k of u.B.hud) if (u.parts[k] <= 0) u.parts[k] = u.pmax[k] = Math.round(u.pmax[k] * 1.2); },

  hong(u, dt, t, d, y) {
    const A = u.act, T = u.actT, p = u.pos, dead = u.B.hud.filter(k => u.parts[k] <= 0).length, alt = Math.max(gTop(p.x, p.z) * .5 + 44 - dead * 6, gTop(p.x, p.z) + 20); let tx = 0, tz = 0, sp = u.B.speed * (u.rage ? 1.2 : 1), ty = alt;
    if (A === 'kneel' || A === 'die') { u.vel.x *= Math.exp(-1.5 * dt); u.vel.z *= Math.exp(-1.5 * dt); let g = W.ground(p.x, p.z, p.y + 4); if (g < -100) { g = 0; p.x *= 1 - dt * 1.4; p.z *= 1 - dt * 1.4; } u.vel.y = p.y > g + 7 ? u.vel.y - 30 * dt : 0; p.addScaledVector(u.vel, dt); if (p.y < g + 6.6) p.y = g + 6.6; return; }
    if (A === 'intro') { p.y = lerp(150, alt, ez(T, 0, 3.4)); return; } if (t) { u.oa = (u.oa || 0) + dt * .22; const R = 58, gx = t.pos.x + Math.cos(u.oa) * R, gz = t.pos.z + Math.sin(u.oa) * R; tx = gx - p.x; tz = gz - p.z; let wy = Math.atan2(tx, tz); if (A === 'gun' || A === 'laser' || A === 'rain' || A === 'roar') { wy = y; sp *= .25; } if (A === 'bomb') { if (T < .5) u.by = y; wy = u.by; sp = 46; } const tr = A === 'bomb' ? 1.6 : A === 'laser' ? .34 : .8; u.yaw += clamp(wrapA(wy - u.yaw), -tr * dt, tr * dt); u.pitch += clamp(Math.atan2(t.pos.y + 5 - p.y, Math.max(12, d)) - u.pitch, -.5 * dt, .5 * dt); if (A === 'walk' && u.cd <= 0) { const o = ['gun', 'rain']; if (d < 130 && d > 30) o.push('bomb', 'bomb'); if (Math.abs(wrapA(y - u.yaw)) < 1) o.push('laser'); bChoose(u, o); } }
    u.vel.x = damp(u.vel.x, Math.sin(u.yaw) * sp, 1.5, dt); u.vel.z = damp(u.vel.z, Math.cos(u.yaw) * sp, 1.5, dt); u.vel.y = damp(u.vel.y, clamp((ty - p.y) * .9, -14, 14), 2, dt); p.addScaledVector(u.vel, dt); const l = Math.hypot(p.x, p.z); if (l > 175) { p.x *= 175 / l; p.z *= 175 / l; }
  },
  hongUp(u) { for (const k of u.B.hud) u.parts[k] = u.pmax[k] = Math.round(u.pmax[k] * .9); u.vel.y = 12; },
};
function startBreach(u, t) { const p = u.pos, dx = t.pos.x + t.vel.x * .8 - p.x, dz = t.pos.z + t.vel.z * .8 - p.z, l = Math.hypot(dx, dz) || 1, L = Math.max(l + 34, 70); u.b0 = p.clone(); u.b1 = new V3(clamp(p.x + dx / l * L, -196, 196), RULES.street - 15, clamp(p.z + dz / l * L, -196, 196)); u.bh = 44 + Math.max(0, t.pos.y) * 1.1; bossSet(u, 'breach'); }

/* ---------- ผลของท่า (ทุกเครื่องคำนวณเอง) ---------- */
function bossFx(u, dt) {
  const a = u.act, t = u.actT, pv = u.pT || 0, at = x => pv < x && t >= x, m = u.m, S = m && m.S; if (!S) return; const bt = u.bt, dm = DIFF[Gm.diff];
  const L = f => { for (const x of Gm.units) if (x.local && foes(u, x) && !x.dead && x.invT <= 0 && !x.cut) f(x); }, once = (x, f) => { if (!u.hitS) u.hitS = {}; if (u.hitS[x.id]) return; u.hitS[x.id] = 1; f(); }, knock = (x, h, v) => { if (x.kind !== 'mech') return; const d = tmp.subVectors(x.pos, u.pos).setY(0).normalize(); x.vel.set(d.x * h, v, d.z * h); x.ground = false; };
  const wave = (P, r, dmg, stg) => { const g = gTop(P.x, P.z), y = Math.max(RULES.street, W.map.void ? 0 : RULES.street) + .3; FX.ring(P.x, y + .1, P.z, 3, r, .85, [1, .6, .25], 1); FX.ring(P.x, y + .1, P.z, 1, r * .8, .7, [.8, .8, .7], .7); const wt = W.map.water; for (let i = 0; i < 34; i++) { const q = i / 34 * 6.28; FX.smoke.emit(P.x + Math.cos(q) * 5, y + .5, P.z + Math.sin(q) * 5, Math.cos(q) * r * 1.3, rnd(3, 9), Math.sin(q) * r * 1.3, wt ? [.45, .48, .44] : W.map.dustC || [.42, .36, .3], .9, 3, 8, .5, 5, 1); } L(x => { const d = Math.hypot(x.pos.x - P.x, x.pos.z - P.z); if (d < r && x.pos.y < RULES.street + 7) { hurt(u, x, dmg * (1 - d / r * .55), stg, { k: 'boss' }); knock(x, 30, 15); } }); if (Gm.host) for (const b of W.blds) if (!b.dead && Math.hypot(b.x - P.x, b.z - P.z) < r * .62) W.kill(b); FX.shake = Math.max(FX.shake, 1.5 * clamp(1.2 - W.cam.position.distanceTo(P) / 140, 0, 1)); };
  const shells = (from, to, every, src, spd, dmg, sp, o = {}) => { if (t < from || t > to || !u.tgt) return; u.gT = (u.gT || 0) - dt; if (u.gT > 0) return; u.gT = every; const P = src.getWorldPosition(new V3()), T = ctr(u.tgt, new V3()), l = T.distanceTo(P); T.addScaledVector(u.tgt.vel, l / spd * .75).add(tmp.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(l * dm.aim * .35 + 1.5)); const d = T.sub(P).normalize(); Gm.proj.push({ s: u, k: 'boss', q: { range: 400, splash: sp, pool: o.pool }, p: P, d, sp: spd, life: 3, go: 0, dmg, stg: dmg * .55, c: o.c || [1, .45, .15], sz: o.sz || 3, orb: o.orb }); FX.muzzle(P, d, o.c || [1, .5, .2], 2.4); SND.shot(o.orb ? 'plasma' : 'cannon', P); };
  const laser = (t0, t1, t2, src, col = [1, .4, .12]) => { const P = src.getWorldPosition(new V3()); if (t < t0) return; if (t < t1) { for (let i = 0; i < 3; i++) { const o = rnd(6.28), r = rnd(6, 13); FX.fire.emit(P.x + Math.cos(o) * r, P.y + rnd(-r, r), P.z + Math.sin(o) * r, -Math.cos(o) * r * 2.4, 0, -Math.sin(o) * r * 2.4, col, .38, 2.2, .3); } if (at(t0 + .05)) SND.t({ p: P, f: 90, f2: 900, d: t1 - t0, v: .5, ty: 'sawtooth' }); if (Gm.me && u.tgt === Gm.me) SND.warn(); return; }
    if (t > t2) return; const d = dirOf(u.yaw, u.pitch - .02, new V3()); if (!u.lz) u.lz = d.clone(); u.lz.lerp(d, 1 - Math.exp(-5 * dt)).normalize(); beam(P.addScaledVector(u.lz, 3), u.lz, 330, col, 1500, 2.4); };
  const beam = (P, d, max, col, dps, r) => { let l = W.ray(P, d, max); const hb = l < max ? W.hit : null; if (d.y < 0 && !W.map.void) { const w = (P.y - Math.max(0, RULES.street)) / -d.y; if (w < l) l = w; } const E = P.clone().addScaledVector(d, l); const hot = col[0] > .9; FX.beam(P, E, r, hot ? [col[0], col[1] * .55, col[2] * .3] : col.map(v => v * v * .8), .07).b = .42; FX.beam(P, E, r * .36, hot ? [1, .8, .45] : col.map(v => .25 + v * .6), .05).b = .7; FX.fire.emit(E.x, E.y, E.z, rnd(-9, 9), rnd(4, 18), rnd(-9, 9), col, .4, 7, 2, 1, 8); if (Math.random() < .4) FX.puff(E, 1, 4, [.3, .28, .25], 1.2, 7, .5); FX.shake = Math.max(FX.shake, .2); if (SND.gate('lz', 90)) { SND.n({ p: P, f: 1300, f2: 900, d: .16, v: .42 }); SND.t({ p: P, f: 74, d: .16, v: .4, ty: 'sawtooth' }); } if (Gm.host && hb && hb.b) W.hitB(hb.b, 4200 * dt); L(x => { if (hitUnit(x, P, d, l, r)) hurt(u, x, dps * dt, dps * .43 * dt, { k: 'boss' }); }); };
  const rain = (from, to, every, dmg) => { if (t < from || t > to) return; u.rT = (u.rT || 0) - dt; if (u.rT > 0) return; u.rT = every; const E = Gm.units.filter(x => foes(u, x) && !x.dead).sort((q, w) => q.id < w.id ? -1 : 1); u.rn = (u.rn || 0) + 1; const T = E[u.rn % E.length]; if (T) missile(u, { spd: 78, turn: 1.7, dmg, stg: dmg * .5, splash: 6, range: 400 }, 'boss', S.tipB.getWorldPosition(new V3()), new V3(rnd(-.7, .7), 1.1, rnd(-.7, .7)).normalize(), T); };
  if (a === 'roar' && at(.45)) { SND.roar(u.pos, .55); FX.sphere(ctr(u), 6, 75, .9, [1, .4, .15], 2, 1.8); if (W.map.storm) W.flash = 1.4; L(x => { if (x.pos.distanceTo(ctr(u, tmp4)) < 62) knock(x, 60, 18); }); }
  if (a === 'die') { if (Math.random() < dt * 9) { const c = ctr(u, new V3()); if (bt === 'naga') pick(S.seg).getWorldPosition(c); FX.boom(c.add(tmp.set(rnd(-9, 9), rnd(-6, 9), rnd(-9, 9))), rnd(5, 11)); } if (at(BDUR[bt].die - 2)) { FX.boom(ctr(u, new V3()), 38); W.flash = W.map.storm ? 2 : 0; FX.shake = 1.6; } }

  if (bt === 'yak') {
    if (a === 'slam' && at(1.3)) { const P = S.club.getWorldPosition(new V3()).setY(RULES.street + 2); FX.boom(P, 17, [1, .6, .3]); wave(P, 44, 2100, 900); }
    if (a === 'stomp' && at(1.08)) { const P = S.footR.getWorldPosition(new V3()).setY(RULES.street + 2); FX.boom(P, 11, [.8, .7, .5]); wave(P, 34, 1300, 620); }
    if (a === 'sweep' && t > 1.1 && t < 1.65) { const P = S.club.getWorldPosition(new V3()); FX.fire.emit(P.x, P.y, P.z, 0, 0, 0, [1, .6, .2], .4, 9, 3); L(x => { if (ctr(x, tmp).distanceTo(P) < 14 + x.r) once(x, () => { hurt(u, x, 1900, 1000, { k: 'boss' }); knock(x, 50, 20); }); }); } if (a === 'sweep' && at(1)) SND.n({ p: u.pos, f: 300, f2: 1500, d: .6, v: 1, ty: 'bandpass' });
    if (a === 'gun' && u.parts.armL > 0) shells(.85, 3.2, u.rage ? .11 : .15, S.tipR, 175, 210, 4.5); if (a === 'rain') rain(.9, 2.5, .085, 260); if (a === 'laser') laser(0, 1.3, 4.6, S.core);
    if (a === 'intro') { if (at(.1)) { SND.roar(u.pos, .5); FX.shake = 1; } if (t < 3 && Math.random() < .7) dirt(u.pos.x, u.pos.z, rnd(6, 16), 4); } if (a === 'kneel' && at(.65)) { FX.boom(u.pos.clone().setY(RULES.street + 3), 12, [.8, .7, .5]); FX.shake = 1; }
  }
  if (bt === 'naga') {
    const h = u.pos, g = gTop(h.x, h.z), und = h.y < g - 2; if (und && Math.random() < .8 && !W.map.void) { dirt(h.x, h.z, rnd(1, 7), 4, g); if (Math.random() < .25) FX.ring(h.x, g + .25, h.z, 3, 15, .8, [.6, .5, .35], .5); FX.shake = Math.max(FX.shake, .28 * clamp(1 - W.cam.position.distanceTo(h) / 90, 0, 1)); }
    if (a === 'intro' && at(.6)) SND.roar(u.pos, .7); const py = u.py0 === undefined ? h.y : u.py0; u.py0 = h.y; if (py < g && h.y >= g || py > g && h.y <= g) { const P = new V3(h.x, g + 1, h.z); FX.boom(P, 12, [.5, .9, .7]); for (let i = 0; i < 5; i++) dirt(h.x, h.z, 8, 7, g); wave(P, h.y >= g ? 20 : 30, h.y >= g ? 700 : 1300, 560); }
    if (a === 'breach' || a === 'walk') L(x => { const c = ctr(x, tmp2); for (const s of [S.head, ...S.seg]) { if (s.position.y > -3 && s.position.distanceTo(c) < 6.4 + x.r) { once(x, () => { hurt(u, x, 1050, 640, { k: 'boss' }); knock(x, 42, 18); }); break; } } });
    if (a === 'coil') laser(.8, 1.7, 4.6, S.mouth, [.35, 1, .6]); if (a === 'spit') shells(1.2, 4.8, u.rage ? .42 : .6, S.mouth, 95, 420, 8, { orb: true, c: [.4, 1, .5], sz: 4, pool: [260, 5, 9] }); if (a === 'kneel' && at(.1)) { FX.boom(h.clone(), 14, [.4, 1, .8]); SND.roar(h, .8); }
  }
  if (bt === 'crab') {
    if (a === 'intro') { if (at(.3)) { SND.roar(u.pos, .7); FX.shake = 1; } if (t < 3 && Math.random() < .8) dirt(u.pos.x, u.pos.z, rnd(6, 18), 4); }
    if (a === 'claw' && at(1.26)) for (const n of ['R', 'L']) { const P = S['ct' + n].getWorldPosition(new V3()).setY(RULES.street + 2); FX.boom(P, 12, [1, .6, .3]); wave(P, 27, 1500, 760); }
    if (a === 'mortar' && t > .8 && t < 2.6) { u.gT = (u.gT || 0) - dt; if (u.gT <= 0) { u.gT = u.rage ? .15 : .21; const E = Gm.units.filter(x => foes(u, x) && !x.dead).sort((q, w) => q.id < w.id ? -1 : 1); u.rn = (u.rn || 0) + 1; const T = E[u.rn % E.length]; if (T) { const P = S.tipB.getWorldPosition(new V3()), f = 2.1, X = T.pos.x + T.vel.x * f * .5 + rnd(-9, 9), Z = T.pos.z + T.vel.z * f * .5 + rnd(-9, 9); lob(u, 'boss', P, new V3(X, gTop(X, Z), Z), f, 440, 260, 9, 40); } } }
    if (a === 'spin' && t > .9 && t < 4.4) { const an = u.yaw + (t - .9) * (u.rage ? 2 : 1.55), c = S.body.getWorldPosition(new V3()); c.y = RULES.street + 5.5; for (const s of [0, Math.PI]) { const d = new V3(Math.sin(an + s), 0, Math.cos(an + s)); beam(c.clone().addScaledVector(d, 9), d, 95, [1, .45, .15], 2300, 2.2); } } if (a === 'spin' && at(.1)) SND.t({ p: u.pos, f: 120, f2: 900, d: .8, v: .5, ty: 'sawtooth' });
    if (a === 'charge' && t > .8 && t < 2.6) { L(x => { if (Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z) < 17 && x.pos.y < RULES.street + 20) once(x, () => { hurt(u, x, 1500, 900, { k: 'boss' }); knock(x, 56, 22); }); }); if (Math.random() < .6) dirt(u.pos.x, u.pos.z, 14, 4); FX.shake = Math.max(FX.shake, .4 * clamp(1 - W.cam.position.distanceTo(u.pos) / 120, 0, 1)); } if (a === 'charge' && at(.1)) SND.roar(u.pos, .9); if (a === 'kneel' && at(.5)) { FX.boom(u.pos.clone().setY(RULES.street + 3), 15, [.8, .7, .5]); FX.shake = 1; }
  }
  if (bt === 'hong') {
    if (a === 'intro' && at(1.6)) SND.roar(u.pos, 1.3); if (a === 'gun') shells(.7, 3.3, u.rage ? .09 : .13, S.mouth, 210, 170, 3.5, { sz: 2.4 }); if (a === 'laser') laser(0, 1.4, 4.7, S.mouth, [.4, .75, 1]); if (a === 'rain') rain(.6, 2.7, .1, 240);
    if (a === 'bomb' && t > .6 && t < 3.6) { u.gT = (u.gT || 0) - dt; if (u.gT <= 0) { u.gT = u.rage ? .12 : .17; const P = S.bay.getWorldPosition(new V3()); P.x += rnd(-7, 7); P.z += rnd(-7, 7); Gm.proj.push({ s: u, k: 'boss', q: { range: 999, splash: 10 }, p: P, d: new V3(0, -1, 0), v: new V3(u.vel.x * .7, -6, u.vel.z * .7), g: 38, sp: 1, life: 6, go: 0, dmg: 380, stg: 230, c: [1, .5, .2], sz: 3 }); SND.t({ p: P, f: 900, f2: 300, d: .5, v: .08 }); } }
    if (a === 'kneel' && u.vel.y === 0 && !u.crash) { u.crash = true; const P = u.pos.clone(); FX.boom(P, 24); wave(P, 34, 1400, 800); } if (a !== 'kneel') u.crash = false;
  }
}
/* ฝุ่นหรือน้ำกระเซ็นตามชนิดพื้น */
function dirt(x, z, r, s, y) { const q = rnd(6.28), X = x + Math.cos(q) * r, Z = z + Math.sin(q) * r; if (W.map.water && (y === undefined || y < .5)) FX.splash(X, Z, s); else FX.puff(tmp4.set(X, (y === undefined ? RULES.street : y) + 1, Z), 2, s * .9, W.map.dustC || [.42, .36, .3], 1.3, s * 2.4, .5); }
/* ยิงโด่ง: คำนวณความเร็วต้นให้ตกตรงเป้าในเวลา f วินาที */
function lob(s, k, P, T, f, dmg, stg, splash, g = 46) { const v = new V3((T.x - P.x) / f, (T.y - P.y + .5 * g * f * f) / f, (T.z - P.z) / f); Gm.proj.push({ s, k, q: { range: 999, splash }, p: P, d: v.clone().normalize(), v, g, sp: 1, life: f + 1.5, go: 0, dmg, stg, c: [1, .6, .25], sz: 2.6 }); FX.ring(T.x, T.y + .3, T.z, splash, splash * .92, f, Gm.me && s.team !== Gm.me.team ? [1, .2, .12] : [.2, 1, .7], .9); FX.muzzle(P, v.clone().normalize(), [1, .6, .3], 2); SND.shot('bazooka', P); }

function bossHurt(u, dmg, stg, s, o, raw) {
  if (u.act === 'die' || u.act === 'intro') return; u.ap -= dmg; u.flash = Math.min(1, u.flash + .5); const k = o.part, P = u.B.parts[k];
  if (P && P.hp < 1e8 && u.parts[k] > 0) { u.parts[k] -= raw; if (u.parts[k] <= 0) { const h = u.m.hit[k], q = h[0].getWorldPosition(new V3()); FX.boom(q, 13); FX.chunks(q, 26, 26, [.3, .32, .3], 2.6); UI.part(u, k); bossBreak(u, k); } }
  if (u.maxAcs < 1e8 && u.act !== 'kneel') { u.acs += stg; u.acsW = 3; if (u.acs >= u.maxAcs) { u.acs = 0; u.maxAcs *= 1.25; if (s === Gm.me) Gm.stat.st++; u.kneelT = 6; bossSet(u, 'kneel'); UI.call('STAGGER', 'แกนพลังเปิด ยิงเลย!', '#ffd34d'); } }
  if (!u.rage && u.ap < u.maxAp * .5 && u.act !== 'kneel') { u.rage = true; bossSet(u, 'roar'); UI.radio('มันเข้าสู่ภาวะคลั่งแล้ว ท่าจะถี่ขึ้น ระวังตัว!'); if (Gm.host) for (let i = 0; i < 3; i++) spawnMob('drone', ring(u.pos, 40)); }
  if (u.ap <= 0) { u.ap = 0; bossSet(u, 'die'); Net.ev(['k', u.id, s ? s.id : 0, o.k || '', 0]); onKill(u.id, s ? s.id : 0, o.k || '', 0); }
}
function bossBreak(u, k) {
  const n = u.B.hud.filter(q => u.parts[q] <= 0).length, kn = T => { u.kneelT = T; bossSet(u, 'kneel'); };
  if (u.bt === 'yak') { if (k[0] === 'l') kn(8.5); else if (['slam', 'sweep', 'gun'].includes(u.act)) { bossSet(u, 'walk'); u.cd = 1.5; } }
  if (u.bt === 'naga') kn(9.5); if (u.bt === 'crab' && n % 2 === 0) kn(10); if (u.bt === 'hong' && n === 4) { kn(12); u.vel.y = -4; }
}
