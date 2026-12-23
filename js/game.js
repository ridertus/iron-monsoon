/* ============================================================
   game.js : กติกาการต่อสู้ทั้งหมด (ไม่ยุ่งกับหน้าจอหรือเน็ต)
   แนวคิด "เจ้าของ": แต่ละยูนิตมีเครื่องที่เป็นเจ้าของ (u.local)
     - เจ้าของคำนวณการเคลื่อนที่ เกราะ และสถานะเซของตัวเอง
     - คนยิงเป็นคนตัดสินว่าโดน / ถ้าบอทหรือบอสยิง ฝ่ายโดนเป็นคนตัดสิน
   ตอนย้ายไป Roblox ให้เปลี่ยนส่วนนี้ให้ Server เป็นคนตัดสินแทน
   ============================================================ */
const Gm = {
  units: [], proj: [], domes: [], bits: [], pools: [], mines: [], me: null, on: false, host: true, online: false, mode: null, t: 0, slow: 1, diff: 'normal',
  g: { phase: 'idle', t: 0, sA: 0, sB: 0, wave: 0, res: 3, rest: 0, win: 0 }, nid: 1, stat: { dmg: 0, k: 0, d: 0, st: 0 },
};
const tmp = new V3(), tmp2 = new V3(), tmp3 = new V3(), tmp4 = new V3();
const uById = id => Gm.units.find(u => u.id === id);
const foes = (a, b) => a.team !== b.team;
const ctr = (u, o) => u.kind === 'boss' ? (u.m && u.m.ctr ? u.m.ctr.getWorldPosition(o || new V3()) : (o || new V3()).copy(u.pos).setY(28)) : (o || new V3()).copy(u.pos).setY(u.pos.y + u.h * .58);
const canHit = (s, t) => s.ai ? t.local : s.local;
const dirOf = (yaw, pit, o) => { const c = Math.cos(pit); return (o || new V3()).set(Math.sin(yaw) * c, Math.sin(pit), Math.cos(yaw) * c); };

/* ---------- สร้างยูนิต ---------- */
function mkUnit(o) {
  const u = Object.assign({
    id: 'u' + Gm.nid++, kind: 'mech', team: 0, name: '', ai: false, local: true, paint: 0, pos: new V3(), vel: new V3(), yaw: 0, aimYaw: 0, pitch: 0, ground: true, dead: false, isPilot: false,
    acs: 0, stagT: 0, downT: 0, immT: 0, invT: 0, acsW: 0, enLock: 0, enW: 0, qbT: 0, qbCd: 0, landT: 0, siege: 0, scanT: 0, jamT: 0, diveT: 0, zip: null, scope: false, ab: false, od: 0, odT: 0, burn: 0, skCd: 0, veilT: 0, veilHit: false, flash: 0, fireHot: 0, swing: 0, swingT: 1, combo: 0, comboW: 0, block: false, blockT: 0, callT: 0, respT: 0, healT: 0,
    aimP: new V3(), tgt: null, seed: Math.random() * 99, c: { x: 0, y: 0, jump: false, qb: false, ab: false, R: false, L: false, B: false, sk: false, od: false, rel: false, ej: false }, pc: {}, cnt: { R: 0, L: 0, B: 0, C: 0, S: 0, Q: 0, Z: 0 }, k: 0, d: 0, dmg: 0,
  }, o);
  setForm(u); u.id = o.id || u.id; Gm.units.push(u); return u;
}
function setForm(u) { /* ตั้งค่าพลังตามชนิดและโครง */
  if (u.kind === 'mech') {
    const F = u.F = FRAMES[u.frame]; u.maxAp = F.ap; u.maxAcs = F.acs; u.enMax = F.enMax; u.r = F.r; u.h = F.h; u.load = u.load || { R: 'rifle', L: 'saber', B: 'missile' };
    u.w = {}; for (const s of ['R', 'L', 'B']) { const k = u.load[s], q = WEAPONS[k]; u.w[s] = { k, W: q, ammo: q.mag || 1, rel: 0, cd: 0, heat: 0, oh: false, chg: 0, spin: 0, h: false }; } u.wl = u.w.L.W; u.wlk = u.load.L;
    if (u.isPilot) { u.maxAp = RULES.pilotHp; u.r = .8; u.h = 2.4; u.enMax = 100; }
  } else if (u.kind === 'boss') { const B = u.B = BOSSES[u.bt] || BOSSES.yak; u.maxAp = B.hp; u.maxAcs = B.acs; u.r = B.r; u.h = B.h; u.enMax = 1; u.parts = {}; u.pmax = {}; for (const k in B.parts) u.parts[k] = u.pmax[k] = B.parts[k].hp; u.act = 'intro'; u.actT = 0; u.name = B.th; u.isBoss = true; }
  else { const M = MOBS[u.kind]; u.maxAp = M.ap; u.maxAcs = M.acs; u.r = M.r; u.h = M.h; u.enMax = 1; u.name = M.th; }
  if (u.kind === 'mech' && F0(u)) { u.isBoss = u.ace = true; u.name = BOSSES.ace.th; } u.ap = u.maxAp; u.en = u.enMax; if (u.hpMul) { u.maxAp *= u.hpMul; u.ap = u.maxAp; }
}
const F0 = u => u.frame === 'saming';
function model(u) {
  const key = u.isPilot ? 'p' + u.paint : u.kind === 'mech' ? [u.frame, u.load.R, u.load.L, u.load.B, u.paint].join() : u.kind === 'boss' ? u.bt : u.kind;
  if (u.mk === key) return; unmodel(u); u.mk = key;
  u.m = u.isPilot ? buildPilot(u.paint) : u.kind === 'mech' ? buildMech(u.frame, u.load, u.paint) : u.kind === 'boss' ? BUILD[u.bt]() : buildMob(u.kind);
  if (Gm.me && u !== Gm.me && !u.isPilot && u.kind === 'mech') u.m.mat.u.uRim.value.setRGB(...(u.team === Gm.me.team ? [.18, .6, .5] : [.95, .26, .2]));
  W.scene.add(u.m.root); if (u.m.S.blade) u.trail = FX.trail(WEAPONS[u.load.L].col);
}
function freeM(m) { W.scene.remove(m.root); m.root.traverse(o => { if (o.geometry && o.material !== FLAME && !PISG.includes(o.geometry)) o.geometry.dispose(); }); m.mat.dispose(); }
function unmodel(u) { if (u.m) { freeM(u.m); u.m = null; u.mk = null; } if (u.trail) { u.trail.free(); u.trail = null; } }
function rmUnit(u) { unmodel(u); if (u.husk) { freeM(u.husk.m); u.husk = null; } const i = Gm.units.indexOf(u); if (i >= 0) Gm.units.splice(i, 1); }
function revive(u, p, yaw) { u.isPilot = false; u.dead = false; setForm(u); u.pos.copy(p); u.vel.set(0, 0, 0); u.yaw = u.aimYaw = yaw; u.pitch = 0; u.acs = u.stagT = u.downT = u.veilT = u.burn = u.swing = 0; u.ab = false; u.invT = 3; u.callT = u.respT = 0; u.deadFx = false; u.siege = u.scanT = u.jamT = u.diveT = 0; u.zip = null; u.scope = false; if (u.husk) { freeM(u.husk.m); u.husk = null; } }

/* ============================================================
   การเคลื่อนที่ของหุ่น
   ============================================================ */
