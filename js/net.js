/* ============================================================
   net.js : เล่นออนไลน์ผ่านห้อง (p2p.js บนเว็บทั่วไป หรือห้องของ Claude Artifact)
   ใช้ presence อย่างเดียว ส่งสถานะ 20 ครั้ง/วินาที
     i  = ข้อมูลนิ่งของผู้เล่น (ชื่อ โครง อาวุธ สี ทีม)
     s  = สถานะหุ่นของตัวเอง
     ev = เหตุการณ์ล่าสุด (โดนยิง ตาย) ส่งซ้ำ 1.2 วินาทีกันหล่น
     g,b,bi = สถานะแมตช์และบอท เฉพาะหัวหน้าห้อง
   ============================================================ */
const Net = {
  lob: null, rm: null, code: '', isHost: false, mode: 'coop', team: 0, q: [], seq: 0, seen: {}, acc: 0, mid: 0, hostPeer: null, state: 'off', joinT: 0,
  async init() {
    try { const c = window.claude && window.claude.use ? window.claude : typeof P2P !== 'undefined' ? P2P : null; if (!c || !c.use) { Net.state = 'none'; return UI.net(); } Net.state = 'wait'; UI.net(); const r = await c.use('room'); if (!r) { Net.state = 'none'; return UI.net(); } Net.lob = r; Net.p2p = !!r.p2p; r.onPeers(() => UI.net(), () => { Net.state = 'none'; Net.lob = null; UI.net(); }); r.onConnection(ok => { Net.state = ok ? 'on' : 'wait'; UI.net(); const h = /^#([a-z0-9]{4})$/i.exec(location.hash); if (ok && Net.p2p && h && !Net.rm && !Net.busy) { UI.tab('l', 'l-net'); Net.enter(h[1].toLowerCase()); } }); } catch (e) { Net.state = 'none'; UI.net(); }
  },
  clean: s => String(s === undefined || s === null ? '' : s).replace(/[^\p{L}\p{M}\p{N} _.\-]/gu, '').slice(0, 14),
  num: (v, a, b, d = 0) => { v = +v; return isFinite(v) ? clamp(v, a, b) : d; },
  rooms() { if (!Net.lob) return []; return Net.lob.peers().filter(p => !p.sameTab && p.presence && p.presence.h && typeof p.presence.h === 'object').map(p => ({ c: Net.clean(p.presence.h.c), m: MODES[p.presence.h.m] ? p.presence.h.m : 'coop', n: Net.num(p.presence.h.n, 1, 9, 1), by: Net.clean(p.presence.h.by) || 'ผู้เล่น', on: !!p.presence.h.on })).filter(r => /^[a-z0-9]{4}$/.test(r.c)); },
  /* เข้าห้องและบอกสาเหตุถ้าเข้าไม่ได้ */
  async enter(code) { if (Net.busy) return; try { await Net.open(code, false); if (Net.rm && Net.p2p) { try { history.replaceState(null, '', '#' + code); } catch (e) { } UI.toast('เข้าห้อง ' + code.toUpperCase() + ' แล้ว'); } } catch (e) { Net.fail(e, 'เข้าห้องไม่ได้ ลองใหม่อีกครั้ง'); } },
  fail(e, m) { Net.busy = false; Net.rm = null; Net.code = ''; Net.isHost = false; UI.nh = ''; UI.toast(Net.p2p && e && e.message ? e.message : m); UI.net(); },
  link() { return location.origin + location.pathname + '#' + Net.code; },
  async open(code, host) {
    await Net.leave(); Net.code = code; Net.isHost = host; Net.seen = {}; Net.q = []; Net.joinT = Date.now(); Net.mid = 0; Net.team = 0;
    Net.busy = true; UI.net(); const r = Net.p2p ? await Net.lob.join('im-' + code, host) : await Net.lob.join('im-' + code); Net.busy = false; Net.rm = r; if (!host) { await new Promise(q => setTimeout(q, 1200)); if (!Net.p2p && r.peers().filter(p => p.presence && p.presence.i).length >= 6) { await Net.leave(); UI.toast('ห้องเต็มแล้ว (6 คน)'); UI.net(); return; } const T = [0, 0]; for (const p of r.peers()) if (!p.sameTab && p.presence && p.presence.i) T[p.presence.i.t ? 1 : 0]++; Net.team = T[1] < T[0] ? 1 : 0; } else Net.team = 0; r.onPeers(c => Net.peers(c), m => { Net.lost(typeof m === 'string' ? m : 'หลุดจากห้อง'); }); Net.info(); Net.announce(); UI.net();
    if (!host) setTimeout(() => { if (Net.rm === r && !Net.host()) { Net.lost('ไม่พบห้องรหัส ' + code.toUpperCase()); } }, 6000);
  },
  create() { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return Net.open(c, true).then(() => { if (Net.p2p) try { history.replaceState(null, '', '#' + c); } catch (e) { } }); },
  async leave() { const r = Net.rm; if (r && Net.p2p) try { history.replaceState(null, '', location.pathname); } catch (e) { } Net.rm = null; Net.code = ''; Net.isHost = false; Net.mid = 0; if (r) { try { await r.leave(); } catch (e) { } } if (Net.lob) Net.lob.presence({ h: null }).catch(() => { }); },
  lost(m) { const was = Net.rm; Net.leave(); if (was) { if (Gm.on && Gm.online) UI.quit(); UI.toast(m); UI.net(); } },
  announce() { if (Net.lob && Net.isHost && Net.rm) Net.lob.presence({ h: { c: Net.code, m: Net.mode, n: Net.rm.peers().length || 1, by: Net.clean(Save.name), on: Gm.on && Gm.online ? 1 : 0 } }).catch(() => { }); },
  info() { if (Net.rm) Net.rm.presence({ i: { n: Net.clean(Save.name) || 'นักบิน', f: Save.frame, l: [Save.load.R, Save.load.L, Save.load.B], p: Save.paint, t: Net.team, j: Net.joinT, h: Net.isHost ? 1 : 0, m: Net.isHost ? Net.mode : 0, d: Net.isHost ? Gm.diff : 0, mp: Net.isHost ? Save.map : 0, bs: Net.isHost ? Save.boss : 0, sk: Net.isHost && Save.skip ? 1 : 0 } }).catch(() => { }); },
  /* รายชื่อคนในห้อง ตรวจค่าทุกตัวก่อนใช้ */
  roster() { if (!Net.rm) return []; return Net.rm.peers().map(p => { const i = p.presence && p.presence.i; if (!i || typeof i !== 'object') return null; const l = Array.isArray(i.l) ? i.l : [], ok = (k, s, d) => WEAPONS[k] && WEAPONS[k].slot === s ? k : d; return { peer: p.peer, me: p.sameTab, id: 'p' + p.peer, name: Net.clean(i.n) || 'นักบิน', frame: PICKS.includes(i.f) ? i.f : 'singh', load: { R: ok(l[0], 'R', 'rifle'), L: ok(l[1], 'L', 'saber'), B: ok(l[2], 'B', 'missile') }, paint: Net.num(i.p, 0, PAINTS.length - 1) | 0, team: i.t ? 1 : 0, j: Net.num(i.j, 0, 9e15), h: !!i.h, mode: MODES[i.m] ? i.m : 'coop', diff: DIFF[i.d] ? i.d : 'normal', map: MAPS[i.mp] ? i.mp : 'bkk', boss: BOSSES[i.bs] ? i.bs : 'yak', skip: !!i.sk, pr: p.presence }; }).filter(Boolean).sort((a, b) => a.j - b.j || (a.peer < b.peer ? -1 : 1)); },
  host() { return Net.roster().find(r => r.h) || null; },
  setTeam(t) { Net.team = t; Net.info(); UI.net(); },

  ev(e) { if (!Gm.online || !Net.rm) return; Net.q.push([++Net.seq, performance.now(), e]); if (Net.q.length > 26) Net.q.shift(); },

  /* ---------- เริ่มแมตช์ ---------- */
  startHost() { const R = Net.roster(), M = MODES[Net.mode], pvp = M.kind !== 'mission'; Net.mid = Date.now() % 1e8; const me = R.find(r => r.me), a = R.filter(r => !pvp || r.team === 0), b = pvp ? R.filter(r => r.team === 1) : []; const team = pvp ? me.team : 0, slot = (team ? b : a).findIndex(r => r.me); startMatch(Net.mode, { ...me, team, slot }, { host: true, online: true, humans: R.length, hA: a.length, hB: b.length, id: Net.mid, diff: Gm.diff, map: Save.map, boss: Save.boss, skip: Save.skip }); Net.announce(); Net.push(true); },
  joinMatch(h, g) { const R = Net.roster(), me = R.find(r => r.me); if (!me) return; const M = MODES[h.mode], pvp = M.kind !== 'mission', team = pvp ? me.team : 0, slot = R.filter(r => !pvp || r.team === team).findIndex(r => r.me); Net.mid = g[0]; startMatch(h.mode, { ...me, team, slot }, { host: false, online: true, id: g[0], diff: h.diff, map: h.map, boss: h.boss }); Net.seen = {}; },

  /* ---------- ส่ง ---------- */
  enc(u) {
    const r = v => Math.round(v), f = (u.ground ? 1 : 0) | (u.ab ? 2 : 0) | (u.stagT > 0 ? 4 : 0) | (u.downT > 0 ? 8 : 0) | (u.odT > 0 ? 16 : 0) | (u.veilT > 0 ? 32 : 0) | (u.block ? 64 : 0) | (u.dead ? 128 : 0) | (u.isPilot ? 256 : 0) | (u.invT > 0 ? 512 : 0) | (u.immT > 0 ? 1024 : 0) | (u.siege > 0 ? 2048 : 0) | (u.scanT > 0 ? 4096 : 0) | (u.jamT > 0 ? 8192 : 0) | (u.diveT > 0 ? 16384 : 0) | (u.scope ? 32768 : 0) | (u.cut ? 65536 : 0), c = u.cnt;
    const a = [r(u.pos.x * 10), r(u.pos.y * 10), r(u.pos.z * 10), r(u.vel.x), r(u.vel.y), r(u.vel.z), r(u.aimYaw === undefined || u.kind === 'boss' || u.kind === 'boat' ? u.yaw * 100 : u.aimYaw * 100), r(u.pitch * 100), r(u.ap), r(u.maxAcs > 1e8 ? 0 : u.acs / u.maxAcs * 100), f, c.R, c.L, c.B, c.C, c.S, c.Q, u.tgt ? u.tgt.id : 0, u.k, u.d, r(u.dmg)];
    if (u.kind === 'boss') a.push(u.act, r(u.actT * 100), r(u.maxAp), u.rage ? 1 : 0, r((u.kneelT || 0) * 10), ...u.B.hud.map(k => r(u.parts[k]))); else a.push(c.Z); return a;
  },
  push(now) {
    const me = Gm.me; if (!Net.rm || !me) return; const t = performance.now(); Net.q = Net.q.filter(e => t - e[1] < 1200); const P = { s: [Net.mid, ...Net.enc(me)], ev: Net.q.map(e => [e[0], ...e[2]]), rd: Gm.rdy ? Net.mid : 0 };
    if (Gm.host) { const g = Gm.g, b = {}, bi = {}; for (const u of Gm.units) if (u.ai && u.local) { b[u.id] = Net.enc(u); bi[u.id] = u.kind === 'mech' ? [0, u.name, u.frame, u.load.R, u.load.L, u.load.B, u.paint, u.team, u.hpMul || 1] : [u.kind, u.hpMul ? +u.hpMul.toFixed(2) : 1, u.bt || 0]; } let bits = ''; for (let i = 0; i < W.blds.length; i += 4) { let v = 0; for (let k = 0; k < 4; k++) if (W.blds[i + k] && W.blds[i + k].dead) v |= 1 << k; bits += v.toString(16); } P.b = b; P.bi = bi; P.x = bits; P.go = Gm.go ? Net.mid : 0; P.g = [Net.mid, g.phase === 'play' ? 1 : 2, Math.round(g.t), Math.round(g.sA), Math.round(g.sB), g.wave, g.res, g.win, ...W.beacons.flatMap(o => [o.own, Math.round(o.p * 100)])]; }
    let n = JSON.stringify(P).length; while (n > 3700 && P.ev.length > 4) { P.ev.shift(); n = JSON.stringify(P).length; } Net.size = n; Net.rm.presence(P).catch(() => { });
  },
  tick(dt) { if (!Net.rm) return; Net.acc += dt; if (Gm.on && Gm.online && Net.acc > .05) { Net.acc = 0; Net.push(); } Net.annT = (Net.annT || 0) + dt; if (Net.annT > 4) { Net.annT = 0; Net.announce(); } },

  /* ---------- รับ ---------- */
  peers(ch) {
    if (!Net.rm) return; const H = Net.host(); if (H) Net.hostPeer = H.peer; for (const p of ch.left) { const u = uById('p' + p.peer); if (u && !u.local) { UI.toast(u.name + ' ออกจากเกม'); rmUnit(u); } if (p.peer === Net.hostPeer && !Net.isHost) { Net.lost('หัวหน้าห้องออกจากเกมแล้ว'); return; } }
    if (H && !Net.isHost && H.pr.g && Array.isArray(H.pr.g)) { const g = H.pr.g; if (g[1] === 1 && g[0] !== Net.mid) Net.joinMatch(H, g); if (Gm.on && g[0] === Net.mid) Net.recvG(H.pr); }
    if (H && !Net.isHost && Net.mid && !H.pr.g && Gm.on && Gm.online) { Net.mid = 0; UI.quit(); UI.toast('หัวหน้าห้องจบแมตช์แล้ว'); return; }
    if (Gm.on && Gm.online) for (const r of Net.roster()) { if (r.me) continue; const s = r.pr.s; if (!Array.isArray(s) || s[0] !== Net.mid) continue; let u = uById(r.id); if (!u) { u = mkUnit({ id: r.id, name: r.name, frame: r.frame, load: r.load, paint: r.paint, team: MODES[Gm.mode.id].kind === 'mission' ? 0 : r.team, local: false }); u.fresh = true; UI.toast(r.name + ' เข้าสู่สนามรบ'); } Net.dec(u, s.slice(1)); Net.events(r.peer, r.pr.ev); }
    UI.net();
  },
  recvG(p) {
    const G = p.g, g = Gm.g; g.t = Net.num(G[2], 0, 9999); g.sA = Net.num(G[3], 0, 9999); g.sB = Net.num(G[4], 0, 9999); g.wave = Net.num(G[5], 0, 9); g.res = Net.num(G[6], 0, 99); if (G[1] === 2) { g.win = Net.num(G[7], 0, 3); g.phase = 'over'; }
    W.beacons.forEach((b, i) => { b.own = Net.num(G[8 + i * 2], -1, 1); b.p = Net.num(G[9 + i * 2], -100, 100) / 100; }); const x = String(p.x || ''); for (let i = 0; i < x.length && i * 4 < W.blds.length; i++) { const v = parseInt(x[i], 16) || 0; for (let k = 0; k < 4; k++) if (v & 1 << k) { const b = W.blds[i * 4 + k]; if (b && !b.dead) W.kill(b); } }
    const B = p.b || {}, I = p.bi || {}; for (const id in B) { if (!/^u\d+$/.test(id)) continue; let u = uById(id); const a = I[id]; if (!u) { if (!Array.isArray(a)) continue; if (a[0] === 0) { const ok = (k, s, d) => WEAPONS[k] && WEAPONS[k].slot === s ? k : d; u = mkUnit({ id, name: Net.clean(a[1]), frame: FRAMES[a[2]] ? a[2] : 'singh', load: { R: ok(a[3], 'R', 'rifle'), L: ok(a[4], 'L', 'saber'), B: ok(a[5], 'B', 'missile') }, paint: Net.num(a[6], 0, 7) | 0, team: a[7] ? 1 : 0, hpMul: Net.num(a[8], .1, 40, 1), ai: true, local: false }); } else if (a[0] === 'boss' || MOBS[a[0]]) u = mkUnit({ id, kind: a[0], team: 1, ai: true, local: false, bt: BOSSES[a[2]] && a[2] !== 'ace' ? a[2] : 'yak', hpMul: Net.num(a[1], .1, 9, 1) }); else continue; u.fresh = true; } Net.dec(u, B[id]); } for (const u of [...Gm.units]) if (u.ai && !u.local && !B[u.id]) rmUnit(u);
  },
  dec(u, a) {
    if (!Array.isArray(a) || u.last === a) return; u.last = a; const n = Net.num, f = a[10] | 0, was = u.fl0 || 0; u.fl0 = f; u.np = u.np || new V3(); u.np.set(n(a[0], -3000, 3000) / 10, n(a[1], -100, 1200) / 10, n(a[2], -3000, 3000) / 10); u.vel.set(n(a[3], -200, 200), n(a[4], -200, 200), n(a[5], -200, 200)); u.nyaw = n(a[6], -1e5, 1e5) / 100; u.npit = n(a[7], -200, 200) / 100;
    const pil = !!(f & 256); if (u.kind === 'mech' && pil !== u.isPilot) { if (pil && !u.fresh && !(f & 128)) wreck(u); u.isPilot = pil; setForm(u); u.pos.copy(u.np); } u.ground = !!(f & 1); u.ab = !!(f & 2); if (f & 4 && !(was & 4) && !u.fresh && u.kind !== 'boss') stagFx(u); u.stagT = f & 4 ? 1 : 0; u.downT = f & 8 ? 1 : 0; u.odT = f & 16 ? 1 : 0; if (u.kind === 'mech') { if (f & 16 && !(was & 16) && !u.fresh) odFx(u); } u.veilT = f & 32 ? 1 : 0; u.block = !!(f & 64); u.invT = f & 512 ? 1 : 0; u.immT = f & 1024 ? 1 : 0; u.siege = f & 2048 ? 1 : 0; u.scanT = f & 4096 ? 1 : 0; u.jamT = f & 8192 ? 1 : 0; u.diveT = f & 16384 ? 1 : 0; u.scope = !!(f & 32768); u.cut = !!(f & 65536); if (f & 128 && !u.dead && !u.fresh && u.kind !== 'boss') wreck(u); const dead = !!(f & 128); if (u.dead && !dead) u.pos.copy(u.np); u.dead = dead;
    if (a[8] < u.ap - 1) u.flash = 1; u.ap = n(a[8], 0, 1e7); u.acs = n(a[9], 0, 100) / 100 * u.maxAcs; u.tgt = a[17] ? uById(a[17]) || null : null; u.k = n(a[18], 0, 999); u.d = n(a[19], 0, 999); u.dmg = n(a[20], 0, 1e9);
    if (u.kind === 'boss') { if (ACTS.has(a[21]) && a[21] !== u.act) bossSet(u, a[21]); const at = n(a[22], 0, 1e7) / 100; if (Math.abs(at - u.actT) > .3 && u.act !== 'walk') { u.actT = at; } u.maxAp = n(a[23], 1, 1e7); u.rage = !!a[24]; u.kneelT = n(a[25], 0, 200) / 10; u.B.hud.forEach((k, i) => { const v = n(a[26 + i], -1e7, 1e7); if (u.parts[k] > 0 && v <= 0) { UI.part(u, k); FX.boom(u.m ? u.m.hit[k][0].getWorldPosition(new V3()) : u.pos.clone(), 13); } if (v > u.pmax[k]) u.pmax[k] = v; u.parts[k] = v; }); }
    const C = u.cnt, N = { R: a[11], L: a[12], B: a[13], C: a[14], S: a[15], Q: a[16], Z: u.kind === 'boss' ? 0 : a[21] }; if (u.fresh) { u.pos.copy(u.np); u.yaw = u.nyaw; for (const k in N) C[k] = n(N[k], 0, 1e7); u.fresh = false; return; } if (dead) { for (const k in N) C[k] = n(N[k], 0, 1e7); return; }
    for (const k in N) { const v = n(N[k], 0, 1e7); let d = v - C[k]; C[k] = v; if (d <= 0) continue; d = Math.min(d, 3); while (d--) Net.act(u, k); }
  },
  act(u, k) { if (u.kind === 'boss') return; if (u.kind !== 'mech') { if (k === 'R') mobFire(u); return; } if (u.isPilot) { if (k === 'R') pilotFire(u); return; } const q = k === 'C' ? u.w.R.W : u.w[k] && u.w[k].W; if (q && q.type === 'hook') { hook(u, q); return; } if (k === 'Z') { slam(u, 15, 1050, 760); return; } if (k === 'S') skill(u); else if (k === 'Q') { u.qbT = .2; qbFx(u); } else if (k === 'C') fire(u, 'R', true); else if (q.type === 'melee') { startSwing(u, q); } else if (q.type === 'gun' || q.type === 'beam' || q.type === 'snipe') fire(u, k); else if (k === 'B') special(u, q); },
  events(peer, ev) {
    if (!Array.isArray(ev)) return; const first = Net.seen[peer] === undefined; let top = Net.seen[peer] || 0; for (const e of ev) { if (!Array.isArray(e)) continue; const s = e[0]; if (s <= top) continue; top = s; if (first && ev.length > 3) continue; const n = Net.num;
      if (e[1] === 'd') { const t = uById(e[2]); if (t && t.local) apply(t, n(e[3], 0, 12000), n(e[4], 0, 5000), uById(e[5]) || null, { part: e[6] || null, melee: e[7] & 1, last: e[7] & 2, kick: e[7] & 4, k: String(e[8]).slice(0, 10) }, n(e[9], 0, 12000)); }
      else if (e[1] === 'b' && Gm.host) { const b = W.blds[e[2] | 0]; if (b) W.hitB(b, n(e[3], 0, 9000)); } else if (e[1] === 'k') onKill(e[2], e[3], String(e[4]).slice(0, 10), e[5] ? 1 : 0); else if (e[1] === 's') { const t = uById(e[2]); if (t && t.local) stagger(t); } }
    Net.seen[peer] = top;
  },
  flags() { },
};
