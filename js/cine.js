/* ============================================================
   cine.js : ฉากเปิดตัวบอส ฉากล้มบอส และฉากชัยชนะ
   + ระบบเริ่มพร้อมกัน (Sync): เกมยังไม่เดินจนกว่าทุกคนจะลงสนามครบ
   ฉากบอสใช้บอสตัวจริงในเกม ท่าเปิดตัวจึงตรงกันทุกเครื่อง
   ระหว่างฉาก ทุกฝ่ายหยุดและไม่มีใครเจ็บ
   ============================================================ */
const idle = c => { for (const k in c) c[k] = k === 'x' || k === 'y' ? 0 : false; };
const frozen = () => !Gm.live || Gm.bc > 0;

/* ---------- เริ่มพร้อมกัน ---------- */
const Sync = {
  reset() { Gm.live = Gm.rdy = Gm.go = Gm.seen = false; Gm.cd = 0; Gm.wT = 0; Gm.bc = 0; Gm.wait = null; },
  step(dt) {
    if (!Gm.on || Gm.live) return; Gm.wT += dt; const pvp = Gm.mode.kind === 'war' || Gm.mode.kind === 'duel';
    if (!Gm.go) {
      if (Gm.host) { let n = Gm.rdy ? 1 : 0, all = 1; if (Gm.online) for (const r of Net.roster()) if (!r.me) { all++; if (r.pr.rd === Net.mid) n++; } Gm.wait = [n, all]; if (Gm.rdy && (n >= all || Gm.wT > 28)) { Gm.go = true; Net.push(true); } }
      else { const h = Net.host(); let n = 0, all = 0; for (const r of Net.roster()) { all++; if (r.me ? Gm.rdy : r.pr.rd === Net.mid) n++; } Gm.wait = [n, all]; if (h && h.pr.go === Net.mid) Gm.go = true; }
      if (Gm.go) { Gm.cd = pvp && Gm.rdy ? 3 : 0; if (Gm.cd) SND.t({ f: 740, d: .13, v: .16, ty: 'square' }); }
    } else if (Gm.rdy) { const a = Math.ceil(Gm.cd); Gm.cd -= dt; const b = Math.ceil(Gm.cd); if (b < a && b > 0) SND.t({ f: 740, d: .13, v: .16, ty: 'square' }); if (Gm.cd <= 0) { Gm.live = true; if (pvp) { SND.t({ f: 1480, d: .5, v: .18, ty: 'square' }); UI.call('เริ่ม!', '', '#8dffc0'); } } }
  },
};