function stepMech(u, dt) {
  const F = u.F, c = u.c, pc = u.pc, R = RULES, press = k => c[k] && !pc[k];
  for (const k of ['invT', 'immT', 'enLock', 'enW', 'qbT', 'qbCd', 'landT', 'burn', 'skCd', 'veilT', 'comboW', 'siege', 'scanT', 'jamT', 'diveT']) if (u[k] > 0) u[k] -= dt;
  if (u.stagT > 0) { u.stagT -= dt; if (u.stagT <= 0) { u.immT = R.stagImmune; u.acs = 0; } }
  if (u.downT > 0) { u.downT -= dt; if (u.downT <= 0) { u.invT = R.wakeInv; u.immT = R.stagImmune; u.acs = 0; } }
  if (u.odT > 0) { u.odT -= dt; if (u.odT <= 0) { u.burn = R.odBurn; u.en = 0; u.enLock = R.odBurn; } }
  if (u.healT > 0) { u.healT -= dt; heal(u, WEAPONS.heal.heal / WEAPONS.heal.dur * dt); }
  if (u.acsW > 0) u.acsW -= dt; else if (u.stagT <= 0) u.acs = Math.max(0, u.acs - u.maxAcs * R.acsDecay * dt);
  const can = u.stagT <= 0 && u.downT <= 0, od = u.odT > 0;
  /* ทิศที่อยากไป */
  const s = Math.sin(u.aimYaw), q = Math.cos(u.aimYaw); let wx = -q * c.x + s * c.y, wz = s * c.x + q * c.y; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; } if (!can) wx = wz = 0;
  let sp = F.speed * (od ? 1.2 : 1) * (u.block ? .55 : 1) * (u.landT > 0 ? .3 : 1) * (u.veilT > 0 ? 1.2 : 1) * (u.burn > 0 ? .75 : 1) * (u.w.R.W.slow && u.w.R.h && u.w.R.ammo > 0 ? u.w.R.W.slow : 1) * (u.frame === 'chalawan' && W.wet(u.pos.y) ? 1.15 : 1);
  if (u.siege > 0) { wx = wz = 0; sp = 0; }
  if (u.swing > 0) sp *= .25;
  const useE = n => { u.en -= n * (od ? .35 : 1); u.enW = R.enDelay; if (u.en <= 0) { u.en = 0; u.enLock = R.enLock; u.ab = false; if (u === Gm.me) SND.warn(); } };
  const eok = u.en > 0 && u.enLock <= 0;
  if (u.zip && (!can || press('qb'))) u.zip = null; const free = can && u.siege <= 0 && u.diveT <= 0;
  if (free && press('qb') && u.qbCd <= 0 && eok) {
    useE(R.qbCost); u.qbT = R.qbTime; u.qbCd = R.qbCd; let dx = wx, dz = wz; if (wl < .1) { dx = -s; dz = -q; } const l = Math.hypot(dx, dz) || 1; u.vel.x = dx / l * R.qbSpeed * (F.speed / 31); u.vel.z = dz / l * R.qbSpeed * (F.speed / 31); if (!u.ground) u.vel.y = Math.max(u.vel.y * .3, 1.5); u.cnt.Q++; qbFx(u);
  }
  if (free && press('ab')) { if (u.ab) u.ab = false; else if (eok && u.en > 12) { u.ab = true; u.ramT = 0; useE(6); u.cnt.Q++; qbFx(u); } }
  if (!can || u.swing > 0 || (u.ab && c.y < -.5)) u.ab = false; const GV = R.gravity * W.map.grav;
  if (u.zip) { /* ตะขอดึง หรือกระโจนทุบ */
    const z = u.zip; z.t -= dt; if (z.tg && !z.tg.dead) ctr(z.tg, z.p); const d = tmp.subVectors(z.p, ctr(u, tmp2)), l = d.length(); d.multiplyScalar(1 / (l || 1)); u.ab = false; u.vel.copy(d).multiplyScalar(z.slam ? 96 : 92); if (z.slam && l > 14) u.vel.y += clamp(z.t * 26, 0, 22); u.ground = false; if (l < 7 + (z.tg ? z.tg.r : 0) || z.t <= 0) { u.zip = null; u.vel.multiplyScalar(.12); u.vel.y = z.slam ? 4 : 13; if (z.slam) { u.cnt.Z++; slam(u, 15, 1050, 760); } }
  } else if (u.diveT > 0) { /* ดำดิ่ง: พุ่งต่ำติดพื้น */
    const f = wl > .1 ? [wx, wz] : [s, q], v = 60 * (od ? 1.2 : 1); u.vel.x = damp(u.vel.x, f[0] * v, 6, dt); u.vel.z = damp(u.vel.z, f[1] * v, 6, dt); u.vel.y -= GV * 1.6 * dt; if (u.ground) dirt(u.pos.x, u.pos.z, 2, 2.6, u.pos.y); u.bite = u.bite || {}; for (const t of Gm.units) if (foes(u, t) && !t.dead && t.invT <= 0 && !u.bite[t.id] && canHit(u, t) && (t.kind === 'boss' ? partNear(t, ctr(u, tmp), 9) : t.pos.distanceTo(u.pos) < u.r + t.r + 3)) { u.bite[t.id] = 1; hurt(u, t, 950, 560, { kick: 1, k: 'bite', part: t.kind === 'boss' ? partNear(t, ctr(u, tmp), 9) : null }); FX.boom(ctr(t, new V3()), 4, [.7, 1, .5]); SND.clang(t.pos); if (t.local && t.kind !== 'boss') t.vel.addScaledVector(tmp.set(f[0], .4, f[1]), 30); }
  } else if (u.ab) {
    const d = dirOf(u.aimYaw, clamp(u.pitch + (c.jump ? .5 : 0), -.7, .8), tmp); const v = R.abSpeed * (F.speed / 31) * (od ? 1.2 : 1), k = 1 - Math.exp(-5 * dt); d.x += wx * .35; d.z += wz * .35;
    u.vel.x += (d.x * v - u.vel.x) * k; u.vel.y += (d.y * v + 3 - u.vel.y) * k; u.vel.z += (d.z * v - u.vel.z) * k; useE(R.abCost * dt); if (u.ground) { u.ground = false; u.pos.y += .3; } ram(u);
  } else {
    if (u.qbT <= 0) { const k = 1 - Math.exp(-(u.ground ? (wl > .1 ? 7 : 9) : 3.6) * dt); u.vel.x += (wx * sp - u.vel.x) * k; u.vel.z += (wz * sp - u.vel.z) * k; }
    if (can && c.jump && u.landT <= 0 && u.siege <= 0) {
      if (u.ground && press('jump')) { u.vel.y = 17; u.ground = false; if (u.m) { FX.splash(u.pos.x, u.pos.z, 2); SND.qb(u.pos); } }
      else if (!u.ground && eok) { u.vel.y = damp(u.vel.y, F.climb * (od ? 1.25 : 1), 4, dt); useE(25 * dt); }
      else u.vel.y -= GV * dt;
    } else u.vel.y -= GV * dt * (u.swing > 0 ? .25 : u.vel.y < -4 && can && eok ? .72 : 1);
    if (u.vel.y < -50) u.vel.y = -50;
  }
  move(u, dt);
  /* พลังงาน */
  if (u.enW <= 0 && !u.ab) u.en = Math.min(u.enMax, u.en + F.enGen * (u.ground ? 1.25 : .4) * (u.block ? .3 : 1) * (od ? 3 : 1) * dt);
  /* ตัวหันตามเป้า */
  const yk = 1 - Math.exp(-(can ? 14 : 2) * dt); if (u.diveT > 0) u.yaw += wrapA(Math.atan2(u.vel.x, u.vel.z) - u.yaw) * yk; else u.yaw += wrapA(u.aimYaw - u.yaw) * yk;
  /* อาวุธ */
  const rt = dt / (od ? R.odRate : 1) * (u.siege > 0 ? 1.6 : 1); u.scope = false; const armed = can && u.diveT <= 0; for (const sl of ['R', 'L', 'B']) weapon(u, sl, armed && !(u.swing > 0 && sl !== 'L') && c[sl], rt, armed);
  if (press('rel') && can) for (const sl of ['R', 'L']) { const w = u.w[sl]; if (w.W.mag && w.ammo < w.W.mag && w.rel <= 0) w.rel = w.W.rel; }
  if (press('sk') && can && u.skCd <= 0) { u.skCd = F.skillCd; u.cnt.S++; skill(u); }
  if (press('od') && can && u.od >= 1 && u.odT <= 0) { u.od = 0; u.odT = R.odTime; u.en = u.enMax; u.enLock = 0; u.burn = 0; odFx(u); }
  if (u.ace) aceStep(u); if (u.fireHot > 0) u.fireHot -= dt; if (u.flash > 0) u.flash -= dt * 7;
  Object.assign(pc, c);
}
/* เอซ: ช่วงครึ่งหลังเปิด Overdrive ถาวร */
function aceStep(u) { const r = u.ap / u.maxAp; if (!u.ph2 && r < .68) { u.ph2 = 1; u.skCd = 0; const p = ctr(u, new V3()); FX.sphere(p, 3, 34, .6, [1, .35, .15], 2, 2); SND.roar(p, 1.4); u.stagT = 0; u.immT = 5; UI.radio('มันเอาจริงแล้ว! อย่ายืนนิ่งให้มันกระโจนใส่'); } if (u.ph2 && r < .36) { if (u.ph2 < 2) { u.ph2 = 2; odFx(u); UI.radio('Overdrive ถาวร! เหลืออีกนิดเดียว'); } u.odT = 5; } if (u.skCd > 4.5 && u.ph2) u.skCd = 4.5; }
/* ทุบพื้นเป็นวงกว้าง */
function slam(u, r, dmg, stg) { const p = u.pos.clone(); p.y = Math.max(W.ground(p.x, p.z, p.y + 1), p.y - 6); FX.boom(p.clone().setY(p.y + 1.5), r * .6, [1, .75, .4]); FX.ring(p.x, p.y + .3, p.z, 2, r * 1.15, .6, [1, .75, .4], 1); SND.boom(p, 9); for (let i = 0; i < 4; i++) dirt(p.x, p.z, r * .5, 3, p.y); for (const t of Gm.units) if (foes(u, t) && !t.dead && t.invT <= 0 && canHit(u, t)) { if (t.kind === 'boss') { const k = partNear(t, ctr(u, tmp), r * .7); if (k) hurt(u, t, dmg, stg, { k: 'slam', part: k, melee: 1 }); } else if (t.pos.distanceTo(p) < r + t.r) { hurt(u, t, dmg, stg, { k: 'slam', melee: 1 }); if (t.local) { const d = tmp.subVectors(t.pos, p).setY(0).normalize(); t.vel.set(d.x * 26, 13, d.z * 26); t.ground = false; } } } if (u.local) for (const b of W.blds) if (!b.dead && Math.hypot(b.x - p.x, b.z - p.z) < r + b.w * .5 && p.y < b.by + b.h) hitBld(b, dmg * 1.4, u); }
/* ตกขอบแมพอวกาศ */
function fell(u) { if (u.isPilot) { u.ap *= .6; u.pos.copy(u.safe || new V3(0, 0, 0)); u.pos.y += 4; u.vel.set(0, 0, 0); u.invT = 1.5; if (u === Gm.me) UI.note('สายนิรภัยดึงกลับขึ้นชานแล้ว'); return; } u.ap -= 1800; u.flash = 1; if (u === Gm.me) UI.note('ตกขอบ! เสียเกราะ 1,800'); if (u.ap <= 0) { u.pos.copy(u.safe || new V3(0, 8, 0)); die(u, u.hurtBy, { k: 'fall' }); return; } u.pos.copy(u.safe || new V3(0, 0, 0)); u.pos.y += 14; u.vel.set(0, 0, 0); u.ab = false; u.zip = null; u.invT = 1.2; FX.sphere(ctr(u), 2, 12, .5, [.4, .9, 1], 2, 1.5); }
function move(u, dt) {
  const v = u.vel, n = Math.max(1, Math.ceil(v.length() * dt / 1.6)), h = dt / n; let g = RULES.street, wall = false; const was = u.ground, vy = v.y;
  for (let i = 0; i < n; i++) { u.pos.addScaledVector(v, h); g = W.collide(u.pos, v, u.r, u.h, u.isPilot ? .8 : 1.6); wall = wall || W.wallHit; if (u.pos.y <= g && v.y <= 0) { u.pos.y = g; v.y = 0; u.ground = true; } }
  if (u.pos.y > g + .25) u.ground = false; else if (v.y <= 0) { u.pos.y = Math.max(u.pos.y, g); u.ground = true; }
  if (W.map.void) { if (u.ground && u.pos.y > -40) (u.safe || (u.safe = new V3())).lerp(u.pos, u.safe.lengthSq() ? .06 : 1); if (u.pos.y < -48) return fell(u); }
  if (u.pos.y > 96) { u.pos.y = 96; v.y = Math.min(0, v.y); } const l = Math.hypot(u.pos.x, u.pos.z); if (l > RULES.arena) { u.pos.x *= RULES.arena / l; u.pos.z *= RULES.arena / l; }
  u.wall = wall; if (!was && u.ground && vy < -9) landed(u, -vy);
}
function landed(u, imp) { const k = clamp((imp - 9) / 34, 0, 1), y = u.pos.y; if (!u.isPilot && u.kind === 'mech') { u.landT = .08 + k * .2; SND.step(u.pos, .7 + k * .5); if (W.wet(y)) { FX.splash(u.pos.x, u.pos.z, 2.4 + k * 3); FX.ring(u.pos.x, Math.max(.15, y + .2), u.pos.z, 2, 13 + k * 12, 1.1, [.5, .56, .52], .55); } else FX.puff(tmp.set(u.pos.x, y + .5, u.pos.z), 6, 3.4, W.map.dustC || [.32, .32, .29], 1.1, 2.4, .45); if (u === Gm.me) FX.shake = Math.max(FX.shake, .15 + k * .6); } }
function qbFx(u) { SND.qb(u.pos); const c = ctr(u, tmp2); for (let i = 0; i < 9; i++) FX.fire.emit(c.x + rnd(-1.5, 1.5), c.y + rnd(-1, 2), c.z + rnd(-1.5, 1.5), -u.vel.x * .35 + rnd(-5, 5), rnd(-4, 4), -u.vel.z * .35 + rnd(-5, 5), [.45, 1, 1.2], .28, 2.4, .3, 1, 0, 3); if (W.wet(u.pos.y)) FX.splash(u.pos.x, u.pos.z, 2.2); else if (u.ground) dirt(u.pos.x, u.pos.z, 1, 2.4, u.pos.y); if (u === Gm.me) FX.shake = Math.max(FX.shake, .22); }
function odFx(u) { FX.sphere(ctr(u), 2, 24, .6, [1, .6, .2], 2, 2); FX.spark(ctr(u), 40, [1, .7, .3], 44, .7, .8); SND.od(); if (u === Gm.me) UI.call('OVERDRIVE', 'ปลดลิมิต', '#ffb13d'); }
/* พุ่งชน (Boost Kick) */
function ram(u) { u.ramT = Math.max(0, (u.ramT || 0)); for (const t of Gm.units) { if (!foes(u, t) || t.dead || t.invT > 0 || t.kind === 'boss' || !canHit(u, t)) continue; if (t.pos.distanceTo(u.pos) < u.r + t.r + 2.2) { hurt(u, t, RULES.ramDmg, RULES.ramStg, { kick: 1, k: 'kick' }); u.ab = false; const d = tmp3.subVectors(u.pos, t.pos).setY(0).normalize(); u.vel.set(d.x * 24, 13, d.z * 24); FX.boom(ctr(t, tmp4), 3, [1, .8, .5]); SND.clang(t.pos); return; } } }

/* ============================================================
   อาวุธ
   ============================================================ */
