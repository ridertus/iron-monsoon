/* ============================================================
   p2p.js : ห้องออนไลน์แบบเครื่องต่อเครื่อง (WebRTC ผ่าน PeerJS)
   ใช้หน้าตาเดียวกับ claude.use('room') โค้ดส่วนอื่นของเกมจึงไม่ต้องแก้
     - หัวหน้าห้องเป็นศูนย์กลาง ทุกคนต่อเข้าหาหัวหน้า แล้วหัวหน้ากระจายต่อ
     - เซิร์ฟเวอร์ PeerJS ช่วยแค่จับคู่ตอนเข้าห้อง ข้อมูลเกมวิ่งตรงระหว่างเครื่อง
     - ส่งเฉพาะค่าที่เปลี่ยน ถ้าเน็ตใครช้าจะข้ามไปส่งค่าล่าสุดแทนการกองคิว
   ============================================================ */
const P2P = {
  PRE: 'iron-monsoon-v1-', TICK: 45, MAX: 6,
  /* ค่าเชื่อมต่อ ปรับตอนทดสอบได้ด้วย window.IM_PEER */
  opt() { return Object.assign({ debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], sdpSemantics: 'unified-plan' } }, window.IM_PEER || {}); },
  rid: () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => (v % 36).toString(36)).join(''),
  use: async n => n === 'room' ? P2P.lob : null,
  lob: { p2p: true, peers: () => [], presence: async () => { }, onPeers: () => () => { }, onConnection: f => { setTimeout(() => f(true), 0); return () => { }; }, connected: () => true, join: (name, host) => new P2PRoom(name.replace(/^im-/, ''), !!host).open() },
};

class P2PRoom {
  constructor(code, host) { this.code = code; this.host = host; this.me = host ? 'h' + P2P.rid() : 'c' + P2P.rid(); this.S = new Map([[this.me, {}]]); this.L = new Map(); this.subs = []; this.dead = false; this.ch = { joined: [], left: [], updated: [] }; this.q = false; }

  open() {
    return new Promise((ok, no) => {
      if (typeof Peer === 'undefined') return no(new Error('โหลดระบบออนไลน์ไม่ได้ ลองรีเฟรช')); let done = false; const fail = m => { if (done) return; done = true; this.kill(); no(new Error(m)); }, good = () => { if (done) return; this._fail = null; done = true; clearTimeout(tm); ok(this); };
      this._fail = fail; const tm = setTimeout(() => fail(this.host ? 'ติดต่อเซิร์ฟเวอร์จับคู่ไม่ได้ ลองใหม่อีกครั้ง' : 'ต่อเข้าเครื่องหัวหน้าห้องไม่ติด ลองอีกครั้ง ถ้ายังไม่ได้ให้คนอื่นเป็นหัวหน้าห้องแทน'), 20000);
      const p = this.p = this.host ? new Peer(P2P.PRE + this.code, P2P.opt()) : new Peer(P2P.opt());
      p.on('error', e => { const k = e && e.type; if (k === 'peer-unavailable') fail('ไม่พบห้องรหัส ' + this.code.toUpperCase() + ' เช็กรหัสกับหัวหน้าห้องอีกที'); else if (k === 'unavailable-id') fail('รหัสซ้ำ'); else if (k === 'browser-incompatible') fail('เบราว์เซอร์นี้เล่นออนไลน์ไม่ได้ ลอง Chrome หรือ Edge'); else fail('ต่ออินเทอร์เน็ตกับเซิร์ฟเวอร์จับคู่ไม่ได้ ลองใหม่อีกครั้ง'); });
      p.on('disconnected', () => { if (!this.dead) setTimeout(() => { if (!this.dead && !p.destroyed && p.disconnected) try { p.reconnect(); } catch (e) { } }, 1500); }); /* หลุดจากตัวจับคู่ ไม่กระทบคนที่ต่ออยู่ */
      p.on('open', () => { if (this.host) good(); else this.link(p.connect(P2P.PRE + this.code, { reliable: true, serialization: 'raw', metadata: { v: 1 } }), good); });
      if (this.host) p.on('connection', c => this.link(c));
      this.tm = setInterval(() => this.tick(), P2P.TICK);
    });
  }