const Cine = {
  on: false, k: '', t: 0, L: 0,
  want() { return Save.intro > 0; },
  dirAt(a) { return new V3(Math.sin(a), 0, Math.cos(a)); },
  /* หาจุดวางกล้องรอบเป้าที่ไม่มีอะไรบัง เริ่มจากมุมที่อยากได้ */
  spot(P, y, R, a0, h) { let best = null, bs = -1e9; const o = new V3(P.x, y, P.z), hi = new V3(P.x, y + 10, P.z); for (const d of [0, .4, -.4, .8, -.8, 1.25, -1.25, 1.8, -1.8, 2.5, -2.5]) { const v = Cine.dirAt(a0 + d), l = Math.min(R, W.ray(o, v, R + 3) - 2), x = P.x + v.x * l, z = P.z + v.z * l, g = W.ground(x, z, y + 4), gy = Math.max(g < -100 ? (W.map.void ? 0 : RULES.street) : g, W.map.water ? 0 : -99) + h, cp = new V3(x, gy, z), s = Math.min(l, R) - Math.abs(d) * 3 - Math.max(0, gy - y) * 2 - (W.los(cp, o) ? 0 : 45) - (W.los(cp, hi) ? 0 : 20); if (s > bs) { bs = s; best = cp; } } return best; },
  head(u, o) { const S = u.m.S; if (u.bt === 'crab') { S.body.updateWorldMatrix(true, false); return S.body.localToWorld((o || new V3()).set(0, 6, 7)); } return S.head.getWorldPosition(o || new V3()); },

  begin(k, o = {}) {
    if (LN.on || !Gm.on || !Gm.me) return; if (Cine.on) Cine.stop(); Cine.on = true; Cine.k = k; Cine.t = 0; Cine.pt = 0; Cine.o = o; Cine.u = o.u; Cine.w = 0; Cine.panel = false; const me = Gm.me; me.cine = true; me.cut = true; me.vel.set(0, 0, 0); me.ab = false; me.zip = null; me.swing = 0; idle(me.c); UI.go('cine');
    if (k === 'boss') { const u = o.u, y = u.yaw, b = u.bt || 'ace'; Cine.b = b; const Q = { yak: [2.1, 3.25, 4.6, 58, 62], naga: [1.35, 2.75, 4.2, 44, 40], crab: [2, 3.15, 4.5, 50, 66], hong: [1.9, 3.05, 4.4, 46, 84], ace: [1.9, 3.1, 4.5, 21, 19] }[b]; Cine.q = Q; Cine.L = Q[2]; const P = u.pos, by = b === 'ace' ? Math.max(W.ground(P.x, P.z, P.y), W.map.void ? 0 : RULES.street) : Math.max(RULES.street, 0); Cine.gy = by; Cine.A = Cine.spot(P, by + 9, Q[3], y - .5, 2.4); Cine.C = null; Cine.hd = null; SND.alarm(); SND.t({ f: 55, f2: 41, d: 2.4, v: .5, ty: 'sawtooth' }); }
    if (k === 'kill') { const u = o.u; Cine.b = u.bt || 'ace'; Cine.P = u.pos.clone(); Cine.L = Cine.b === 'ace' ? 2.9 : 9; const R = { yak: 66, naga: 52, crab: 56, hong: 58, ace: 24 }[Cine.b], me2 = Math.atan2(me.pos.x - u.pos.x, me.pos.z - u.pos.z), y = Math.max(RULES.street, W.ground(u.pos.x, u.pos.z, 60) < -100 ? 0 : 0); Cine.A = Cine.spot(u.pos, y + 14, R, me2 + .3, 12); Cine.C = Cine.spot(u.pos, y + 14, R * 1.12, me2 - .7, 17); if (Cine.b === 'ace') Cine.A.y = Math.max(Cine.A.y - 7, u.pos.y + 2.5); Cine.end2 = 0; SND.n({ f: 200, f2: 60, d: 1.6, v: .9 }); }
    if (k === 'win') Cine.enterWin();
  },
  /* จบฉาก กลับไปคุมหุ่นต่อ */
  finish() { const k = Cine.k, o = Cine.o; if (k === 'win') { if (!Cine.panel) { Cine.panel = true; Cine.t = Math.max(Cine.t, 6.6); o.cb(); } return; } Cine.stop(); const me = Gm.me; if (!Gm.on || !me) return; In.dx = In.dy = 0; In.k = {}; In.m = [0, 0, 0]; me.invT = Math.max(me.invT, k === 'boss' ? 1.2 : .6); if (k === 'boss' && o.u && !o.u.dead) { const c = ctr(o.u, new V3()).sub(me.pos); In.yaw = Math.atan2(c.x, c.z); In.pit = clamp(Math.atan2(c.y - 6, Math.hypot(c.x, c.z)), -.3, .5); } UI.go('play'); if (In.dev !== 'touch' && !In.locked) In.grab(); if (o.msg) { UI.radio(o.msg); H.radT = 9; } Cam.piv.copy(me.pos); Cam.fov = 78; },
  stop() { if (Cine.k === 'win') Cine.leaveWin(); Cine.on = false; Cine.k = ''; const me = Gm.me; if (me) me.cine = me.cut = false; },
  abort() { if (Cine.on) Cine.stop(); },
  skip() { if (Cine.on && Cine.t > .35 && !Cine.panel) { SND.ui(660); Cine.finish(); } },
  pad() { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g && g.connected && g.mapping === 'standard'), p = !!(g && (g.buttons[0].pressed || g.buttons[9].pressed)); if (p && !Cine.pb) { In.dev = 'pad'; Cine.skip(); } Cine.pb = p; },

  step(dt) {
    Cine.pt = Cine.t; Cine.t += dt; Cine.pad(); if (!Cine.on) return; FX.tr.count = 0; const me = Gm.me, t = Cine.t, u = Cine.u;
    if (Cine.k === 'win') { Cine.win(dt); return; }
    const sl = Cine.k === 'kill' && !Gm.online && t < 1 ? .35 : 1; me.invT = Math.max(me.invT, .5); me.vel.set(0, 0, 0); stepGame(dt * sl); if (!Cine.on || !Gm.on) return; poseAll(dt * sl); UI.story(); if (!Cine.on || Cine.k === 'win') return; FX.tick(dt * sl); W.tick(dt, u.pos);
    Cine.cam(dt); const gone = !Gm.units.includes(u);
    if (Cine.k === 'boss') { if (t >= Cine.L || gone) Cine.finish(); } else { if (Cine.b !== 'ace' && (gone || u.dead)) Cine.end2 += dt; if (Cine.end2 > .9 || t > Cine.L) Cine.finish(); }
  },
  cam(dt) {
    const c = W.cam, t = Cine.t, u = Cine.u, p = c.position, q = tmp4, k = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, nar = c.aspect < .9 ? 1.4 : 1, b = Cine.b; let fv = 50;
    if (Cine.k === 'boss') { const [a1, a2, L] = Cine.q, P = u.pos, gy = Cine.gy;
      if (t < a1) { p.copy(Cine.A); if (b === 'yak') q.set(P.x, gy + lerp(5, 27, k(.4, a1)), P.z); else if (b === 'crab') q.set(P.x, gy + lerp(3, 13, k(.3, a1)), P.z); else if (b === 'naga') q.set(P.x, gy + lerp(2, 10, k(.9, a1)), P.z); else q.copy(P).setY(P.y + (b === 'ace' ? 5 : 0)); fv = lerp(56, 50, k(0, a1)); }
      else if (t < a2) { const h = u.m ? Cine.head(u, tmp3) : tmp3.copy(P), D = { yak: 21, naga: 23, crab: 25, hong: 21, ace: 8.6 }[b], r = lerp(1.12, .92, k(a1, a2)) * D * nar; if (Cine.hd === null) { let bs = -1; for (const d of [1, -1, .1, 2, -2, 3, -3]) { const l = Math.min(D * 1.3, W.ray(h, Cine.dirAt(u.yaw + d * .5), D * 1.3)) - Math.abs(d); if (l > bs) { bs = l; Cine.hd = d; } } } const a = u.yaw + Cine.hd * lerp(.55, .3, k(a1, a2)); p.set(h.x + Math.sin(a) * r, h.y + D * (b === 'crab' ? .12 : b === 'ace' ? .06 : -.1), h.z + Math.cos(a) * r); q.copy(h); if (b === 'naga') q.y += 1; fv = 38; }
      else { if (!Cine.C) { Cine.C = Cine.spot(P, gy + (b === 'hong' ? 26 : 12), Cine.q[4], u.yaw + (b === 'naga' ? .75 : .5), b === 'ace' ? 1.8 : b === 'crab' ? 13 : 5); if (b === 'hong') Cine.C.y = Math.max(Cine.C.y, P.y - 9); } const e = k(a2, L); p.copy(Cine.C).lerp(q.set(P.x, Cine.C.y, P.z), e * .1); q.set(P.x, b === 'yak' ? gy + 24 : b === 'crab' ? gy + 12 : b === 'naga' ? P.y - 6 : b === 'hong' ? P.y : P.y + 5.4, P.z); const s = tmp3.subVectors(q, p).setY(0).normalize(), o = nar > 1 ? 0 : { yak: 17, naga: 10, crab: 13, hong: 12, ace: 5 }[b]; q.x += s.z * o; q.z -= s.x * o; fv = b === 'ace' ? 46 : 54; }
    } else { const P = b === 'ace' ? Cine.P : u.pos, die = u.actT || 0, D = BDUR[b] ? BDUR[b].die : 9, cut = b !== 'ace' && die > D - 3.1; if (cut && !Cine.cutT) Cine.cutT = t; if (!cut) Cine.cutT = 0; const e = cut ? t - Cine.cutT : t; p.copy(cut ? Cine.C : Cine.A); const v = tmp3.subVectors(p, P).setY(0), l = v.length(), a = Math.atan2(v.x, v.z) + e * .05, r = l * (cut ? 1 + e * .02 : 1 - e * .05); p.x = P.x + Math.sin(a) * r; p.z = P.z + Math.cos(a) * r; if (b === 'ace') q.copy(P).setY(P.y + 5); else ctr(u, q); fv = cut ? 54 : lerp(46, 40, clamp(e / 2.4, 0, 1)); }
    fv *= nar > 1 ? 1.2 : 1; const s = FX.shake * FX.shake * .3 + FX.shake * .08, w = W.time * 34; p.x += Math.sin(w) * s * .6; p.y += Math.sin(w * 1.3 + 2) * s * .6; c.up.set(0, 1, 0); c.lookAt(q); if (Math.abs(c.fov - fv) > .02) { c.fov = fv; c.updateProjectionMatrix(); } W.camVel = null;
  },

  /* ---------- ชัยชนะ: ทั้งทีมลงมายืนกลางแมพ ชูอาวุธ ---------- */
  enterWin() {
    const me = Gm.me, S = [...W.map.show]; { /* หมุนเวทีไปหามุมที่กล้องไม่โดนอะไรบัง */ const o = new V3(), d = new V3(); let bs = -1; const A0 = S[4]; for (const da of [0, .3, -.3, .6, -.6, .95, -.95, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5, 3.1]) { let sc = 0, mn = 34; for (const e of [-.42, -.2, 0, .12, .25, .5, .62]) for (const y of [2.5, 7]) { const a = A0 + da + e; d.set(Math.cos(a), 0, Math.sin(a)); for (const q of [0, 7, -7]) { o.set(S[0] - Math.sin(a) * q, S[1] + y, S[2] + Math.cos(a) * q); const l = Math.min(34, W.ray(o, d, 35)); sc += l; if (!q && e > -.2 && e < .3) mn = Math.min(mn, l); } } sc -= Math.abs(da) * 12; if (sc > bs) { bs = sc; S[4] = A0 + da; Cine.rm = Math.max(15, mn - 2); } } }
    const y0 = Math.PI / 2 - S[4] + .1; Cine.S = S; Gm.proj = []; for (const u of Gm.units) { if (u.m) u.m.root.visible = false; if (u.husk) u.husk.m.root.visible = false; } for (const d of Gm.domes) d.m.visible = false; for (const b of W.beacons) b.m.visible = b.beam.visible = false; for (const o of FX.bm) { o.t = 0; o.m.visible = false; }
    const mk = (q, x, y, z, dl) => { const m = buildMech(q.frame, q.load, q.paint); W.scene.add(m.root); const u = { pos: new V3(x, y + 60, z), vel: new V3(), yaw: y0, pitch: 0, ground: false, stagT: 0, downT: 0, landT: 0, fireHot: 0, wl: WEAPONS[q.load.L], wlk: q.load.L, invT: 0, flash: 0, seed: dl * 9 + 1, ab: false, siege: 0, veilT: 0 }; for (let i = 0; i < 4; i++) poseMech(m, u, .1); return { m, u, y, dl, z }; };
    const F = Cine.dirAt(y0), R = new V3(-F.z, 0, F.x); Cine.U = [mk(me, S[0], S[1], S[2], .15)]; const mates = Gm.units.filter(u => u !== me && u.kind === 'mech' && u.team === me.team && !u.dummy && !u.ace).slice(0, 5); let n = 0;
    for (const [s, b] of [[9.5, 3.5], [-9.5, 3.5], [18.5, 8], [-18.5, 8], [0, 14]]) { if (n >= mates.length) break; const x = S[0] + R.x * s - F.x * b, z = S[2] + R.z * s - F.z * b, g = W.ground(x, z, S[1] + 4); if (g < -100 || Math.abs(g - S[1]) > 6) continue; Cine.U.push(mk(mates[n++], x, g, z, .4 + n * .16)); }
    Cine.sv = { r: W.rainM.visible, s: W.sunL.intensity, e: W.fin.uniforms.ex.value }; Cine.fl = .4; Cine.ld = []; Cine.mvp = Gm.units.filter(u => u.kind === 'mech' && u.team === me.team && !u.dummy).sort((a, b) => b.dmg - a.dmg)[0] || me;
    const N = d => 110 * Math.pow(2, d / 7); [[0, 14], [.16, 16], [.32, 18], [.48, 21], [.8, 18], [.96, 21], [1.12, 25], [1.44, 28]].forEach(([a, d], i) => { for (const [m, v] of [[1, .16], [2, .1], [.5, .1]]) SND.t({ f: N(d) * m, d: i === 7 ? 1.6 : .34, v, ty: 'triangle', at: 1.5 + a }); });
  },
  leaveWin() { for (const o of Cine.U || []) freeM(o.m); Cine.U = []; const v = Cine.sv; if (v) { W.rainM.visible = v.r; W.sunL.intensity = v.s; W.fin.uniforms.ex.value = v.e; } Cine.sv = null; },
  win(dt) {
    const t = Cine.t, c = W.cam, S = Cine.S, nar = c.aspect < .9 ? 1.45 : 1, k = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, br = k(2, 5), v = Cine.sv; W.sunL.intensity = v.s * (1 + .35 * br); W.fin.uniforms.ex.value = v.e * (1 + .1 * br); if (br > .5) W.rainM.visible = false;
    Cine.U.forEach((o, i) => { const e = clamp((t - o.dl) / 1.15, 0, 1), u = o.u, y = u.pos.y; u.pos.y = o.y + 60 * Math.pow(1 - e, 1.6); u.vel.y = dt > 0 ? clamp((u.pos.y - y) / dt, -40, 0) : 0; if (e < 1) { u.ground = false; if (e > .45 && Math.random() < .8) FX.fire.emit(u.pos.x + rnd(-1.4, 1.4), u.pos.y + .6, u.pos.z + rnd(-1.4, 1.4), 0, -24, 0, [1, .7, .35], .2, 2.2, .4); } else if (!Cine.ld[i]) { Cine.ld[i] = 1; u.ground = true; u.vel.y = 0; u.landT = .45; SND.step(u.pos, 1.5); SND.boom(u.pos, 4); FX.shake = Math.max(FX.shake, i ? .35 : .9); FX.ring(u.pos.x, Math.max(.15, o.y + .3), u.pos.z, 3, 18, .8, [.7, .7, .6], .8); FX.puff(tmp4.copy(u.pos).setY(o.y + 1), 9, 4, W.map.dustC || [.45, .48, .46], 1.2, 4, .45); } if (u.landT > 0) u.landT -= dt;
      poseMech(o.m, u, dt); const r = k(2.35 + i * .12, 2.95 + i * .12), q = o.m.S; if (r > 0) { q.armR.rotation.x = lerp(q.armR.rotation.x, -2.75, r); q.armR.rotation.z = lerp(q.armR.rotation.z, -.22, r); q.foreR.rotation.x = lerp(q.foreR.rotation.x, -.25, r); q.torso.rotation.x -= .1 * r; q.head.rotation.x -= .12 * r; } o.m.mat.u.uGlow.value = 1 + 1.6 * r * (1 - k(3.2, 4.4)); });
    /* พลุสัญญาณ */
    Cine.fl -= dt; if (t > 3.6 && Cine.fl <= 0) { Cine.fl = rnd(.35, .9); const a = Math.PI / 2 - S[4] + Math.PI + rnd(-.9, .9), r = rnd(45, 80), p = new V3(S[0] + Math.sin(a) * r, S[1] + rnd(26, 46), S[2] + Math.cos(a) * r), col = pick([[1, .75, .3], [.4, 1, .7], [1, .4, .3], [.6, .8, 1]]); FX.spark(p, 46, col, 20, 1.5, .8); FX.fire.emit(p.x, p.y, p.z, 0, 0, 0, col, .3, 12, 2); SND.boom(p, 4); }
    FX.tick(dt); W.tick(dt, Cine.U[0].u.pos); const p = c.position, y = S[1], at = (a, r, h) => p.set(S[0] + Math.cos(a) * r, y + h, S[2] + Math.sin(a) * r), A = S[4]; let fv = 50;
    if (t < 2.15) { at(A + lerp(.62, .5, k(0, 2.1)), 17.5 * nar, 1.5); tmp4.copy(Cine.U[0].u.pos).setY(Cine.U[0].u.pos.y + 5.6); fv = 54; }
    else if (t < 3.75) { const e = k(2.15, 3.75); at(A - lerp(.42, .2, e), lerp(12.5, 11, e) * nar, lerp(4.4, 5.4, e)); tmp4.set(S[0], y + lerp(7.4, 9.6, e), S[2]); fv = 52; }
    else { const e = k(3.75, 7.5), r = Math.min(lerp(23, 31, e) * nar, Cine.rm), a = A + .22 - e * .22 + Math.sin(Math.max(0, t - 7.5) * .1) * .3; at(a, r, lerp(3.2, 5, e)); tmp4.set(S[0], y + 7.4, S[2]); if (nar === 1 && !Cine.panel) { const o = 7; tmp4.x -= Math.sin(a) * o; tmp4.z += Math.cos(a) * o; } fv = 48; }
    const s = FX.shake * .1, w = W.time * 34; p.y += Math.sin(w) * s; c.up.set(0, 1, 0); c.lookAt(tmp4); if (Math.abs(c.fov - fv) > .02) { c.fov = fv; c.updateProjectionMatrix(); } W.camVel = null; if (t > 6.6 && !Cine.panel) Cine.finish();
  },

  /* ---------- ตัวหนังสือ ---------- */
  hud(x, w, h) {
    if (Cine.panel) return; const t = Cine.t, k = Cine.k, S = clamp(Math.min(w / 1180, h / 660), .56, 1.3), wide = w > h, bh = h * (wide ? .095 : .07) * clamp(t / .3, 0, 1), L = Math.max(22 * S, w * .045), tl = (a, b, i = .3, o = .25) => clamp((t - a) / i, 0, 1) * clamp((b - t) / o, 0, 1);
    const tx = (s, X, Y, sz, col, al = 'left', wt = 600, a = 1, it = '') => { if (a <= 0) return; x.globalAlpha = a; x.font = `${it}${wt} ${sz * S}px ${FT}`; x.textAlign = al; x.lineJoin = 'round'; x.lineWidth = 4 * S; x.strokeStyle = 'rgba(6,10,12,.6)'; x.strokeText(s, X, Y); x.fillStyle = col; x.fillText(s, X, Y); x.globalAlpha = 1; };
    x.textBaseline = 'middle'; const cuts = k === 'boss' ? [0, Cine.q[0], Cine.q[1]] : k === 'win' ? [0, 2.15, 3.75] : [0]; for (const c of cuts) if (t < c + .12 && t > c - .05) { x.fillStyle = `rgba(5,8,9,${t < c ? .8 : 1 - (t - c) / .12})`; x.fillRect(0, 0, w, h); }
    x.fillStyle = '#05080a'; x.fillRect(0, 0, w, bh); x.fillRect(0, h - bh, w, bh); let say = null;
    if (k === 'boss') { const B = BOSSES[Cine.b], a = tl(Cine.q[1] + .05, Cine.L + .2), Y = h - bh - 96 * S, o = (1 - clamp((t - Cine.q[1]) / .3, 0, 1)) * 30 * S; if (a > 0) { x.fillStyle = FO; x.globalAlpha = a; x.fillRect(L - 14 * S, Y - 40 * S, 4 * S, 104 * S); x.globalAlpha = 1; tx(B.th, L + o, Y, wide ? 66 : 52, IV, 'left', 700, a, 'italic '); tx(B.en, L + o, Y + 46 * S, 20, FO, 'left', 700, a); } say = ['ศูนย์', { yak: 'นี่ไม่ใช่แผ่นดินไหว มันกำลังลุกขึ้น!', naga: 'มีอะไรตัวยาวมากอยู่ใต้เท้าเรา!', crab: 'พื้นกำลังยกตัว ถอยออกจากตรงนั้น!', hong: 'สัญญาณใหญ่มาจากบนฟ้า มันลดระดับลงมา!', ace: 'จับสัญญาณหุ่นได้หนึ่งตัว มันคือสมิง!' }[Cine.b]]; }
    if (k === 'kill') { const B = BOSSES[Cine.b], s = Cine.b === 'ace' ? .8 : 0, big = Cine.b === 'ace' ? t > s : Cine.cutT && t > Cine.cutT + 1; if (big) { const a = clamp((t - (Cine.b === 'ace' ? s : Cine.cutT + 1)) / .3, 0, 1); tx('ทำลายเป้าหมาย', L, h - bh - 78 * S, wide ? 54 : 44, YL, 'left', 700, a, 'italic '); tx(B.th, L, h - bh - 36 * S, 20, IV, 'left', 700, a); } say = ['ศูนย์', big ? 'ยืนยัน เป้าหมายล่มแล้ว!' : 'มันจะระเบิดแล้ว ถอยออกมา!']; }
    if (k === 'win') { const M = Gm.mode, ms = M.kind === 'mission', a = tl(3.95, 6.6), Y = h - bh - 128 * S, o = (1 - clamp((t - 3.95) / .35, 0, 1)) * 30 * S, m = Cine.mvp; if (a > 0) { x.fillStyle = YL; x.globalAlpha = a; x.fillRect(L - 14 * S, Y - 40 * S, 4 * S, 136 * S); x.globalAlpha = 1; tx(ms ? 'ภารกิจสำเร็จ' : 'ชัยชนะ', L + o, Y, wide ? 66 : 48, IV, 'left', 700, a, 'italic '); tx(ms ? (M.rush ? 'ล้มบอสครบทั้ง 5 ตัว' : `${BOSSES[Gm.bossId].th} ล้มแล้วที่${W.map.th}`) : `${M.th} ที่${W.map.th}`, L + o, Y + 46 * S, 19, YL, 'left', 700, a); if (Cine.U.length > 1) tx(`ดาเมจสูงสุด  ${m.name || 'คุณ'}  ${Math.round(m.dmg).toLocaleString('en')}`, L + o, Y + 78 * S, 17, '#d5ded9', 'left', 500, a * clamp((t - 4.5) / .3, 0, 1)); } say = t < 2.1 ? null : ['ศูนย์', ms ? 'พื้นที่ปลอดภัยแล้ว ทุกหน่วยทำได้ดีมาก' : 'อีกฝ่ายถอนกำลังแล้ว ศึกนี้เป็นของเรา']; }
    if (say) { const Y = h - bh / 2; x.font = `600 ${17 * S}px ${FT}`; const W2 = x.measureText(say[0] + '  ' + say[1]).width, a = clamp(t / .4, 0, 1); tx(say[0], w / 2 - W2 / 2, Y, 17, '#ff9cc2', 'left', 700, a); tx(say[1], w / 2 + W2 / 2, Y, 17, IV, 'right', 600, a); }
    if (t > .5) tx(In.dev === 'touch' ? 'แตะเพื่อข้าม' : In.dev === 'pad' ? 'กด A เพื่อข้าม' : 'กด Space เพื่อข้าม', w - L, Math.max(bh / 2, 18 * S), 14.5, '#b9c7bf', 'right', 500, .85);
  },
  init() { addEventListener('keydown', e => { if (Cine.on && !Cine.panel && ['Space', 'Enter', 'Escape'].includes(e.code) && !e.repeat) { e.preventDefault(); Cine.skip(); } }); addEventListener('mousedown', () => { if (Cine.on && In.dev !== 'touch') Cine.skip(); }); addEventListener('touchstart', () => { if (Cine.on) Cine.skip(); }, { passive: true }); },
};