function tipOf(u, sl) { const m = u.m, o = new V3(); const t = m && (sl === 'B' ? m.S.tipB : sl === 'L' ? m.S.tipL : m.S.tipR) || (m && m.S.tipR); if (t) { t.getWorldPosition(o); return o; } return ctr(u, o); }
function weapon(u, sl, held, dt, can) {
  const w = u.w[sl], q = w.W, edge = held && !w.h, rel = !held && w.h; if (w.cd > 0) w.cd -= dt; w.h = held;
  if (q.type === 'gun') {
    if (w.rel > 0) { w.rel -= dt; if (w.rel <= 0) w.ammo = q.mag; }
    if (q.spin) { w.spin = clamp(w.spin + (held && w.rel <= 0 ? dt / q.spin : -dt * 1.4), 0, 1); if (w.spin < 1) return; }
    if (w.bq > 0) { w.bt -= dt; if (w.bt <= 0 && w.ammo > 0) { w.bq--; w.bt = .06; w.ammo--; u.cnt[sl]++; fire(u, sl); if (w.ammo <= 0) { w.rel = q.rel; w.bq = 0; } } return; }
    if (held && w.cd <= 0 && w.rel <= 0 && (!q.mag || w.ammo > 0)) { if (q.burst) { w.bq = q.burst - 1; w.bt = .06; } w.cd = q.cd || 1 / q.rate; if (q.mag) { w.ammo--; if (w.ammo <= 0) w.rel = q.rel; } u.cnt[sl]++; fire(u, sl); }
  } else if (q.type === 'beam') {
    w.heat = Math.max(0, w.heat - q.cool * dt * (w.oh ? 1.25 : held ? .3 : 1)); if (w.oh && w.heat <= 0) w.oh = false; if (w.oh) { w.chg = 0; return; }
    if (held) { u.fireHot = 1.5; if (edge && w.cd <= 0) { w.cd = 1 / q.rate; w.heat += q.heat; u.cnt[sl]++; fire(u, sl); } w.chg = Math.min(1, w.chg + dt / q.chg); if (w.chg > .25 && u.m && Math.random() < .7) { const p = tipOf(u, sl); FX.fire.emit(p.x + rnd(-1.4, 1.4) * w.chg, p.y + rnd(-1.4, 1.4), p.z + rnd(-1.4, 1.4), 0, 0, 0, [.4, 1.2, 1.4], .14, 1.3 * w.chg + .3, .1); } }
    else { if (rel && w.chg >= 1 && can) { w.cd = .5; w.heat += q.cheat; u.cnt.C++; fire(u, sl, true); } w.chg = 0; }
    if (w.heat >= 100) { w.oh = true; w.heat = 100; if (u === Gm.me) UI.note('บีมไรเฟิลร้อนเกิน'); }
  } else if (q.type === 'snipe') { /* กดค้างชาร์จ ปล่อยยิง */
    if (w.rel > 0) { w.rel -= dt; if (w.rel <= 0) w.ammo = q.mag; w.chg = 0; return; } if (held && w.cd <= 0) { w.chg = Math.min(1, w.chg + dt / q.chg * (u.scanT > 0 ? 2 : 1)); u.fireHot = 1.2; u.scope = w.chg > .12; }
    else { if (rel && can && w.chg > .12) { const f = w.chg >= 1; w.k0 = w.chg; w.cd = .55; w.ammo--; if (w.ammo <= 0) w.rel = q.rel; u.cnt[f ? 'C' : 'R']++; fire(u, sl, f); } w.chg = 0; }
  } else if (q.type === 'hook') { if (edge && w.cd <= 0) { w.cd = q.cd; u.cnt.L++; hook(u, q); }
  } else if (q.type === 'shield') { if (edge) u.blockT = 0; u.block = held && u.en > 0 && u.enLock <= 0; if (u.block) { u.blockT += dt; u.en = Math.max(0, u.en - q.drain * dt); if (u.en <= 0) u.enLock = RULES.enLock; } }
  else if (q.type === 'melee') melee(u, w, q, edge, held, dt, can);
  else if (edge && w.cd <= 0) { w.cd = q.cd; u.cnt.B++; special(u, q); }
}
/* ยิงจริง: ใช้ทั้งฝั่งเจ้าของและฝั่งที่แสดงภาพของคนอื่น */
function fire(u, sl, charged) {
  const w = u.w[sl], q = w.W, p = tipOf(u, sl), n = q.pel || 1; u.fireHot = 1.6; if (sl === 'R') u.recR = q.splash ? 1.3 : q.pel ? 1.1 : charged ? 1.2 : .35; if (sl === 'L') u.recL = .4;
  const sn = q.type === 'snipe', d0 = tmp.subVectors(u.aimP, p); const far = d0.length(); if (far < 3) dirOf(u.aimYaw, u.pitch, d0); else d0.multiplyScalar(1 / far); const c = lin(q.col);
  for (let i = 0; i < n; i++) { const d = d0.clone(), s = q.spread * (u.ground || q.pel ? 1 : 1.3); if (s) { d.x += rnd(-s, s); d.y += rnd(-s, s); d.z += rnd(-s, s); d.normalize(); } Gm.proj.push({ s: u, k: w.k, q, p: p.clone(), d, sp: charged && !sn ? 900 : q.spd, life: q.range * 1.35 / (charged && !sn ? 900 : q.spd), go: 0, dmg: charged ? q.cdmg : sn ? lerp(q.dmg, q.cdmg * .7, w.k0 || 0) : q.dmg, stg: charged ? q.cstg : q.stg, c, beam: q.type === 'beam' || sn, chg: charged && !sn, sn, orb: q.orb, fire: q.fire, hits: q.fire ? {} : null, sz: q.size || (q.pel ? .8 : 1) }); }
  if (!q.fire) FX.muzzle(p, d0, c, charged ? 2.2 : q.splash ? 2 : q.pel ? 1.6 : 1); SND.shot(charged && !sn ? 'beamc' : q.sfx, u === Gm.me ? null : p); if (sn) { FX.beam(p, tmp2.copy(p).addScaledVector(d0, Math.min(far, 300)), .5, [1, .4, .3], .3); }
  if (u === Gm.me) { FX.shake = Math.max(FX.shake, charged ? .5 : q.splash ? .55 : q.pel ? .4 : .09); UI.kick(sn ? .035 : charged || q.splash ? .02 : q.pel ? .016 : .0022); if (q.splash && !u.ground) u.vel.addScaledVector(d0, -14); }
}
/* ตะขอเคเบิล */
function hook(u, q) { const p = tipOf(u, 'L'), d = new V3().subVectors(u.aimP, p).normalize(); u.fireHot = 1.3; u.recL = 1; const o = { s: u, k: 'hook', q, p, d, sp: q.spd, life: q.range / q.spd, go: 0, dmg: q.dmg, stg: q.stg, c: [.8, .9, .9], sz: 1.4, hook: true }; u.hk = o; Gm.proj.push(o); SND.shot('hook', u === Gm.me ? null : p); }
/* ดาบและหอก */
function melee(u, w, q, edge, held, dt, can) {
  if (u.swing > 0) {
    if (!can) { u.swing = 0; return; } const a = 1 - u.swing / u.swingT; u.swing -= dt; const b = 1 - u.swing / u.swingT; u.fireHot = 1;
    const t = u.mt && !u.mt.dead ? u.mt : null; if (b < .62) { let sp = q.lunge * 1.75; if (t) { const d = ctr(t, tmp).sub(ctr(u, tmp2)); if (t.kind === 'boss') d.copy(t.pos).setY(clamp(u.pos.y, 0, 30) + 5).sub(tmp2); const l = d.length(), stop = t.r + 4.4; d.multiplyScalar(1 / (l || 1)); sp = clamp((l - stop) * 9, 0, sp * 1.35); u.aimYaw = u.yaw = Math.atan2(d.x, d.z); u.vel.copy(d).multiplyScalar(sp); } else { const d = dirOf(u.aimYaw, u.pitch * .7, tmp); u.vel.copy(d).multiplyScalar(sp * .55 * (1 - b)); } if (u.ground && u.vel.y < 0) u.vel.y = 0; }
    if (a < .5 && b >= .5) slash(u, q); if (u.trail && u.m && b > .2 && b < .85) u.trail.push(u.m.S.bladeBase.getWorldPosition(tmp), u.m.S.bladeEnd.getWorldPosition(tmp2), u.m.root.position);
    if (u.swing <= 0) { u.combo++; u.comboW = .55; if (u.combo >= q.combo.length) { u.combo = 0; w.cd = q.cd; } } if (edge) u.buf = .3; return;
  }
  if (u.buf > 0) u.buf -= dt; if (u.comboW <= 0 && u.combo > 0) { u.combo = 0; w.cd = q.cd * .6; }
  if ((edge || u.buf > 0) && w.cd <= 0 && can) { u.buf = 0; startSwing(u, q); u.cnt.L++; }
}
function startSwing(u, q) { u.swing = u.swingT = q.t; u.ab = false; const T = u.tgt && !u.tgt.dead && u.tgt.pos.distanceTo(u.pos) < q.lunge + (u.tgt.r || 0) ? u.tgt : null; u.mt = T; if (u.trail) u.trail.pts.length = 0; SND.shot(q.sfx, u === Gm.me ? null : u.pos); }
function slash(u, q) {
  if (q.aoe) { slam(u, q.aoe, q.combo[0].d, q.combo[0].s); if (u === Gm.me) FX.shake = Math.max(FX.shake, .8); return; }
  const h = q.combo[u.combo % q.combo.length], f = dirOf(u.yaw, 0, new V3()), p = ctr(u, new V3()); let any = false; const mul = u.veilHit ? 1.5 : 1;
  for (const t of Gm.units) { if (!foes(u, t) || t.dead || t.invT > 0) continue; let d, part = null; if (t.kind === 'boss') { const r = partNear(t, tmp.copy(p).addScaledVector(f, 5), q.reach + 5); if (!r) continue; part = r; } else { d = ctr(t, tmp).sub(p); const l = d.length(); if (l > q.reach + t.r + 1.5 || (l > 6 && d.normalize().dot(f) < .15)) continue; } any = true; const hp = part ? tmp.copy(p).addScaledVector(f, 6) : ctr(t, tmp); FX.spark(hp, 26, lin(q.col), 36, .4, .9); FX.sphere(hp, 1, 7, .2, lin(q.col), 1.5, 1.6); if (canHit(u, t)) hurt(u, t, h.d * mul, h.s, { melee: 1, last: u.combo === q.combo.length - 1, part, k: u.wlk }); if (t.kind !== 'boss' && t.local && !t.block) t.vel.addScaledVector(f, 16); }
  if (u.local) for (const b of W.blds) if (!b.dead && Math.hypot(clamp(p.x + f.x * 5, b.x - b.w / 2, b.x + b.w / 2) - p.x - f.x * 5, clamp(p.z + f.z * 5, b.z - b.d / 2, b.z + b.d / 2) - p.z - f.z * 5) < 3 && p.y < b.by + b.h && (!b.span || p.y > b.y0 - 4)) hitBld(b, h.d * 1.6, u);
  if (any) { u.veilHit = false; if (u === Gm.me) { FX.shake = Math.max(FX.shake, .6); Gm.hitstop = .07; } SND.clang(p); }
}
/* อาวุธหลังแบบพิเศษ */
function special(u, q) {
  if (q.type === 'missile') { u.volley = { n: q.n, t: 0, q }; }
  else if (q.type === 'drone') { for (let i = 0; i < q.n; i++) Gm.bits.push({ s: u, i, t: q.life, cd: .4 + i * .14, p: ctr(u, new V3()), q }); SND.shot('drone', u.pos); }
  else if (q.type === 'mortar') { const T = u.tgt ? u.tgt.pos : u.aimP, d = Math.min(q.range, Math.hypot(T.x - u.pos.x, T.z - u.pos.z)), f = 1.15 + d / 130; mortar(u, q, q.n, f); }
  else if (q.type === 'mine') { const s = Math.sin(u.aimYaw), c = Math.cos(u.aimYaw); for (let i = 0; i < q.n; i++) { const a = (i - (q.n - 1) / 2) * 6, x = u.pos.x - s * 6 - c * a, z = u.pos.z - c * 6 + s * a, y = Math.max(W.ground(x, z, u.pos.y + 3), -90), m = new THREE.Mesh(MINEG, MINEM); m.position.set(x, Math.max(y, W.map.water ? 0 : y) + .3, z); if (y < -80) continue; W.scene.add(m); Gm.mines.push({ s: u, q, m, p: m.position.clone(), t: q.life, arm: .9 }); } SND.shot('drone', u.pos); }
  else if (q.type === 'turret') { const s = Math.sin(u.aimYaw), c = Math.cos(u.aimYaw), x = u.pos.x + s * 6, z = u.pos.z + c * 6, y = W.ground(x, z, u.pos.y + 3); if (y > -90) { const g = new THREE.Group(); g.add(new THREE.Mesh(TURG[0], MINEM), new THREE.Mesh(TURG[1], MINEM)); g.position.set(x, Math.max(y, W.map.water ? -.4 : y), z); W.scene.add(g); Gm.bits.push({ s: u, i: 0, t: q.life, cd: .8, p: new V3(x, g.position.y + 4, z), q, fix: g }); FX.boom(g.position.clone(), 3, [.4, 1, .8]); } }
  else if (q.type === 'heal') { FX.sphere(ctr(u), 3, q.radius, .8, [.2, 1, .6], 2.5, .9); SND.t({ p: u.pos, f: 520, f2: 1040, d: .5, v: .2 }); for (const t of Gm.units) if (t.kind === 'mech' && !foes(u, t) && !t.dead && t.local && t.pos.distanceTo(u.pos) < q.radius) { t.healT = q.dur; if (t === Gm.me) UI.note('กำลังซ่อมเกราะ'); } }
}
const MINEM = new THREE.MeshLambertMaterial({ vertexColors: true }), _mg = (l) => G.merge(l.map(([g, c]) => { const k = new THREE.Color(c).convertSRGBToLinear(), n = g.attributes.position.count; if (!g.attributes.normal) g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [k.r, k.g, k.b][i % 3]), 3)); return g; }));
const MINEG = _mg([[G.put(G.cyl(1, 1.25, .5, 10), 0, 0, 0), 0x3b4245], [G.put(G.cyl(.5, .6, .3, 8), 0, .35, 0), 0xc2452f]]), TURG = [_mg([[G.put(G.cyl(.9, 1.1, .6, 10), 0, 3.4, 0), 0x565f64], ...[0, 1, 2].map(i => [G.put(G.box(.3, 3.6, .4), Math.sin(i * 2.09) * 1.1, 1.6, Math.cos(i * 2.09) * 1.1, -.5, i * 2.09), 0x2a2f32])]), _mg([[G.put(G.box(1.8, 1.4, 2.2, { c: .2 }), 0, 4.4, 0), 0x7c8a80], [G.put(G.cz(.17, 2.6, 8), .4, 4.5, 2), 0x24292c], [G.put(G.cz(.17, 2.6, 8), -.4, 4.5, 2), 0x24292c]])];
function mortar(u, q, n, f) { u.mq = { n, t: .05, q, f }; u.fireHot = 1.2; }
function stepMortar(u, dt) { const m = u.mq; m.t -= dt; if (m.t > 0) return; m.t = .12; m.n--; const T = u.tgt && !u.tgt.dead ? u.tgt.pos : u.aimP, P = tipOf(u, 'B'), v = u.tgt ? u.tgt.vel : tmp3.set(0, 0, 0), x = T.x + v.x * m.f * .5 + rnd(-6, 6), z = T.z + v.z * m.f * .5 + rnd(-6, 6), y = Math.max(W.ground(x, z, T.y + 6), W.map.void ? -30 : RULES.street); lob(u, 'mortar', P, new V3(x, y, z), m.f, m.q.dmg, m.q.stg, m.q.splash, m.q.g); if (u.local && u.ground) u.recR = .5; if (m.n <= 0) u.mq = null; }
/* ทุ่นระเบิดและบ่อพลาสมา */
function stepHaz(dt) {
  for (let i = Gm.mines.length - 1; i >= 0; i--) { const m = Gm.mines[i]; m.t -= dt; m.arm -= dt; let go = m.t <= 0; if (Math.sin(W.time * 9 + i) > .6) FX.fire.emit(m.p.x, m.p.y + .6, m.p.z, 0, 0, 0, foes(m.s, Gm.me || m.s) ? [1, .2, .1] : [.2, 1, .6], .06, 1.6, .8); if (m.arm <= 0 && !go) for (const t of Gm.units) if (foes(m.s, t) && !t.dead && t.kind !== 'boss' && ctr(t, tmp).distanceTo(m.p) < 6.5 + t.r) { go = true; break; } if (go) { W.scene.remove(m.m); Gm.mines.splice(i, 1); if (m.t > 0) { FX.boom(m.p, m.q.splash); for (const t of Gm.units) if (foes(m.s, t) && !t.dead && t.invT <= 0 && canHit(m.s, t) && t.kind !== 'boss' && ctr(t, tmp).distanceTo(m.p) < m.q.splash + t.r) hurt(m.s, t, m.q.dmg, m.q.stg, { k: 'mine' }); } } }
  for (let i = Gm.pools.length - 1; i >= 0; i--) { const p = Gm.pools[i]; p.t -= dt; p.cd -= dt; if (p.t <= 0) { Gm.pools.splice(i, 1); continue; } const a = rnd(6.28), r = Math.sqrt(Math.random()) * p.r; FX.fire.emit(p.p.x + Math.cos(a) * r, p.p.y + .3, p.p.z + Math.sin(a) * r, 0, rnd(2, 6), 0, p.c, .6, 2.6, .4); if (Math.random() < .1) FX.ring(p.p.x, p.p.y + .25, p.p.z, p.r * .9, p.r, .4, p.c, .5); if (p.cd <= 0) { p.cd = .25; for (const t of Gm.units) if (foes(p.s, t) && !t.dead && t.invT <= 0 && t.kind !== 'boss' && canHit(p.s, t) && Math.hypot(t.pos.x - p.p.x, t.pos.z - p.p.z) < p.r + t.r * .5 && Math.abs(t.pos.y - p.p.y) < 4) hurt(p.s, t, p.dps * .25, p.dps * .1, { k: 'pool' }); } }
}
function volley(u, dt) { const v = u.volley; if (!v) return; v.t -= dt; if (v.t <= 0) { v.t = .075; v.n--; const p = tipOf(u, 'B'), side = v.n % 2 ? 1 : -1, f = dirOf(u.aimYaw, .75 + rnd(-.2, .2), new V3()); f.x += -Math.cos(u.aimYaw) * side * .6; f.z += Math.sin(u.aimYaw) * side * .6; f.normalize(); p.y += 1; missile(u, v.q, 'missile', p, f, u.tgt); u.fireHot = 1.2; if (v.n <= 0 || u.dead) u.volley = null; } }
function missile(u, q, k, p, d, t) { Gm.proj.push({ s: u, k, q, p: p.clone(), d, sp: q.spd * .5, vm: q.spd, life: 5.2, go: 0, dmg: q.dmg, stg: q.stg, c: [1, .5, .2], t, turn: q.turn, sz: 1.3, ms: true, sm: 0 }); SND.shot('missile', u === Gm.me ? null : p); }
/* โดรนช่วยยิง */
function stepBits(dt) {
  for (let i = Gm.bits.length - 1; i >= 0; i--) {
    const b = Gm.bits[i], u = b.s; b.t -= dt; if (b.t <= 0 || !b.fix && (u.dead || u.isPilot)) { if (b.fix) W.scene.remove(b.fix); Gm.bits.splice(i, 1); continue; } if (b.fix) { if (b.t < .1) { W.scene.remove(b.fix); FX.boom(b.p, 3); Gm.bits.splice(i, 1); continue; } } const a = W.time * 2.2 + b.i * 1.57; if (!b.fix) { tmp.set(u.pos.x + Math.cos(a) * 6, u.pos.y + 11 + Math.sin(a * 2) * 1.2, u.pos.z + Math.sin(a) * 6); b.p.lerp(tmp, 1 - Math.exp(-7 * dt)); FX.fire.emit(b.p.x, b.p.y, b.p.z, 0, 0, 0, [.55, 1, .3], .09, 2.2, 1); } b.cd -= dt;
    let t = u.tgt; if (!t || t.dead || b.fix) { t = null; let q = b.q.range; for (const x of Gm.units) if (foes(u, x) && !x.dead && x.veilT <= 0) { const l = x.pos.distanceTo(b.p); if (l < q) { q = l; t = x; } } } if (b.fix && t) { const g = b.fix.children[1]; g.rotation.y += wrapA(Math.atan2(t.pos.x - b.p.x, t.pos.z - b.p.z) - g.rotation.y) * (1 - Math.exp(-9 * dt)); } if (b.cd <= 0 && t && t.pos.distanceTo(b.p) < b.q.range) { b.cd = b.fix ? .13 : .42; const e = ctr(t, tmp2); if (W.los(b.p, e)) { FX.beam(b.p, e, .16, [.6, 1, .3], .1); FX.spark(e, 3, [.6, 1, .3], 12, .2, .4); SND.shot('drone', b.p); if (canHit(u, t)) hurt(u, t, b.q.dmg, b.q.stg, { k: 'drone', part: t.kind === 'boss' ? partNear(t, b.p, 200) || 'body' : null }); } }
  }
}
const nearest = (u, R) => { let b = null, d = R; for (const t of Gm.units) if (foes(u, t) && !t.dead && t.veilT <= 0 && !t.cut) { const l = t.pos.distanceTo(u.pos) + (t.isPilot ? 60 : 0); if (l < d) { d = l; b = t; } } return b; };