  /* หนึ่งสายเชื่อม: d = ค่าที่ค้างส่ง { ใคร: Set(คีย์) } */
  link(c, good) {
    const l = { c, id: null, d: new Map(), gone: [], t: performance.now(), ok: false };
    c.on('open', () => { l.ok = true; this.L.set(c, l); l.t = performance.now(); if (!this.host) c.send(JSON.stringify({ hi: this.me })); });
    c.on('data', raw => { if (typeof raw !== 'string' || raw.length > 60000) return; l.t = performance.now(); let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m !== 'object') return; this.recv(l, m); if (good && m.w) { good(); good = null; } });
    const bye = () => this.drop(l); c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed') bye(); });
  }

  recv(l, m) {
    if (this.host) {
      if (m.hi && !l.id) { if (!/^c[a-z0-9]{4,12}$/.test(m.hi) || this.S.has(m.hi)) return this.drop(l); if (this.S.size >= P2P.MAX) { try { l.c.send(JSON.stringify({ full: 1 })); } catch (e) { } setTimeout(() => { try { l.c.close(); } catch (e) { } }, 400); return; }
        l.id = m.hi; const all = {}; for (const [k, v] of this.S) all[k] = v; l.c.send(JSON.stringify({ w: 1, a: all })); this.put(l.id, {}, l); return; }
      if (l.id && m.p) this.put(l.id, m.p, l);
    } else {
      if (m.full) { if (this._fail) this._fail('ห้องเต็มแล้ว (6 คน)'); return; }
      if (m.a) for (const k in m.a) if (k !== this.me) this.put(k, m.a[k]); if (Array.isArray(m.x)) for (const k of m.x) this.del(k);
    }
  }
  /* รวมค่าใหม่เข้ากับของเดิม แล้วจดว่าต้องส่งต่อให้ใคร */
  put(id, patch, from) {
    if (typeof id !== 'string' || !/^[hc][a-z0-9]{4,12}$/.test(id) || !patch || typeof patch !== 'object') return; const old = this.S.get(id), n = { ...(old || {}) }; for (const k of Object.keys(patch)) { if (!/^[a-z]{1,3}$/.test(k)) continue; if (patch[k] === null) delete n[k]; else n[k] = patch[k]; } this.S.set(id, n);
    if (this.host) for (const l of this.L.values()) if (l !== from && l.id && l.id !== id) this.mark(l, id, Object.keys(patch)); this.fire(old ? 'updated' : 'joined', id);
  }
  mark(l, id, keys) { let s = l.d.get(id); if (!s) l.d.set(id, s = new Set()); for (const k of keys) s.add(k); }
  del(id) { const v = this.S.get(id); if (!v || id === this.me) return; this.S.delete(id); this.ch.left.push(this.wrap(id, v)); this.flush(); if (this.host) for (const l of this.L.values()) if (l.id && l.id !== id) { l.d.delete(id); l.gone.push(id); } }
  drop(l) { if (l.dead) return; l.dead = true; this.L.delete(l.c); try { l.c.close(); } catch (e) { } if (this.dead) return; if (this.host) { if (l.id) this.del(l.id); } else if (this._fail) this._fail('ต่อเข้าเครื่องหัวหน้าห้องไม่ติด ลองอีกครั้ง ถ้ายังไม่ได้ให้คนอื่นเป็นหัวหน้าห้องแทน'); else this.close('หัวหน้าห้องออกแล้ว หรือเน็ตหลุด'); }

  tick() {
    const now = performance.now(); for (const l of [...this.L.values()]) {
      if (now - l.t > 10000) { this.drop(l); continue; } const dc = l.c.dataChannel; if (!dc || dc.readyState !== 'open' || this.host && !l.id || dc.bufferedAmount > 24000) continue;
      const o = {}; let any = false; for (const [id, ks] of l.d) { const v = this.S.get(id); if (!v) continue; const q = {}; for (const k of ks) q[k] = v[k] === undefined ? null : v[k]; if (this.host) (o.a = o.a || {})[id] = q; else o.p = q; any = true; } l.d.clear(); if (l.gone.length) { o.x = l.gone; l.gone = []; any = true; }
      if (any || now - (l.s || 0) > 1000) { l.s = now; try { l.c.send(JSON.stringify(o)); } catch (e) { } }
    }
  }

  wrap(id, v) { return { peer: id, by: null, isMe: id === this.me, sameTab: id === this.me, kind: 'viewer', guest: false, presence: v, updatedAt: 0 }; }
  peers() { return [...this.S].map(([k, v]) => this.wrap(k, v)); }
  fire(k, id) { const a = this.ch[k]; if (!a.some(p => p.peer === id)) a.push(this.wrap(id, this.S.get(id))); this.flush(); }
  flush() { if (this.q || this.dead) return; this.q = true; queueMicrotask(() => { this.q = false; if (this.dead) return; const c = { ...this.ch, peers: this.peers() }; this.ch = { joined: [], left: [], updated: [] }; for (const s of this.subs) s.f(c); }); }
  async presence(patch) { /* เทียบของเดิม ส่งเฉพาะที่เปลี่ยน */
    const me = this.S.get(this.me), n = { ...me }, ks = []; for (const k in patch) { const v = patch[k]; if (v === null) { if (k in n) { delete n[k]; ks.push(k); } } else if (JSON.stringify(v) !== JSON.stringify(n[k])) { n[k] = JSON.parse(JSON.stringify(v)); ks.push(k); } } if (!ks.length) return; this.S.set(this.me, n); for (const l of this.L.values()) if (!this.host || l.id) this.mark(l, this.me, ks); this.fire('updated', this.me);
  }
  onPeers(f, lost) { const s = { f, lost }; this.subs.push(s); queueMicrotask(() => { if (!this.dead) f({ peers: this.peers(), joined: this.peers(), left: [], updated: [] }); }); return () => { this.subs = this.subs.filter(q => q !== s); }; }
  close(m) { if (this.dead) return; const s = this.subs; this.kill(); for (const q of s) if (q.lost) q.lost(m); }
  kill() { this.dead = true; clearInterval(this.tm); for (const l of this.L.values()) try { l.c.close(); } catch (e) { } this.L.clear(); if (this.p) try { this.p.destroy(); } catch (e) { } }
  async leave() { this.kill(); }
}

addEventListener('pagehide', () => { if (typeof Net !== 'undefined' && Net.rm && Net.rm.kill) Net.rm.kill(); });