/* สกิลประจำโครง */
function skill(u) {
  const p = ctr(u, new V3()), k = u.F.skill;
  if (k === 'roar') { FX.sphere(p, 3, 30, .55, [1, .7, .25], 2, 1.9); FX.ring(u.pos.x, Math.max(.2, u.pos.y + .3), u.pos.z, 3, 32, .7, [1, .7, .3], 1); SND.roar(u === Gm.me ? null : p, 1.5); FX.shake = Math.max(FX.shake, .8 * (1 - W.cam.position.distanceTo(p) / 120)); for (const q of Gm.proj) if (foes(q.s, u) && q.ms && q.p.distanceTo(p) < 40) { q.life = 0; FX.spark(q.p, 8, [1, .6, .2]); } for (const t of Gm.units) if (foes(u, t) && !t.dead && t.pos.distanceTo(u.pos) < 28 + t.r && canHit(u, t)) { hurt(u, t, 380, 640, { k: 'roar' }); if (t.local && t.kind !== 'boss') t.vel.addScaledVector(tmp.subVectors(t.pos, u.pos).setY(4).normalize(), 38); } }
  if (k === 'veil') { u.veilT = 3; u.veilHit = true; for (let i = 0; i < 40; i++) FX.fire.emit(p.x + rnd(-2, 2), p.y + rnd(-4, 4), p.z + rnd(-2, 2), rnd(-6, 6), rnd(0, 6), rnd(-6, 6), [1, .35, .7], .6, 1.2, .1); SND.t({ p: u.pos, f: 1400, f2: 300, d: .5, v: .18 }); }
  if (k === 'scan') { u.scanT = 7; FX.sphere(p, 3, 60, .9, [1, .4, .3], 3, .8); SND.t({ p: u === Gm.me ? null : u.pos, f: 500, f2: 1700, d: .5, v: .16 }); }
  if (k === 'siege') { u.siege = 7; u.vel.set(0, Math.min(0, u.vel.y), 0); SND.step(u.pos, 1.5); FX.shake = Math.max(FX.shake, .5 * clamp(1 - W.cam.position.distanceTo(p) / 100, 0, 1)); for (let i = 0; i < 4; i++) dirt(u.pos.x, u.pos.z, 4, 3, u.pos.y); mortar(u, WEAPONS.mortar, 6, 1.9); }
  if (k === 'pounce') { const t = u.tgt && !u.tgt.dead && u.tgt.pos.distanceTo(u.pos) < 95 ? u.tgt : null; SND.qb(u.pos); FX.sphere(p, 2, 10, .3, [1, .7, .4], 2, 1.4); if (u.local) u.zip = { p: t ? ctr(t, new V3()) : p.clone().addScaledVector(dirOf(u.aimYaw, Math.max(-.1, u.pitch)), 46), tg: t && t.kind !== 'boss' ? t : null, t: t ? 1.15 : .6, slam: true }; }
  if (k === 'jam') { FX.sphere(p, 4, 48, .8, [.45, .55, 1], 2.6, 1.6); FX.ring(u.pos.x, Math.max(.2, u.pos.y + .3), u.pos.z, 4, 48, .8, [.5, .6, 1], 1); SND.t({ p: u === Gm.me ? null : u.pos, f: 1800, f2: 90, d: .8, v: .3, ty: 'square' }); for (const q of Gm.proj) if (foes(q.s, u) && q.ms && q.p.distanceTo(p) < 50) { q.life = 0; FX.spark(q.p, 6, [.5, .6, 1]); } for (const t of Gm.units) if (foes(u, t) && !t.dead && t.pos.distanceTo(u.pos) < 48) { if (canHit(u, t)) hurt(u, t, 180, 260, { k: 'jam', part: 'body' }); if (t.local && t.kind !== 'boss') { t.jamT = 6; if (t.kind === 'mech' && !t.isPilot) { t.en = 0; t.enLock = 1.6; t.ab = false; if (t === Gm.me) { In.lock = null; UI.note('โดนรบกวนสัญญาณ! ล็อกเป้าไม่ได้ 6 วินาที'); } } } } }
  if (k === 'dive') { u.diveT = 2.4; u.bite = {}; SND.n({ p: u.pos, f: 900, f2: 200, d: .8, v: .5 }); for (let i = 0; i < 5; i++) dirt(u.pos.x, u.pos.z, 4, 3.4, u.pos.y); }
  if (k === 'dome') { const g = new THREE.Mesh(new THREE.SphereGeometry(16, 28, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(...(Gm.me && u.team !== Gm.me.team ? [1, .35, .25] : [.3, 1, .75])) }, a: { value: 1 }, hit: { value: 0 } }, vertexShader: 'varying float e; varying vec3 q; void main(){ q=position; vec4 p=modelViewMatrix*vec4(position,1.); e=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float t,a,hit; uniform vec3 c; varying float e; varying vec3 q; void main(){ vec2 u=vec2(atan(q.z,q.x)*8.,q.y*.75); vec2 g=abs(fract(u+vec2(0.,t*.1))-.5); float l=smoothstep(.44,.5,max(g.x,g.y)); gl_FragColor=vec4(c*a*(pow(e,2.2)*.8+l*.16+.03+hit*.35),1.); }' })); g.position.copy(u.pos); g.layers.set(1); W.scene.add(g); Gm.domes.push({ s: u, p: u.pos.clone(), r: 16, t: 7, m: g }); SND.t({ p: u.pos, f: 220, f2: 660, d: .6, v: .3 }); FX.sphere(p, 4, 17, .4, [.3, 1, .75], 1.5, 1); }
}
function stepDomes(dt) { for (let i = Gm.domes.length - 1; i >= 0; i--) { const d = Gm.domes[i]; d.t -= dt; const m = d.m.material.uniforms; m.t.value = W.time; m.a.value = Math.min(1, d.t * 2, (7 - d.t) * 4); m.hit.value = damp(m.hit.value, 0, 8, dt); if (d.t <= 0) { W.scene.remove(d.m); d.m.geometry.dispose(); Gm.domes.splice(i, 1); continue; } for (const u of Gm.units) if (u.local && u.kind === 'mech' && !u.dead && !foes(u, d.s) && u.pos.distanceTo(d.p) < d.r) heal(u, 110 * dt); } }
const heal = (u, n) => { if (!u.dead && !u.isPilot) u.ap = Math.min(u.maxAp, u.ap + n); };

/* ============================================================
   กระสุน
   ============================================================ */
function segSph(a, d, len, c, r) { const x = c.x - a.x, y = c.y - a.y, z = c.z - a.z, t = clamp(x * d.x + y * d.y + z * d.z, 0, len), ex = x - d.x * t, ey = y - d.y * t, ez = z - d.z * t; return ex * ex + ey * ey + ez * ez <= r * r ? t : -1; }
function hitUnit(t, a, d, len, pad) { /* คืน [ระยะ, ชิ้นส่วน] */
  if (t.kind === 'boss') { let b = -1, part = null; const m = t.m; if (!m) return null; for (const k in m.hit) { const h = m.hit[k]; if (t.parts[k] <= 0 && (k[0] === 'a' || k[0] === 'e' || t.bt === 'crab')) continue; tmp.set(...h[2]); h[0].localToWorld(tmp); const q = segSph(a, d, len, tmp, h[1] + pad); if (q >= 0 && (b < 0 || q < b || (k === 'core' && q < b + 7))) { b = q; part = k; } } for (const h of m.body) { tmp.set(...h[2]); h[0].localToWorld(tmp); const q = segSph(a, d, len, tmp, h[1] + pad); if (q >= 0 && (b < 0 || q < b - 3)) { b = q; part = h[3] || 'body'; } } return b >= 0 ? [b, part] : null; }
  const r = t.r * 1.12 + pad; if (t.h < 5) { const q = segSph(a, d, len, tmp.set(t.pos.x, t.pos.y + t.h * .5, t.pos.z), r); return q >= 0 ? [q, null] : null; }
  let b = -1; for (const k of [.24, .52, .8]) { const q = segSph(a, d, len, tmp.set(t.pos.x, t.pos.y + t.h * k, t.pos.z), r); if (q >= 0 && (b < 0 || q < b)) b = q; } return b >= 0 ? [b, null] : null;
}
function partNear(t, p, R) { let b = null, d = R; for (const k in t.m.hit) { const h = t.m.hit[k]; if (t.parts[k] <= 0) continue; tmp2.set(...h[2]); h[0].localToWorld(tmp2); const l = tmp2.distanceTo(p) - h[1]; if (l < d) { d = l; b = k; } } for (const h of t.m.body) { tmp2.set(...h[2]); h[0].localToWorld(tmp2); const l = tmp2.distanceTo(p) - h[1]; if (l < d) { d = l; b = h[3] || 'body'; } } return b; }
function stepProj(dt) {
  const P = Gm.proj; for (let i = P.length - 1; i >= 0; i--) {
    const q = P[i]; q.life -= dt; if (q.life <= 0) { if (q.ms) FX.spark(q.p, 6, q.c, 10, .3); P[i] = P[P.length - 1]; P.pop(); continue; }
    if (q.ms) { q.sp = Math.min(q.vm, q.sp + q.vm * 1.3 * dt); const t = q.t; q.age = (q.age || 0) + dt; if (t && !t.dead && t.veilT <= 0 && q.age > .28) { ctr(t, tmp); if (t.kind === 'boss' && q.pt) { const h = t.m.hit[q.pt]; h[0].getWorldPosition(tmp); } tmp.addScaledVector(t.vel, .18).sub(q.p).normalize(); const a = Math.acos(clamp(tmp.dot(q.d), -1, 1)), m = q.turn * dt * (q.age < 1 ? 1.5 : 1); if (a > .001) q.d.lerp(tmp, Math.min(1, m / a)).normalize(); if (t === Gm.me && a < .9) { Gm.warnT = .3; SND.warn(); } } q.sm -= dt; if (q.sm <= 0) { q.sm = .028; FX.smoke.emit(q.p.x, q.p.y, q.p.z, rnd(-1, 1), rnd(0, 1), rnd(-1, 1), [.42, .42, .4], .75, .5, 1.9, .42, 0, 1); FX.fire.emit(q.p.x, q.p.y, q.p.z, 0, 0, 0, [1, .5, .15], .07, 2.2, .5); } }
    if (q.k === 'bazooka' || q.k === 'cannon' || q.v) { q.sm = (q.sm || 0) - dt; if (q.sm <= 0) { q.sm = .016; FX.smoke.emit(q.p.x, q.p.y, q.p.z, rnd(-1, 1), rnd(0, 1), rnd(-1, 1), [.4, .39, .36], .8, .7, 2.4, .4, 0, 1); } }
    if (q.v) { q.v.y -= q.g * dt; q.sp = q.v.length(); q.d.copy(q.v).multiplyScalar(1 / q.sp); } if (q.hook && q.s.m) FX.beam(tipOf(q.s, 'L'), q.p, .09, [.7, .8, .8], .04).b = .5;
    let len = q.sp * dt, hit = null, ty = 0; const a = q.p, d = q.d;
    let bl = W.ray(a, d, len); let hb = bl < len ? W.hit : null; if (d.y < 0 && !W.map.void) { const y = a.y / -d.y; if (a.y > 0 && y < bl) { bl = y; hb = 'sea'; } }
    if (!q.q.pierce) for (const o of Gm.domes) if (foes(o.s, q.s) && a.distanceTo(o.p) > o.r) { const h = segSph(a, d, len, o.p, o.r); if (h >= 0) { bl = Math.min(bl, h); hb = 'dome'; o.m.material.uniforms.hit.value = 1; } }
    let best = bl, part = null; for (const t of Gm.units) { if (!foes(q.s, t) || t.dead || t.invT > 0 || q.hits && q.hits[t.id]) continue; if (t.kind !== 'boss' && Math.abs(t.pos.x - a.x) + Math.abs(t.pos.z - a.z) > len + 30) continue; const h = hitUnit(t, a, d, best, q.ms ? .8 : q.beam ? .5 : .25); if (h && h[0] <= best) { best = h[0]; hit = t; part = h[1]; } }
    q.p.addScaledVector(d, best); q.go += best;
    if (q.fire && hit) { q.hits[hit.id] = 1; if (canHit(q.s, hit)) hurt(q.s, hit, q.dmg, q.stg, { part, k: q.k }); continue; }
    if (hit || hb) { impact(q, hit, hb, part); P[i] = P[P.length - 1]; P.pop(); continue; }
    if (q.fire) { const f = q.go / q.q.range; for (let j = 0; j < 2; j++) FX.fire.emit(q.p.x + rnd(-.5, .5), q.p.y + rnd(-.5, .5), q.p.z + rnd(-.5, .5), d.x * 20, 5 + d.y * 20, d.z * 20, [1, lerp(.62, .28, f), .1], .26, 1.2 + f * 4.5, 1 + f * 3); if (Math.random() < .12) FX.smoke.emit(q.p.x, q.p.y, q.p.z, 0, 5, 0, [.12, .11, .1], .8, 2, 6, .3); continue; }
    if (q.orb) { FX.fire.emit(q.p.x, q.p.y, q.p.z, 0, 0, 0, q.c, .1, q.sz * 1.7, q.sz * .5); FX.fire.emit(q.p.x + rnd(-1, 1), q.p.y + rnd(-1, 1), q.p.z + rnd(-1, 1), rnd(-4, 4), rnd(-4, 4), rnd(-4, 4), q.c, .4, 1.4, .1); }
    const L = q.sn ? 40 : q.beam ? (q.chg ? 26 : 13) : q.ms ? 1.6 : q.q.splash ? 3 : 7; FX.tracer(tmp.copy(q.p).addScaledVector(d, -Math.min(L, q.go) * .5), d, Math.min(L, q.go + .5), (q.beam ? (q.chg ? 1.5 : .6) : .34) * q.sz, q.c, q.beam ? 2.6 : 2.2);
  }
}
function impact(q, t, hb, part) {
  const p = q.p, R = q.q.splash || (q.chg ? 5 : 0), s = q.s; if (q.hook) { FX.spark(p, 14, [.9, .9, .8], 20, .3, .6); SND.clang(p); if (t && canHit(s, t)) hurt(s, t, q.dmg, q.stg, { part, k: 'hook' }); if (s.local && hb !== 'sea' && s.stagT <= 0) s.zip = { p: p.clone(), t: .95, tg: t && t.kind !== 'boss' ? t : null }; return; }
  if (q.q.pool) { const y = W.ground(p.x, p.z, p.y + 2); if (p.y - y < 7) Gm.pools.push({ s, p: new V3(p.x, Math.max(y, W.map.water ? 0 : y), p.z), dps: q.q.pool[0], t: q.q.pool[1], r: q.q.pool[2], c: q.c, cd: 0 }); } let fall = 1; if (q.q.pel || q.k === 'smg') fall = clamp(1.25 - q.go / q.q.range, .18, 1); else if (!q.ms && q.go > q.q.range * .7) fall = clamp(1 - (q.go - q.q.range * .7) / (q.q.range * .7), .4, 1);
  if (R) { FX.boom(p, R, q.beam ? [.3, 1, 1.2] : [1, .55, .2], true); }
  else if (hb === 'sea' && !t) { if (!W.map.water) { FX.spark(p, 4, [1, .7, .4], 12, .2, .4); if (Math.random() < .3) FX.puff(p, 1, 1.3, W.map.dustC || [.4, .38, .34], .8, 2, .4); } else if (Math.random() < .5) { FX.splash(p.x, p.z, .7); FX.ring(p.x, .12, p.z, .3, 3, .6, [.5, .55, .52], .5); } }
  else { FX.spark(p, q.beam ? 12 : 5, q.c, q.beam ? 20 : 15, .26, q.beam ? .7 : .45); if (hb && hb.b !== undefined && Math.random() < .35) { FX.puff(p, 1, 1.4, [.42, .41, .37], .9, 1.5, .4); FX.chunks(p, 1, 9, [.4, .39, .35], .5); } }
  if (t && canHit(s, t)) hurt(s, t, q.dmg * fall, q.stg * (.35 + .65 * fall), { part, k: q.k });
  if (R) for (const o of Gm.units) if (o !== t && foes(s, o) && !o.dead && o.invT <= 0 && canHit(s, o) && o.kind !== 'boss') { const l = ctr(o, tmp).distanceTo(p) - o.r; if (l < R) hurt(s, o, q.dmg * .55 * (1 - l / R * .6), q.stg * .6 * (1 - l / R * .6), { k: q.k }); }
  if (s.local && !t) { if (R) { for (const b of W.blds) if (!b.dead) { const dx = Math.max(0, Math.abs(p.x - b.x) - b.w / 2), dz = Math.max(0, Math.abs(p.z - b.z) - b.d / 2); if (dx * dx + dz * dz < R * R * .6 && p.y < b.by + b.h + R && p.y > b.by - R && (!b.span || p.y > b.y0 - R)) hitBld(b, q.dmg, s); } } else if (hb && hb.b) hitBld(hb.b, q.dmg * .75 * fall, s); }
}
/* ---------- ตึก ---------- */
function hitBld(b, dmg, s) { if (b.dead) return; if (Gm.host) { W.hitB(b, dmg); } else Net.ev(['b', b.id, Math.round(dmg)]); }
W.onFall = b => {
  const p = new V3(b.x, b.by + 5, b.z), n = Math.min(26, 6 + b.h * .25 | 0); SND.n({ p, f: 500, f2: 50, d: 1.8 + b.h * .02, v: 1.1 }); SND.t({ p, f: 70, f2: 22, d: 1.6, v: .9 });
  for (let i = 0; i < n; i++) { tmp.set(b.x + rnd(-.6, .6) * b.w, b.by + rnd(1, b.h * .7), b.z + rnd(-.6, .6) * b.d); FX.puff(tmp, 2, 6, [.4, .38, .33], rnd(2, 3.6), 5, .62); FX.chunks(tmp, 2, 15, pick([[.42, .4, .36], [.3, .33, .32], [.5, .4, .3]]), 1.5); } FX.ring(b.x, Math.max(.2, b.by + .3), b.z, b.w * .6, b.w * 2.6, 1.8, [.55, .58, .52], .7); FX.shake = Math.max(FX.shake, clamp(1.4 - W.cam.position.distanceTo(p) / 130, 0, 1.2));
  for (const u of Gm.units) if (u.local && !u.dead && u.kind !== 'boss' && u.invT <= 0 && u.pos.y < b.by + 10 && u.pos.y > b.by - 6 && Math.abs(u.pos.x - b.x) < b.w / 2 + 6 && Math.abs(u.pos.z - b.z) < b.d / 2 + 6) apply(u, u.isPilot ? 500 : 500 + b.h * 12, 420, null, { k: 'bld' });
};

/* ============================================================
   ดาเมจ เซ ล้ม พัง
   ============================================================ */
function hurt(s, t, dmg, stg, o = {}) {
  if (t.dead || t.invT > 0 || frozen()) return; let m = 1; const a = s.F && s.F.cls, b = t.F && !t.isPilot && t.F.cls; if (a && b && !s.isPilot) { if (BEATS[a] === b) m *= RULES.adv; else if (BEATS[b] === a) m *= RULES.dis; } if (s.odT > 0) m *= RULES.odDmg; if (s.ai && s.team !== 0 || (s.ai && Gm.mode.kind !== 'mission')) m *= DIFF[Gm.diff].dmg;
  let crit = t.stagT > 0 || t.downT > 0; if (crit) m *= RULES.stagDmg; if (t.isPilot) { m *= .5; stg = 0; } let pm = 1;
  if (s.scanT > 0) m *= 1.3; if (s.siege > 0) m *= 1.15; if (s.ace) m *= .82; if (t.kind === 'boss') { const P = t.B.parts[o.part]; pm = o.part === 'core' ? (t.open > .5 ? P.open : P.mul) : P ? P.mul : .42; crit = pm > 1.1; if (!P) o.part = 'body'; }
  dmg = Math.round(dmg * m * pm); stg = Math.round(stg * (s.odT > 0 ? 1.15 : 1)); const raw = Math.round(dmg / pm);
  if (s === Gm.me) { Gm.stat.dmg += dmg; UI.num(t, dmg, crit, o); SND.hit(crit); } s.dmg += dmg; if (s.kind === 'mech' && s.odT <= 0 && !s.isPilot) s.od = Math.min(1, s.od + dmg / 15000);
  if (t.local) apply(t, dmg, stg, s, o, raw); else Net.ev(['d', t.id, dmg, stg, s.id, o.part || 0, (o.melee ? 1 : 0) + (o.last ? 2 : 0) + (o.kick ? 4 : 0), o.k || '', raw]);
}
function apply(t, dmg, stg, s, o = {}, raw) {
  if (t.dead || t.invT > 0 || !t.local) return; const me = t === Gm.me; if (t.kind === 'boss') return bossHurt(t, dmg, stg, s, o, raw || dmg);
  if (t.block && s) { const d = tmp.subVectors(s.pos, t.pos), y = Math.abs(wrapA(Math.atan2(d.x, d.z) - t.yaw)); if (y < 1.25 && o.k !== 'pulse') { const pf = t.blockT < .26; SND.clang(t.pos); FX.spark(ctr(t, tmp2).addScaledVector(dirOf(t.yaw, 0, tmp3), 3), 14, [.5, 1, .8], 24, .3, .6); if (pf) { t.en = Math.min(t.enMax, t.en + 18); if (me) UI.call('PERFECT', 'กันพอดี!', '#8affc1'); if (o.melee && s.local === false) Net.ev(['s', s.id]); else if (o.melee && s.kind === 'mech') stagger(s); return; } dmg *= 1 - WEAPONS.shield.cut; stg *= .35; t.en = Math.max(0, t.en - stg * .05); } }
  if (t.diveT > 0) { dmg *= .3; stg *= .3; } if (t.siege > 0) stg = 0;
  t.ap -= dmg; t.flash = 1; t.hurtBy = s; t.hurtT = 1; if (t.kind === 'mech' && t.odT <= 0) t.od = Math.min(1, t.od + dmg / 11000);
  if (me) { UI.hurt(dmg, s); FX.shake = Math.max(FX.shake, clamp(dmg / 1300, .06, .9)); }
  if (!t.isPilot && t.immT <= 0 && t.stagT <= 0 && t.downT <= 0) { t.acs += stg; t.acsW = RULES.acsDelay; if (t.acs >= t.maxAcs && t.ap > 0) stagger(t, s); }
  else if (o.melee && t.stagT > 0 && t.kind === 'mech') { t.stagT = 0; t.downT = RULES.downTime; t.acs = 0; if (s) { const d = tmp.subVectors(t.pos, s.pos).setY(0).normalize(); t.vel.set(d.x * 34, 12, d.z * 34); t.ground = false; } if (s === Gm.me) UI.call('DOWN', 'ล้ม!', '#ff5f9e'); }
  if (t.ap <= 0) die(t, s, o);
}
function stagger(t, s) { if (t.kind === 'boss' || t.immT > 0) return; t.acs = t.maxAcs; t.stagT = t.kind === 'mech' ? RULES.stagTime : 2.4; t.ab = false; t.swing = 0; t.block = false; t.volley = null; t.zip = null; t.mq = null; t.scope = false; stagFx(t); if (s && s === Gm.me) { Gm.stat.st++; } }
function stagFx(t) { const p = ctr(t, new V3()); FX.sphere(p, 2, 11, .4, [1, .85, .3], 1.6, 1.7); FX.spark(p, 30, [1, .85, .4], 30, .6, .7); if (Gm.me && (t === Gm.me || Gm.me.tgt === t)) SND.stagger(t === Gm.me); if (t === Gm.me) UI.call('STAGGER', 'เซ! ดาเมจเข้าเต็ม', '#ff5a4a'); else if (Gm.me && Gm.me.tgt === t) UI.call('STAGGER', 'ซ้ำเลย!', '#ffd34d'); }
function die(t, s, o = {}) {
  if (t.dead) return; const pil = t.isPilot, k = [t.id, s ? s.id : 0, o.k || '', pil ? 1 : 0]; if (!pil) t.d++;
  if (t.kind === 'mech' && !t.ai && !pil) { /* ผู้เล่น: ดีดตัวออกมาเป็นนักบิน */ wreck(t); t.isPilot = true; setForm(t); t.vel.set(rnd(-9, 9), 27, rnd(-9, 9)); t.pos.y += 9; t.ground = false; t.stagT = t.downT = 0; t.acs = 0; t.ab = false; t.swing = 0; t.invT = 1.6; t.callT = RULES.callTime; t.odT = t.siege = t.scanT = t.diveT = 0; t.zip = null; t.scope = false; if (t === Gm.me) { UI.radio('ดีดตัวสำเร็จ! หลบไว้ก่อน กำลังส่งหุ่นใหม่ไปให้'); SND.alarm(); } }
  else { t.dead = true; t.ap = 0; t.respT = pil ? 6 : 8; wreck(t); t.deadFx = true; }
  Net.ev(['k', ...k]); onKill(...k);
}
function wreck(t) { const p = ctr(t, new V3()); if (t.isPilot) { FX.spark(p, 16, [1, .4, .3], 14, .4); return; } const R = t.kind === 'mech' ? 13 : t.kind === 'boss' ? 30 : 7; FX.boom(p, R); FX.chunks(p, t.kind === 'mech' ? 22 : 8, 24, [.2, .22, .22], t.kind === 'mech' ? 1.5 : .8); if (t.kind === 'mech') { const c = new THREE.Color(PAINTS[t.paint].a).convertSRGBToLinear(); FX.chunks(p, 12, 26, [c.r, c.g, c.b], 1.6); setTimeout(() => Gm.on && FX.boom(p.clone().add(new V3(rnd(-4, 4), 2, rnd(-4, 4))), 7), 160); } }
/* แต้มนับโดยหัวหน้าห้อง ทุกคนเห็นฟีดเหมือนกัน */
function onKill(tid, sid, k, pil) {
  const t = uById(tid), s = uById(sid); if (!t) return; if (s) { if (!s.local || s === Gm.me || s.ai) s.k++; if (s === Gm.me) { Gm.stat.k++; UI.call(pil ? 'PILOT DOWN' : 'DESTROYED', t.name || 'ทำลายแล้ว', '#ffe08a'); SND.t({ f: 1320, d: .3, v: .14, ty: 'triangle' }); } } if (t === Gm.me && !pil) Gm.stat.d++;
  UI.feed(s, t, k); if (!Gm.host) return; const g = Gm.g, K = Gm.mode.kind; if (K === 'war' && s) { const n = pil ? 12 : 35; if (s.team === 0) g.sA += n; else g.sB += n; } if (K === 'duel' && !pil && s) { if (s.team === 0) g.sA++; else g.sB++; }
  if (K === 'mission' && pil && t.team === 0) g.res--;
}

/* ============================================================
   นักบินนอกหุ่น
   ============================================================ */
function stepPilot(u, dt) {
  const c = u.c, pc = u.pc, press = k => c[k] && !pc[k]; for (const k of ['invT', 'enW', 'enLock', 'qbCd', 'qbT']) if (u[k] > 0) u[k] -= dt; if (u.flash > 0) u.flash -= dt * 6; if (u.callT > 0) { u.callT -= dt; if (u.callT <= 0 && u === Gm.me) { UI.radio('หุ่นพร้อมทิ้งแล้ว กด ' + UI.key('ej') + ' เรียกลงได้เลย'); SND.ui(1200); } }
  const s = Math.sin(u.aimYaw), q = Math.cos(u.aimYaw); let wx = -q * c.x + s * c.y, wz = s * c.x + q * c.y; const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; } const k = 1 - Math.exp(-(u.ground ? 10 : 3) * dt), sp = 17; if (u.qbT <= 0) { u.vel.x += (wx * sp - u.vel.x) * k; u.vel.z += (wz * sp - u.vel.z) * k; }
  if (press('qb') && u.qbCd <= 0 && u.en > 20) { u.en -= 25; u.enW = .5; u.qbCd = .6; u.qbT = .18; u.vel.x = (l > .1 ? wx : -s) * 42; u.vel.z = (l > .1 ? wz : -q) * 42; SND.n({ f: 2500, f2: 500, d: .15, v: .2 }); }
  if (c.jump && u.ground && press('jump')) { u.vel.y = 11; u.ground = false; } else if (c.jump && !u.ground && u.en > 0) { u.vel.y = damp(u.vel.y, 15, 5, dt); u.en -= 26 * dt; u.enW = .4; } else u.vel.y -= 30 * dt; if (u.enW <= 0) u.en = Math.min(100, u.en + 45 * dt);
  move(u, dt); u.yaw += wrapA(u.aimYaw - u.yaw) * (1 - Math.exp(-14 * dt)); u.pr = (u.pr || 0) - dt; if (c.R && u.pr <= 0) { u.pr = 1.15; u.cnt.R++; pilotFire(u); }
  if (u.husk) { const d = u.husk.pos.distanceTo(u.pos); if (d < 9 && u.husk.ap < u.husk.max) { u.husk.ap = Math.min(u.husk.max, u.husk.ap + RULES.repair * dt); if (Math.random() < .3) FX.spark(tmp.copy(u.husk.pos).setY(u.husk.pos.y + rnd(2, 8)), 2, [.5, 1, .8], 6, .3, .3); } }
  if (press('ej')) {
    if (u.husk) { if (u.husk.pos.distanceTo(u.pos) < 11) board(u); else if (u === Gm.me) UI.note('ต้องเข้าใกล้หุ่นก่อน'); }
    else if (u.callT <= 0 && !u.drop) { u.drop = { t: 1.7, p: u.pos.clone() }; if (u === Gm.me) { UI.radio('ทิ้งหุ่นแล้ว ระวังหัว!'); } }
  }
  if (u.drop) { const d = u.drop; d.t -= dt; const y = Math.max(0, d.t) * 130 + 5; for (let i = 0; i < 3; i++) FX.fire.emit(d.p.x + rnd(-2, 2), y + rnd(-4, 4), d.p.z + rnd(-2, 2), 0, 20, 0, [1, .7, .3], .3, 6, 1); FX.ring(d.p.x, Math.max(.2, d.p.y + .3), d.p.z, 6, 6.4, .06, [.4, 1, .8], .9); if (d.t <= 0) { u.drop = null; const p = d.p; p.y = W.ground(p.x, p.z, p.y + 4); revive(u, p, u.aimYaw); FX.boom(tmp.copy(p).setY(p.y + 1), 9, [.5, .9, 1]); landed(u, 44); for (const t of Gm.units) if (foes(u, t) && !t.dead && t.pos.distanceTo(p) < 13 && canHit(u, t)) hurt(u, t, 900, 700, { k: 'drop' }); } }
  Object.assign(pc, c);
}
function pilotFire(u) { const p = u.m ? u.m.S.tipR.getWorldPosition(new V3()) : ctr(u), d = tmp.subVectors(u.aimP, p).normalize(); Gm.proj.push({ s: u, k: 'rocket', q: { splash: 4, range: 180 }, p, d: d.clone(), sp: 130, life: 2.2, go: 0, dmg: 420, stg: 170, c: [1, .6, .3], sz: 1 }); FX.muzzle(p, d, [1, .6, .3], .5); SND.shot('bazooka', p); }
function eject(u) { if (!u.ground && u.pos.y > 30 || W.ground(u.pos.x, u.pos.z, u.pos.y + 1) < -100) return; const h = { m: buildMech(u.frame, u.load, u.paint), pos: u.pos.clone(), yaw: u.yaw, ap: u.ap, max: u.maxAp, od: u.od }; h.pos.y = W.ground(u.pos.x, u.pos.z, u.pos.y); const f = { yaw: u.yaw, pos: h.pos, vel: new V3(), ground: true, pitch: -.3, stagT: 0, downT: 0, landT: .25 }; for (let i = 0; i < 40; i++) poseMech(h.m, f, .05); h.m.mat.u.uGlow.value = .15; W.scene.add(h.m.root); u.husk = h; u.isPilot = true; const fr = u.frame; setForm(u); u.vel.set(0, 14, 0); u.pos.y += 9; u.invT = .6; u.callT = 0; SND.ui(500); if (u === Gm.me) UI.note('ยืนใกล้หุ่นเพื่อซ่อม กด ' + UI.key('ej') + ' อีกครั้งเพื่อกลับขึ้น'); }
function board(u) { const h = u.husk; u.isPilot = false; setForm(u); u.ap = h.ap; u.od = h.od; u.pos.copy(h.pos); u.yaw = h.yaw; u.vel.set(0, 0, 0); freeM(h.m); u.husk = null; u.invT = .4; SND.ui(900); }

/* ============================================================
   สมองบอท
   ============================================================ */
const ACE = { easy: { aim: .2, react: .5, qb: .5, agg: .8 }, normal: { aim: .1, react: .26, qb: .85, agg: 1.05 }, hard: { aim: .06, react: .15, qb: 1, agg: 1.25 } };
/* หาพื้นที่ยืนได้ใกล้สุดตามทิศ (all = รอบตัว) */
function ledge(P, dx, dz, all) { const a0 = Math.atan2(dx, dz), D = all ? [0, .5, -.5, 1, -1, 1.57, -1.57, 2.1, -2.1, 2.6, -2.6, 3.14] : [0, .3, -.3, .6, -.6, .9, -.9]; for (let r = all ? 6 : 16; r < 92; r += 6) for (const d of D) { const x = P.x + Math.sin(a0 + d) * r, z = P.z + Math.cos(a0 + d) * r, g = W.ground(x, z, P.y + 24); if (g > -100) return new V3(x + Math.sin(a0 + d) * 5, g, z + Math.cos(a0 + d) * 5); } return null; }
function aiMech(u, dt) {
  const c = u.c, A = u.A || (u.A = { t: 0, st: 1, sT: 0, bT: 0, bo: true, qT: 1, spT: rnd(3, 6), err: new V3(), eT: 0, jT: 0, los: true, blk: 0, th: 0 }), D = u.ace ? ACE[Gm.diff] : u.team === 0 && Gm.mode.kind === 'mission' ? DIFF.normal : DIFF[Gm.diff], g = Gm.mode.kind;
  for (const k in c) c[k] = k === 'x' || k === 'y' ? 0 : false; if (u.stagT > 0 || u.downT > 0) return;
  A.t -= dt; if (A.t <= 0) { A.t = .5 + rnd(.3); let b = null, bs = 1e9; for (const t of Gm.units) { if (!foes(u, t) || t.dead || t.veilT > 0 || t.cut) continue; let s = t.pos.distanceTo(u.pos) + (t.isPilot ? 70 : 0) - (t === u.hurtBy ? 25 : 0) + (t === u.tgt ? -18 : 0) + (t.isBoss ? -25 : 0); if (t.stagT > 0) s -= 30; if (s < bs) { bs = s; b = t; } } u.tgt = b; A.los = b ? W.los(ctr(u, tmp), ctr(b, tmp2)) : false; }
  const t = u.tgt, q = u.w.R.W; let gx = 0, gz = 0, dist = 999; const want = { shotgun: 26, gatling: 62, rifle: 72, bazooka: 68, beam: 105, sniper: 140, burst: 88, plasma: 58, flame: 20 }[u.w.R.k] * (u.frame === 'kinnari' ? .7 : u.frame === 'wanorn' || u.ace ? .55 : 1);
  if (t) { const p = ctr(t, tmp), me = ctr(u, tmp2); dist = p.distanceTo(me); if (t.kind === 'boss') { if (!A.pt || !(t.parts[A.pt] > 0)) A.pt = pick(t.B.hud.filter(k => t.parts[k] > 0)) || 'head'; if (t.bt === 'naga') { if (t.m && t.open > .5) t.m.S.seg[u.seed * 7 % 9 | 0].getWorldPosition(p); } else { const h = t.m && t.m.hit[t.open > .5 ? 'core' : A.pt]; if (h) h[0].getWorldPosition(p); } } A.eT -= dt; if (A.eT <= 0) { A.eT = D.react; const e = D.aim * dist * .34 * (u.jamT > 0 ? 3.5 : 1); A.err.set(rnd(-e, e), rnd(-e, e) * .6, rnd(-e, e)); } const lead = dist / (q.spd || 200) * (1 - D.aim); p.addScaledVector(t.vel, lead).add(A.err); u.aimP.lerp(p, 1 - Math.exp(-dt / D.react * 1.6)); const d = tmp3.subVectors(u.aimP, me); u.aimYaw += wrapA(Math.atan2(d.x, d.z) - u.aimYaw) * (1 - Math.exp(-9 * dt)); u.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); const f = tmp4.subVectors(t.pos, u.pos).setY(0).normalize(); let w = want + (t.kind === 'boss' ? 14 : 0); if (t.stagT > 0 && u.wl.type === 'melee') w = 6; if (u.ap < u.maxAp * .25) w += 40; const r = clamp((dist - w) / 16, -1, 1.2); A.sT -= dt; if (A.sT <= 0) { A.sT = rnd(1, 2.8); A.st = Math.random() < .5 ? 1 : -1; } gx = f.x * r - f.z * A.st * .85; gz = f.z * r + f.x * A.st * .85; if (!A.los) { A.blk += dt; gx = f.x + -f.z * A.st * .5; gz = f.z + f.x * A.st * .5; } else A.blk = 0; }
  /* จุดยึดในโหมดทีม */
  if (g === 'war' && (!t || dist > 95 || (u.role === undefined ? (u.role = Math.random()) : u.role) < .5 && dist > 45)) { let b = null, bs = 1e9; for (const o of W.beacons) { const own = u.team === 0 ? 1 : -1; if (o.own === own && o.p * own > .95) continue; const s = Math.hypot(o.x - u.pos.x, o.z - u.pos.z) * (1 + ((u.seed * 7 + o.x) % 5) * .12); if (s < bs) { bs = s; b = o; } } if (b) { const dx = b.x - u.pos.x, dz = b.z - u.pos.z, l = Math.hypot(dx, dz); if (l > 9) { gx = dx / l; gz = dz / l; } else { gx *= .3; gz *= .3; } if (!t || dist > 150) { u.aimYaw += wrapA(Math.atan2(dx, dz) - u.aimYaw) * (1 - Math.exp(-5 * dt)); u.pitch = 0; } if (l > 90 && u.en > 90 && !u.ab && !A.los) c.ab = true; A.go = l > 9; } } else A.go = false;
  if (!t && g !== 'war') { const d = tmp.set(-u.pos.x, 0, -u.pos.z); if (d.length() > 40) { d.normalize(); gx = d.x; gz = d.z; } }
  if (W.map.void) { /* แมพอวกาศ: หาชานถัดไปแล้วกระโดดข้าม ไม่เดินตกขอบ */
    const P = u.pos; if (A.hop) { const dx = A.hop.x - P.x, dz = A.hop.z - P.z, l = Math.hypot(dx, dz) || 1; gx = dx / l; gz = dz / l; A.jT = P.y < A.hop.y + (l > 12 ? 11 : 1) ? .3 : 0; A.hT -= dt; if (A.hT <= 0 || l < (u.ground ? 14 : 5) && W.ground(P.x, P.z, P.y + 2) > -100) A.hop = null; }
    else if (W.ground(P.x, P.z, P.y + 2) < -100) { A.hop = ledge(P, 0, 1, 1); A.hT = 5; }
    else { const q = Math.hypot(gx, gz); if (q > .2 && W.ground(P.x + gx / q * 12, P.z + gz / q * 12, P.y + 2) < -100) { A.hop = u.en > u.enMax * .7 && u.enLock <= 0 ? ledge(P, gx / q, gz / q, 0) : null; A.hT = 5; if (!A.hop) { gx *= -.4; gz *= -.4; } } } }
  if (Math.hypot(u.pos.x, u.pos.z) > RULES.arena - 14) { gx -= u.pos.x / 60; gz -= u.pos.z / 60; }
  const s = Math.sin(u.aimYaw), k = Math.cos(u.aimYaw); c.x = clamp(-k * gx + s * gz, -1, 1); c.y = clamp(s * gx + k * gz, -1, 1);
  /* กระโดดข้ามตึก หรือขึ้นที่สูง */
  A.jT -= dt; if (u.wall || A.blk > .8) A.jT = Math.max(A.jT, .5); if (t && t.pos.y > u.pos.y + 12 && Math.random() < dt * 1.5) A.jT = .9; if (Math.random() < dt * .22 * D.agg) A.jT = rnd(.4, 1); if (u.pos.y > 44 && !u.wall && !(t && t.pos.y > u.pos.y)) A.jT = 0; if (g === 'war' && !A.go && W.beacons.some(b => Math.hypot(b.x - u.pos.x, b.z - u.pos.z) < 18 && u.pos.y > b.y + 10)) A.jT = 0; c.jump = A.jT > 0 && u.en > 8 && u.enLock <= 0 && (!u.ground || !u.pc.jump);
  A.qT -= dt; if (A.qT <= 0 && u.en > 45) { const th = u.hurtT > .6 || (t && t.fireHot > 1.2 && dist < 120) || A.warn; if (th && Math.random() < D.qb) { c.qb = !u.pc.qb; A.qT = rnd(.7, 1.9) / D.agg; } else A.qT = .25; } A.warn = false; if (u.hurtT > 0) u.hurtT -= dt * 1.5;
  if (!t) return; if (t.stagT > .7 && dist < 85 && dist > 30 && u.wl.type === 'melee' && u.en > 50 && !u.ab && A.los) c.ab = !u.pc.ab; if (u.ab && dist < 24) c.ab = !u.pc.ab;
  /* ยิงเป็นชุด */
  A.bT -= dt; if (A.bT <= 0) { A.bo = !A.bo; A.bT = A.bo ? rnd(1, 2.4) * D.agg : rnd(.25, 1) / D.agg; } const see = A.los && dist < q.range * .95; if (u.siege > 0 && see) c.R = true; else if (see) { if (q.type === 'snipe') { const w = u.w.R; c.R = w.chg < 1 || !w.h ? true : false; } else if (q.type === 'beam') { const w = u.w.R; c.R = w.chg < 1 && (w.h ? (A.hold = (A.hold || 0) - dt) > 0 || A.hc : true); if (!w.h) { A.hc = Math.random() < .4; A.hold = rnd(.05, .3); } if (w.heat > 65) c.R = false; } else c.R = A.bo; }
  const L = u.wl; if (L.type === 'gun') c.L = see && A.bo && dist < L.range; else if (L.type === 'melee') { const go = dist < L.lunge * .8 + (t.r || 0) && A.los; c.L = go && !u.pc.L && (t.stagT > 0 || u.combo > 0 || Math.random() < dt * 1.3 * D.agg); } else if (L.type === 'hook') c.L = see && dist > 26 && dist < L.range * .9 && u.wl && !u.pc.L && Math.random() < dt * .8 * D.agg; else if (L.type === 'shield') c.L = (u.hurtT > .3 || (t.swing > 0 && dist < 30)) && u.en > 30;
  A.spT -= dt; if (A.spT <= 0 && A.los) { A.spT = rnd(1, 4) / D.agg; if (u.w.B.cd <= 0 && (u.w.B.W.type !== 'heal' || u.ap < u.maxAp * .6) && (u.w.B.W.type !== 'mine' || dist < 45)) c.B = true; else if (u.skCd <= 0) { const f = u.F.skill; if ((f === 'roar' && dist < 26) || (f === 'veil' && (u.ap < u.maxAp * .55 || dist < 60)) || (f === 'dome' && u.ap < u.maxAp * .65) || (f === 'scan') || (f === 'siege' && u.ground && dist < 170) || (f === 'pounce' && dist < 80 && dist > 14) || (f === 'jam' && dist < 44) || (f === 'dive' && dist < 60 && u.ground)) c.sk = true; } if (u.od >= 1 && u.ap < u.maxAp * .7) c.od = true; }
}
/* ศัตรูตัวเล็ก 6 ชนิด */
function stepMob(u, dt) {
  if (u.stagT > 0) u.stagT -= dt, u.stagT <= 0 && (u.acs = 0, u.immT = 2); if (u.immT > 0) u.immT -= dt; if (u.jamT > 0) u.jamT -= dt; if (u.acsW > 0) u.acsW -= dt; else u.acs = Math.max(0, u.acs - u.maxAcs * .3 * dt); if (u.flash > 0) u.flash -= dt * 7; if (u.fireHot > 0) u.fireHot -= dt;
  const K = u.kind, fly = K === 'drone' || K === 'medic', A = u.A || (u.A = { t: 0, a: rnd(6.28), cd: rnd(1, 3), n: 0 }), M = MOBS[K], D = DIFF[Gm.diff]; A.t -= dt; if (A.t <= 0) { A.t = rnd(.8, 1.6); if (K === 'medic') { let b = null, w = .95; for (const t of Gm.units) if (t !== u && !foes(u, t) && !t.dead && t.kind !== 'boss' && t.ap / t.maxAp < w) { w = t.ap / t.maxAp; b = t; } u.pat = b; } u.tgt = nearest(u, 999); A.a += rnd(-1, 1); } const t = u.tgt;
  if (!t || u.stagT > 0) { u.vel.multiplyScalar(Math.exp(-2 * dt)); if (fly) u.vel.y -= 14 * dt; } else {
    const F = K === 'medic' && u.pat && !u.pat.dead ? u.pat : t, R = { drone: 38, medic: F === t ? 75 : 12, boat: 60, tank: 66, spider: 0, gunner: 0 }[K], gx = F.pos.x + Math.cos(A.a + W.time * .3) * R, gz = F.pos.z + Math.sin(A.a + W.time * .3) * R, gy = fly ? Math.max(gTop(u.pos.x, u.pos.z) + 7, F.pos.y + (K === 'medic' ? 9 : 11) + Math.sin(u.seed + W.time) * 5) : 0; tmp.set(gx - u.pos.x, 0, gz - u.pos.z); const l = tmp.length(); tmp.multiplyScalar(Math.min(1, l / 12) * M.speed / (l || 1)); u.vel.x = damp(u.vel.x, tmp.x, K === 'spider' ? 3 : 1.6, dt); u.vel.z = damp(u.vel.z, tmp.z, K === 'spider' ? 3 : 1.6, dt); if (fly) u.vel.y = damp(u.vel.y, clamp((gy - u.pos.y) * 1.5, -14, 16) + (u.wall ? 14 : 0), 3, dt);
    const p = ctr(t, tmp2), me = ctr(u, tmp3), d = p.distanceTo(me), ps = K === 'gunner' ? 420 : 170; p.addScaledVector(t.vel, d / ps * .7); const ay = Math.atan2(p.x - me.x, p.z - me.z), pt = Math.atan2(p.y - me.y, Math.hypot(p.x - me.x, p.z - me.z)); if (K === 'gunner') { u.aimYaw = (u.aimYaw || 0) + wrapA(ay - (u.aimYaw || 0)) * (1 - Math.exp(-2.6 * dt)); u.pitch = damp(u.pitch, pt, 2.6, dt); } else { u.aimYaw = ay; u.pitch = pt; } if (fly) u.yaw += wrapA(u.aimYaw - u.yaw) * (1 - Math.exp(-6 * dt)); else if (Math.hypot(u.vel.x, u.vel.z) > 2) u.yaw += wrapA(Math.atan2(u.vel.x, u.vel.z) - u.yaw) * (1 - Math.exp(-(K === 'spider' ? 8 : 2.4) * dt));
    A.cd -= dt;
    if (K === 'medic') { if (u.pat && !u.pat.dead && u.pat.pos.distanceTo(u.pos) < 34) { heal(u.pat, 210 * dt); if (Math.random() < .5) FX.beam(me, ctr(u.pat, tmp), .22, [.3, 1, .6], .06); } }
    else if (K === 'spider') { if (u.fuse > 0) { u.fuse -= dt; u.vel.multiplyScalar(Math.exp(-6 * dt)); if (u.fuse <= 0) { u.cnt.R++; spiderPop(u); } } else if (d < 9 + t.r) { u.fuse = .55; SND.t({ p: u.pos, f: 900, f2: 1900, d: .5, v: .25, ty: 'square' }); } }
    else if (A.cd <= 0 && d < (K === 'gunner' ? 230 : 125)) { if (A.n <= 0) { if (!W.los(me, ctr(t, tmp))) A.cd = .6; else { A.n = { drone: 4, boat: 3, tank: 1, gunner: 1 }[K]; if (K === 'gunner') A.aim = 1.5; } } else if (A.aim > 0) { A.aim -= dt; if (u.m) FX.beam(tipOf(u, 'R'), tmp.copy(me).addScaledVector(dirOf(u.aimYaw, u.pitch, tmp4), d), .09, [1, .15, .1], .05).b = .7; if (t === Gm.me && A.aim < .5) SND.warn(); } else { A.n--; A.cd = A.n > 0 ? (K === 'drone' ? .13 : .32) : rnd(1.6, 3.4) / D.agg + (K === 'gunner' ? 1.4 : K === 'tank' ? 1 : 0); const e = (K === 'gunner' ? .012 : D.aim * .3) * d; if (K === 'gunner') u.aimP.copy(me).addScaledVector(dirOf(u.aimYaw, u.pitch, tmp4), d); else u.aimP.copy(p); u.aimP.add(tmp.set(rnd(-e, e), rnd(-e, e), rnd(-e, e))); u.cnt.R++; mobFire(u); } }
  }
  if (fly) { u.pos.addScaledVector(u.vel, dt); W.collide(u.pos, u.vel, u.r, u.h, .1); u.wall = W.wallHit; const g = Math.max(W.map.void ? -40 : RULES.street, W.ground(u.pos.x, u.pos.z, u.pos.y)) + 1.5; if (u.pos.y < g) { u.pos.y = g; u.vel.y = Math.max(0, u.vel.y); } }
  else if (K === 'boat') { u.vel.y = 0; u.pos.x += u.vel.x * dt; u.pos.z += u.vel.z * dt; W.collide(u.pos, u.vel, u.r, u.h, .1); if (W.wallHit) A.a += dt * 2.5; u.pos.y = 0; if (Math.random() < .4) FX.smoke.emit(u.pos.x - Math.sin(u.yaw) * 6, .3, u.pos.z - Math.cos(u.yaw) * 6, 0, 2.5, 0, [.55, .6, .56], .7, .8, 2.6, .35, 5); }
  else if (K !== 'gunner') { u.vel.y -= RULES.gravity * W.map.grav * dt; const v = u.vel; if (K === 'spider' && u.wall && t && t.pos.y > u.pos.y + 2) v.y = 17; const ox = u.pos.x, oz = u.pos.z; u.pos.addScaledVector(v, dt); const g = W.collide(u.pos, v, u.r, u.h, K === 'spider' ? 2 : 1); u.wall = W.wallHit; if (u.wall) A.a += dt * 2.5; if (g < -100) { u.pos.x = ox; u.pos.z = oz; v.x *= -.5; v.z *= -.5; if (u.pos.y < -20) u.pos.y = 2; } if (u.pos.y <= g) { u.pos.y = g; v.y = 0; } }
  const l = Math.hypot(u.pos.x, u.pos.z); if (l > RULES.arena) { u.pos.x *= RULES.arena / l; u.pos.z *= RULES.arena / l; }
}
function spiderPop(u) { const p = ctr(u, new V3()); FX.boom(p, 11); for (const t of Gm.units) if (foes(u, t) && !t.dead && t.invT <= 0 && canHit(u, t)) { const l = ctr(t, tmp).distanceTo(p) - t.r; if (l < 12) hurt(u, t, 900 * (1 - Math.max(0, l) / 18), 560, { k: 'spider' }); } if (u.local) { u.ap = 0; u.dead = true; u.respT = 8; Net.ev(['k', u.id, 0, 'spider', 0]); } }
function mobFire(u) {
  const K = u.kind; if (K === 'spider') return spiderPop(u); const p = tipOf(u, 'R'), d = tmp.subVectors(u.aimP, p).normalize(), S = { drone: [165, 75, 34, 0, 1.3, [1, .25, .25], .6, 'smg'], boat: [125, 230, 120, 4, 2, [1, .55, .2], 1.1, 'bazooka'], tank: [150, 520, 330, 7, 3, [1, .5, .2], 1.8, 'cannon'], gunner: [420, 820, 420, 0, 1.6, [1, .3, .2], 1.6, 'sniper'] }[K]; if (!S) return;
  u.fireHot = 1; Gm.proj.push({ s: u, k: 'mob', q: { range: 260, splash: S[3] }, p, d: d.clone(), sp: S[0], life: 2.2, go: 0, dmg: S[1], stg: S[2], c: S[5], sz: S[4], beam: K === 'gunner' }); FX.muzzle(p, d, [1, .5, .3], S[6]); SND.shot(S[7], p);
}

/* ============================================================
   โหมดเกมและการเริ่มแมตช์
   ============================================================ */
const ring = (c, r) => { const a = rnd(6.28); return new V3(clamp(c.x + Math.cos(a) * r, -190, 190), 0, clamp(c.z + Math.sin(a) * r, -190, 190)); };
function spawnAt(team, i) { const s = W.map.spawn[team === 0 ? 0 : 1], p = new V3(s[0] + ((i % 5) - 2) * 14, 0, s[1] + (i % 2) * 6); if (Gm.mode.kind === 'duel') { const d = W.map.duel[team === 0 ? 0 : 1]; p.set(d[0], 0, d[1]); } p.y = W.ground(p.x, p.z, 60); if (p.y < -100) { p.set(s[0], 0, s[1]); p.y = W.ground(p.x, p.z, 60); } return [p, s[2]]; }
function botLoad() { const f = pick(PICKS), L = BOTLOAD[f]; return { frame: f, load: { R: pick(L[0]), L: pick(L[1]), B: pick(L[2]) } }; }
function spawnBot(team, i, hp) { const [p, y] = spawnAt(team, i), b = botLoad(), used = Gm.units.map(u => u.name); const u = mkUnit({ ...b, ai: true, team, paint: Math.floor(rnd(8)), name: pick(BOTNAMES.filter(n => !used.includes(n))) || 'บอท', hpMul: hp || 1, slot: i }); u.pos.copy(p); u.yaw = u.aimYaw = y; u.invT = 2; return u; }
/* หาจุดยืนใกล้ ๆ ที่ไม่ใช่หลุมหรือในตึก */
function spot(c, r) { for (let i = 0; i < 24; i++) { const p = ring(c, r * (i > 12 ? .6 : 1)), g = W.ground(p.x, p.z, 999), low = W.ground(p.x, p.z, 45); if (g < -100) continue; if (g > low + 2 && g > 46) continue; p.y = low; return p; } return new V3(0, W.ground(0, 0, 40), 0); }
function spawnMob(kind, p, hp = 1) { const u = mkUnit({ kind, ai: true, team: 1, hpMul: hp }); u.pos.copy(p); if (kind === 'drone' || kind === 'medic') u.pos.y = Math.max(0, gTop(p.x, p.z)) + rnd(14, 30); else if (kind === 'boat') u.pos.y = 0; else u.pos.y = Math.max(W.ground(p.x, p.z, 200), W.map.void ? 0 : RULES.street); return u; }
function spawnFoeMech(p, hp) { const u = spawnBot(1, 0, hp); u.pos.copy(p); u.pos.y = p.y + 60; u.vel.y = -20; u.ground = false; u.once = true; return u; }
/* บอสทุกตัวเกิดผ่านฟังก์ชันนี้ */
function spawnBoss(bt, n, base) {
  const T = Math.max(n, (Gm.mode.ally || 0) + 1), HM = (1 + Math.min(3, T - 1) * .4 + Math.max(0, T - 4) * .6) * (Gm.mode.rush ? .7 : 1);
  const [cx, cz] = W.map.bossAt; if (bt === 'ace') { const u = mkUnit({ kind: 'mech', frame: 'saming', load: { R: 'shotgun', L: 'claw', B: 'missile' }, ai: true, team: 1, once: true, hpMul: BOSSES.ace.hp / FRAMES.saming.ap * HM }), p = (() => { let q; for (let i = 0; i < 40; i++) { q = spot(new V3(cx, 0, cz), 12 + i * .8); let ok = q.y - W.ground(q.x, q.z, Math.max(q.y - 4, RULES.street + 3)) < 1; for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z += 1) if (ok && Math.abs(W.ground(q.x + x, q.z + z, 999) - q.y) > 2) ok = false; if (ok) break; } return q; })(); u.pos.copy(p); u.pos.y += 70; u.vel.y = -30; u.ground = false; u.yaw = u.aimYaw = Math.atan2(base.x - p.x, base.z - p.z); u.immT = 4; return u; }
  const u = mkUnit({ kind: 'boss', bt, ai: true, team: 1, hpMul: HM }); for (const k in u.parts) if (u.parts[k] < 1e8) u.parts[k] = u.pmax[k] = Math.round(u.parts[k] * (1 + .12 * (T - 1))); u.pos.set(cx, RULES.street, cz); if (bt === 'naga') { u.pos.y = RULES.street - 15; } if (bt === 'hong') { u.pos.set(cx, 150, cz); } if (bt !== 'hong' && bt !== 'naga' && Math.hypot(base.x - cx, base.z - cz) < 46) { const a = Math.atan2(cx - base.x, cz - base.z), r = Math.min(W.map.area[2] * .8, 60); u.pos.x = W.map.area[0] + Math.sin(a) * r; u.pos.z = W.map.area[1] + Math.cos(a) * r; } u.yaw = Math.atan2(base.x - u.pos.x, base.z - u.pos.z); return u;
}

function startMatch(mode, me, o = {}) {
  endMatch(); if (o.map) W.load(o.map); Gm.bossId = BOSSES[o.boss] ? o.boss : W.map.boss; Gm.skip = !!o.skip; const M = Gm.mode = { id: mode, ...MODES[mode] }; Gm.bossed = false; Gm.on = true; Gm.host = o.host !== false; Gm.online = !!o.online; Gm.t = 0; Gm.diff = o.diff || Gm.diff; Gm.stat = { dmg: 0, k: 0, d: 0, st: 0 }; Gm.over = false; Gm.warnT = 0; Gm.hitstop = 0; Gm.saidB = {}; Sync.reset();
  Gm.g = { phase: 'play', t: M.time || 0, sA: 0, sB: 0, wave: 0, res: 3 + (o.humans || 1), rest: 4, win: 0, id: o.id || 1 }; W.resetCity();
  const [p, y] = spawnAt(me.team || 0, me.slot || 0); Gm.me = mkUnit({ id: me.id || 'me', team: me.team || 0, frame: me.frame, load: { ...me.load }, paint: me.paint, name: me.name, slot: me.slot || 0 }); Gm.me.pos.copy(p); Gm.me.yaw = Gm.me.aimYaw = y; Gm.me.invT = 2;
  for (const b of W.beacons) b.m.visible = b.beam.visible = M.kind === 'war';
  if (Gm.host) { const h = o.humans || 1, hA = o.hA === undefined ? 1 : o.hA, hB = o.hB || 0; if (M.kind === 'mission') for (let i = h; i < 1 + (M.ally || 0); i++) spawnBot(0, i); if (M.kind === 'war' || M.kind === 'duel') { for (let i = hA; i < M.size; i++) spawnBot(0, i); for (let i = hB; i < M.size; i++) spawnBot(1, i); } if (M.kind === 'range') { const c0 = W.map.id === 'dam' ? 78 : 0; [[0, 40 + c0, 'singh'], [-22, 12 + c0, 'kinnari'], [22, -12 + c0, 'kocha']].forEach(([x, z, f], i) => { const u = mkUnit({ frame: f, load: { R: 'rifle', L: 'shield', B: 'missile' }, team: 1, ai: true, dummy: true, name: 'หุ่นเป้า ' + FRAMES[f].th, paint: 5 }); u.pos.set(x, W.ground(x, z, 40), z); u.yaw = Math.PI * 0; u.home = u.pos.clone(); }); { const z = W.map.id === 'dam' ? 150 : W.map.void ? 52 : 92; Gm.me.pos.set(0, W.ground(0, z, 40), z); } } }
  UI.start(M);
}
function endMatch() { LN.abort(); Cine.abort(); for (const u of [...Gm.units]) rmUnit(u); for (const d of Gm.domes) W.scene.remove(d.m); Gm.units = []; Gm.proj = []; for (const b of Gm.bits) if (b.fix) W.scene.remove(b.fix); for (const m of Gm.mines) W.scene.remove(m.m); Gm.domes = []; Gm.bits = []; Gm.pools = []; Gm.mines = []; Gm.me = null; Gm.on = false; }

/* กติกาฝั่งหัวหน้าห้อง */
function hostRules(dt) {
  const g = Gm.g, M = Gm.mode, hum = Gm.units.filter(u => u.kind === 'mech' && !u.ai), alive = Gm.units.filter(u => u.team === 1 && !u.dead); if (g.phase !== 'play') return;
  if (M.time) { g.t -= dt; }
  /* บอทเกิดใหม่ */
  for (const u of [...Gm.units]) if (u.dead && u.ai && u.local) { u.respT -= dt; if (u.kind !== 'mech' || u.once) { if (u.respT < 6) rmUnit(u); } else if (u.dummy) { if (u.respT < 5) { revive(u, u.home, 0); } } else if (u.respT <= (M.kind === 'mission' ? -8 : 0)) { const [p, y] = spawnAt(u.team, u.slot || 0); revive(u, p, y); } }
  if (M.kind === 'war') {
    for (const b of W.beacons) { let a = 0, c = 0; for (const u of Gm.units) if (!u.dead && Math.hypot(u.pos.x - b.x, u.pos.z - b.z) < 18 && Math.abs(u.pos.y - b.y) < 16) { const w = u.isPilot ? 1.5 : 1; if (u.team === 0) a += w; else c += w; } if (a > 0 !== c > 0) b.p = clamp(b.p + (a > 0 ? 1 : -1) * dt * .22 * Math.min(2, a + c), -1, 1); const o = b.own; if (b.p >= 1) b.own = 1; else if (b.p <= -1) b.own = -1; else if (b.own === 1 && b.p < 0 || b.own === -1 && b.p > 0) b.own = 0; if (b.own === 1) g.sA += dt * .55; if (b.own === -1) g.sB += dt * .55; }
    if (g.sA >= M.goal || g.sB >= M.goal || g.t <= 0) finish(g.sA === g.sB ? 3 : g.sA > g.sB ? 1 : 2);
  }
  if (M.kind === 'duel' && (g.sA >= M.goal || g.sB >= M.goal || g.t <= 0)) finish(g.sA === g.sB ? 3 : g.sA > g.sB ? 1 : 2);
  if (M.kind === 'mission') {
    const n = Math.max(1, hum.length + Gm.units.filter(u => u.ai && u.team === 0).length * .5), sc = 1 + .38 * (n - 1); if (g.res < 0) g.res = 0; if (hum.length && g.res <= 0 && hum.every(u => u.dead)) return finish(2);
    const boss = Gm.units.find(u => u.isBoss), last = M.rush ? 5 : 5, stage = M.rush ? g.wave > 0 : g.wave === 5;
    if (stage && Gm.bossed) { if (boss && !boss.dead) return; if (boss) { if (boss.kind === 'mech' && boss.respT > 5.5) return; rmUnit(boss); } Gm.bossed = false; for (const u of [...Gm.units]) if (u.team === 1) die(u, null); if (g.wave >= last) return finish(1); g.rest = 8; return; }
    /* กันเกมค้าง: ไม่มีใครเจ็บนาน 35 วิ ให้ศัตรูย้ายมาใกล้ผู้เล่น */
    { let hp = 0; for (const u of alive) hp += u.ap; if (hp !== g.hp0) { g.hp0 = hp; g.idle = 0; } g.idle = (g.idle || 0) + dt; if (g.idle > 35 && alive.length && !alive.some(u => u.isBoss)) { g.idle = 0; const h = hum.find(u => !u.dead); if (h) for (const u of alive) { const p = spot(h.pos, rnd(45, 60)); if (u.kind === 'boat') { rmUnit(u); spawnMob('tank', p); } else { u.pos.copy(p); if (u.kind === 'drone' || u.kind === 'medic') u.pos.y += 14; u.vel.set(0, 0, 0); FX.sphere(ctr(u), 2, 9, .5, [1, .3, .2], 2, 1.4); } } } }
    if (!alive.length) { g.rest -= dt; if (g.rest <= 0) {
      if (Gm.skip && !M.rush && g.wave === 0) g.wave = 4; g.wave++; g.rest = 7; const base = new V3(); let k = 0; hum.forEach(u => { if (!u.dead) { base.add(u.pos); k++; } }); base.multiplyScalar(1 / (k || 1)); base.y = 0;
      const S = (kind, m) => { if (kind === 'spider' && W.map.void) kind = 'drone'; for (let i = 0; i < Math.round(m * sc); i++) { const c = rnd(65, 110); let p = spot(base, c); if (kind === 'boat') { p = null; for (let q = 0; q < 30 && !p; q++) { const z = ring(base, rnd(45, 130)); if (W.ground(z.x, z.z, 999) < .3) p = z; } if (!p) { spawnMob('tank', spot(base, c)); continue; } } if (kind === 'gunner') for (let q = 0; q < 8; q++) { const z = spot(base, 110), y = W.ground(z.x, z.z, 200); if (y > p.y) p = z.setY(y); } spawnMob(kind, p); } }, H = m => { for (let i = 0; i < Math.max(1, Math.round(m * Math.min(sc, 2))); i++) spawnFoeMech(spot(base, rnd(60, 95)), .62); }, G1 = W.map.water ? 'boat' : W.map.void ? 'gunner' : 'tank';
      if (M.rush || g.wave === 5) { spawnBoss(M.rush ? BKEYS[g.wave - 1] : Gm.bossId, n, base); Gm.bossed = true; }
      else if (g.wave === 1) { S('drone', 3); S(G1, 1); S('spider', 2); } else if (g.wave === 2) { S('drone', 2); S(G1, 1.4); S('gunner', 1); H(1); } else if (g.wave === 3) { S('spider', 3); S('medic', 1); H(1.6); } else { S('drone', 2); S('gunner', 1); S('medic', 1); H(2.4); }
    } }
  }
}
function finish(w) { if (Gm.g.phase !== 'play') return; Gm.g.phase = 'over'; Gm.g.win = w; }

/* ============================================================
   หนึ่งก้าวของเกม
   ============================================================ */
function stepGame(dt) {
  if (Gm.hitstop > 0) { Gm.hitstop -= dt; dt *= .12; } if (Gm.live) Gm.t += dt; if (Gm.warnT > 0) Gm.warnT -= dt; if (Gm.bc > 0) Gm.bc -= dt; const g = Gm.g, fz = frozen();
  for (const u of [...Gm.units]) {
    if (!u.dead) model(u); if (u.m) u.m.root.visible = !u.dead || u.kind === 'boss'; if (u.mq && !u.dead) stepMortar(u, dt); if (u.scope && u.m && !u.dead) FX.beam(tipOf(u, 'R'), u.aimP, .07, foes(u, Gm.me || u) ? [1, .1, .08] : [.2, 1, .6], .04).b = .7; if (u.cine) continue;
    if (u.local) {
      if (u.dead && !u.ai) { u.respT -= dt; if (u.respT <= 0 && g.phase === 'play' && (Gm.mode.kind !== 'mission' || g.res > 0)) { const [p, y] = spawnAt(u.team, u.slot); if (Gm.mode.kind === 'mission') { const a = Gm.units.find(q => q !== u && !q.dead && q.team === 0); if (a) p.copy(spot(a.pos, 12)); p.y += 60; } revive(u, p, y); if (Gm.mode.kind === 'mission') u.ground = false; } }
      if (u.dead) continue;
      if (u.kind === 'boss') stepBoss(u, dt); else if (u.kind !== 'mech') { if (!fz) stepMob(u, dt); } else if (u.isPilot) stepPilot(u, dt); else { if (u.ai) { if (u.dummy) { for (const k in u.c) u.c[k] = k === 'x' || k === 'y' ? 0 : false; } else if (fz) idle(u.c); else aiMech(u, dt); } else if (!Gm.live) idle(u.c); if (g.phase === 'over') for (const k in u.c) if (k !== 'x' && k !== 'y') u.c[k] = false; stepMech(u, dt); if (u.dummy) { u.ap = Math.min(u.maxAp, u.ap + 900 * dt * (u.hurtT > 0 ? 0 : 1)); if (u.hurtT > 0) u.hurtT -= dt * .4; } if (u.c.ej && !u.ejp && u.stagT <= 0 && !u.ai && !u.isPilot && Gm.mode.kind !== 'duel') { eject(u); u.pc.ej = true; } u.ejp = u.c.ej; }
      if (u.volley) volley(u, dt);
    } else stepRemote(u, dt);
  }
  Net.flags(); stepProj(dt); stepBits(dt); stepHaz(dt); stepDomes(dt); if (Gm.host && Gm.live) hostRules(dt); if (g.phase === 'over' && !Gm.over) { Gm.over = true; UI.over(g.win); }
}
/* ยูนิตของเครื่องอื่น: เดินต่อตามความเร็วแล้วค่อย ๆ ดึงเข้าหาตำแหน่งจริง */
function stepRemote(u, dt) {
  if (u.flash > 0) u.flash -= dt * 7; if (u.fireHot > 0) u.fireHot -= dt; if (u.landT > 0) u.landT -= dt; if (u.qbT > 0) u.qbT -= dt; if (u.dead) return; if (u.kind === 'boss') { stepBoss(u, dt); } else u.pos.addScaledVector(u.vel, dt); if (u.np) { u.np.addScaledVector(u.vel, dt); const d = u.np.distanceTo(u.pos); if (d > 30) u.pos.copy(u.np); else u.pos.lerp(u.np, 1 - Math.exp(-10 * dt)); } { u.yaw += wrapA((u.nyaw || 0) - u.yaw) * (1 - Math.exp(-14 * dt)); u.pitch = damp(u.pitch, u.npit || 0, 14, dt); u.aimYaw = u.nyaw || 0; }
  if (u.swing > 0) { const a = 1 - u.swing / u.swingT; u.swing -= dt; const b = 1 - u.swing / u.swingT; if (a < .5 && b >= .5) slash(u, WEAPONS[u.wlk]); if (u.trail && u.m && b > .2 && b < .85) u.trail.push(u.m.S.bladeBase.getWorldPosition(tmp), u.m.S.bladeEnd.getWorldPosition(tmp2), u.m.root.position); if (u.swing <= 0) u.combo++; }
  if (u.volley) volley(u, dt); if (u.tgt && !u.tgt.dead) { ctr(u.tgt, u.aimP); const w = u.w && u.w.R.W; if (u.scope) u.aimP.copy(ctr(u, tmp)).addScaledVector(dirOf(u.aimYaw, u.pitch, tmp2), 160); else if (w && w.spd) u.aimP.addScaledVector(u.tgt.vel, u.aimP.distanceTo(u.pos) / w.spd); } else u.aimP.copy(ctr(u, tmp)).addScaledVector(dirOf(u.aimYaw, u.pitch, tmp2), 160);
}
function poseAll(dt) { for (const u of Gm.units) { if (!u.dead) model(u); if (!u.m || (u.dead && u.kind !== 'boss')) continue; if (!u.onStep) u.onStep = () => { if (u.kind === 'boss') { SND.step(u.pos, 1.5); FX.shake = Math.max(FX.shake, .55 * clamp(1 - W.cam.position.distanceTo(u.pos) / 150, 0, 1)); if (u.bt === 'yak') { const f = u.m.S['foot' + (u.m.st ? 'L' : 'R')].getWorldPosition(new V3()); dirt(f.x, f.z, 0, 5); FX.ring(f.x, Math.max(.15, RULES.street + .3), f.z, 5, 26, 1.5, [.5, .55, .5], .6); } else dirt(u.pos.x, u.pos.z, 15, 4); } else { SND.step(u.pos, u === Gm.me ? .5 : .4); if (W.wet(u.pos.y)) { FX.splash(u.pos.x, u.pos.z, 1.2); FX.ring(u.pos.x, Math.max(.15, u.pos.y + .2), u.pos.z, 1, 7, .9, [.45, .5, .47], .5); } } }; if (u.isPilot) posePilot(u.m, u, dt); else if (u.kind === 'mech') { if (u.jamT > 0 && Math.random() < .3) FX.spark(ctr(u, tmp), 2, [.5, .6, 1], 12, .3, .5); u.seeVeil = Gm.me && u.team === Gm.me.team; poseMech(u.m, u, dt); const gs = u.ground && Math.hypot(u.vel.x, u.vel.z) > 19; if (gs && !W.wet(u.pos.y) && !W.map.void && Math.random() < .3) FX.smoke.emit(u.pos.x + rnd(-1.5, 1.5), u.pos.y + .4, u.pos.z + rnd(-1.5, 1.5), -u.vel.x * .1, rnd(1, 3), -u.vel.z * .1, W.map.dustC || [.36, .34, .31], .8, 1.2, 4, .32, 0, 1); if (gs && W.wet(u.pos.y) && Math.random() < .5) { FX.smoke.emit(u.pos.x + rnd(-1.5, 1.5), Math.max(.2, u.pos.y + .3), u.pos.z + rnd(-1.5, 1.5), -u.vel.x * .2, rnd(3, 7), -u.vel.z * .2, [.55, .6, .57], .6, 1, 3.4, .38, 9); if (Math.random() < .18) FX.ring(u.pos.x, Math.max(.14, u.pos.y + .2), u.pos.z, 2, 9, .9, [.45, .5, .47], .4); } if (u.odT > 0 && Math.random() < .6) { const c = ctr(u, tmp); FX.fire.emit(c.x + rnd(-2.5, 2.5), c.y + rnd(-4, 4), c.z + rnd(-2.5, 2.5), 0, rnd(3, 9), 0, [1, .55, .18], .5, 1.6, .2); } if (u.ap < u.maxAp * .3 && Math.random() < .16) { const c = ctr(u, tmp); FX.puff(c, 1, 1.4, [.09, .09, .085], 1.3, 4, .5); if (Math.random() < .3) FX.spark(c, 4, [1, .8, .4], 12, .3, .4); } } else if (u.kind === 'boss') POSE[u.bt](u.m, u, dt); else poseMob(u.m, u, dt); } }
