/* ============================================================
   data.js : ตัวเลขบาลานซ์ทั้งหมดของเกมอยู่ไฟล์นี้ไฟล์เดียว
   อยากปรับเกม ปรับตรงนี้ได้เลย ไม่ต้องแตะระบบ
   หน่วย: ระยะ = เมตร, เวลา = วินาที, หุ่นสูงราว 10 เมตร
   (ย้ายไป Roblox: ทำเป็น ModuleScript แล้วคูณระยะด้วยสเกลที่ใช้)
   ============================================================ */

const RULES = {
  gravity: 42,
  street: -1.3,            // พื้นถนนใต้น้ำ (ผิวน้ำ = 0)
  arena: 222,              // รัศมีสนามรบ
  // --- เซ (Stagger) ---
  stagTime: 1.7,           // เซนานเท่าไร
  stagDmg: 1.55,           // ดาเมจตอนเป้าเซ
  stagImmune: 4,           // หลังหายเซ เกจไม่ขึ้นกี่วินาที (กันโดนเซวนซ้ำ)
  acsDelay: 1.6,           // หยุดโดนยิงนานเท่านี้ เกจเซเริ่มลด
  acsDecay: 0.32,          // ลดกี่ % ของเกจต่อวินาที
  downTime: 1.5,           // ล้มนานเท่าไร (โดนฟันตอนเซ)
  wakeInv: 1.3,            // อมตะตอนลุก
  // --- แพ้ทาง ---
  adv: 1.25, dis: 0.85,
  // --- พลังงาน ---
  enDelay: 0.45, enLock: 1.7,
  qbCost: 22, qbCd: 0.42, qbTime: 0.2, qbSpeed: 86,
  abCost: 15, abSpeed: 74,
  ramDmg: 520, ramStg: 380,
  // --- Overdrive ---
  odTime: 11, odDmg: 1.2, odRate: 0.65, odBurn: 3,
  // --- นักบิน ---
  pilotHp: 900, callTime: 9, repair: 260,
};

/* แพ้ทาง: general > raid > support > general */
const BEATS = { general: 'raid', raid: 'support', support: 'general' };
const CLS = {
  general: { th: 'สายสมดุล', ic: 'G', c: '#6fb7ff' },
  raid:    { th: 'สายบุก',   ic: 'R', c: '#ff7d6b' },
  support: { th: 'สายหนัก',  ic: 'S', c: '#ffd166' },
};

/* maker: อู่กรุงเก่า = เครื่องจักรหนัก, บูรพาแอโร = อากาศยาน, สถาบันสุริยะ = ต้นแบบทดลอง
   กติกาออกแบบ: ข้อดีทุกข้อต้องมีข้อเสียคู่กัน ไม่มีตัวไหนเก่งทุกด้าน */
const FRAMES = {
  singh: { th: 'สิงห์', en: 'SINGH', no: 'KW-10', mk: 'อู่กรุงเก่า', cls: 'general', role: 'สมดุล',
    ap: 9600, acs: 1150, enMax: 118, enGen: 48, speed: 31, climb: 25, r: 3.1, h: 10.4, skill: 'roar', skillTh: 'คำรามสิงห์', skillCd: 16,
    skillD: 'คลื่นกระแทกรอบตัว ทำศัตรูเซและลบมิสไซล์', d: 'ตัวมาตรฐานของทั้งตระกูล ใช้ง่าย ใส่อาวุธได้ทุกแบบ',
    spec: ['Semi-Monocoque ลำตัวทรงห้องนักบิน', 'เซอร์โวไฟฟ้า + เฟืองทด', 'แผงคอ 9 ครีบคือหม้อน้ำระบายความร้อน', 'ไม่เด่นด้านใดเลย'] },
  kocha: { th: 'คชา', en: 'KOCHA', no: 'KW-44', mk: 'อู่กรุงเก่า', cls: 'support', role: 'บุกหนัก',
    ap:13020, acs: 1650, enMax: 104, enGen: 42, speed: 25.5, climb: 20, r: 3.8, h: 10.4, skill: 'dome', skillTh: 'โล่คชสาร', skillCd: 20,
    skillD: 'กางโดมกันกระสุน 7 วินาที เพื่อนในโดมซ่อมเกราะช้า ๆ', d: 'เกราะหนาที่สุด หัวจมระหว่างไหล่ แผ่นหูคือโล่บานพับ',
    spec: ['โครงในเสริมแรง เท้ากลมกว้างกระจายน้ำหนัก', 'ไฮดรอลิกคู่ที่เข่าทั้งสองข้าง', 'ถังหล่อเย็นแฝดหลัง ส่งผ่านท่องวง', 'ช้า กินพลังงาน หลบไม่ทัน'] },
  kinnari: { th: 'กินรี', en: 'KINNARI', no: 'BA-07', mk: 'บูรพาแอโร', cls: 'raid', role: 'สกัดกั้น',
    ap: 7600, acs: 880, enMax: 142, enGen: 61, speed: 37.5, climb: 32, r: 2.7, h: 10.4, skill: 'veil', skillTh: 'ปีกลวง', skillCd: 14,
    skillD: 'หายตัว 3 วินาที ศัตรูล็อกไม่ได้ ฟันครั้งแรกแรงขึ้น 50%', d: 'เร็วที่สุด มอเตอร์อยู่ที่สะโพก หน้าแข้งจึงเบาและสะบัดไว',
    spec: ['Monocoque เบา ขานก 3 ท่อน', 'เซอร์โวความเร็วสูง รวมมวลไว้ที่สะโพก', 'ปีก 4 ใบคือแขนหัวฉีดปรับทิศ', 'เกราะบาง เซง่าย'] },
  khaomaew: { th: 'เค้าแมว', en: 'KHAOMAEW', no: 'BA-19', mk: 'บูรพาแอโร', cls: 'support', role: 'สไนเปอร์',
    ap:7584, acs: 900, enMax: 112, enGen: 46, speed: 28.5, climb: 26, r: 2.8, h: 11.4, skill: 'scan', skillTh: 'เนตรราตรี', skillCd: 18,
    skillD: '7 วินาที ดาเมจ +30% ชาร์จไวสองเท่า เห็นศัตรูทะลุตึก', d: 'เลนส์ใหญ่ข้างเดียวกับแขนค้ำปืนขวา ขายาวเพื่อมุมยิงสูง',
    spec: ['โครงในทรงสูง ลดแรงสั่น', 'เซอร์โวละเอียด + แขนค้ำปืน', 'ผ้าเกราะซ้ายกันรังสีความร้อน', 'โดนประชิดแล้วแย่'] },
  kasorn: { th: 'กาสร', en: 'KASORN', no: 'KW-60', mk: 'อู่กรุงเก่า', cls: 'support', role: 'ปืนใหญ่',
    ap:11664, acs: 1500, enMax: 96, enGen: 40, speed: 24, climb: 18, r: 3.9, h: 9.6, skill: 'siege', skillTh: 'ปักหลัก', skillCd: 19,
    skillD: 'กางขาค้ำ 7 วินาที ขยับไม่ได้แต่ไม่เซ ยิงไวขึ้น 60% พร้อมถล่มครก 6 ลูก', d: 'ไม่มีหัว เข่ากลับแบบรถขุด เท้ามีพลั่วรับแรงถอย',
    spec: ['โครงแชสซีรถถัง ศูนย์ถ่วงต่ำ', 'ไฮดรอลิก 3 กระบอกต่อขา', 'ดรัมกระสุนหลังพร้อมสายป้อน', 'ปักหลักแล้วเป็นเป้านิ่ง'] },
  wanorn: { th: 'วานร', en: 'WANORN', no: 'SL-03', mk: 'สถาบันสุริยะ', cls: 'raid', role: 'ประชิด',
    ap:9900, acs:1375, enMax: 128, enGen: 54, speed: 34, climb: 29, r: 3.2, h: 9.6, skill: 'pounce', skillTh: 'หนุมานเหิน', skillCd: 12,
    skillD: 'กระโจนใส่เป้าแล้วทุบพื้น ทำศัตรูรอบ ๆ เซ', d: 'แขนยาวท่อนล่างใหญ่ ขาสั้น หางถ่วงสมดุลตอนเหวี่ยง',
    spec: ['โครงในต้านแรงกระแทก ศูนย์ถ่วงต่ำ', 'แรงบิดสูงที่ข้อศอกและข้อมือ', 'หาง 5 ปล้องทำหน้าที่ไจโร', 'ระยะไกลแทบทำอะไรไม่ได้'] },
  hora: { th: 'โหรา', en: 'HORA', no: 'SL-21', mk: 'สถาบันสุริยะ', cls: 'general', role: 'รบกวนสัญญาณ',
    ap: 8200, acs: 960, enMax: 150, enGen: 58, speed: 32, climb: 28, r: 2.9, h: 10.6, skill: 'jam', skillTh: 'ม่านสัญญาณ', skillCd: 17,
    skillD: 'คลื่น EMP 48 เมตร ศัตรูล็อกเป้าไม่ได้ พลังงานหมดทันที', d: 'ลอยตลอดเวลา วงแหวนเรดาร์หลังคือจานรบกวน',
    spec: ['โครงแกนกลางรับวงแหวนเรดาร์', 'ไม่มีเท้า ลอยด้วยแผ่นไอพ่น', 'กระโปรง 6 แผ่นคือแผงเซนเซอร์', 'เกราะและแรงปะทะต่ำ'] },
  chalawan: { th: 'ชาละวัน', en: 'CHALAWAN', no: 'SL-12', mk: 'สถาบันสุริยะ', cls: 'general', role: 'สะเทินน้ำ',
    ap:11554, acs: 1350, enMax: 116, enGen: 47, speed: 29, climb: 22, r: 3.5, h: 9.4, skill: 'dive', skillTh: 'ดำดิ่ง', skillCd: 13,
    skillD: 'พุ่งต่ำ 2.4 วินาที ลดดาเมจ 70% งับศัตรูที่ชน ลุยน้ำแล้วเร็วขึ้น 15%', d: 'ตัวถังปิดผนึกโค้งมน ตาเป็นกล้องส่องผิวน้ำ หางมีปั๊มเจ็ต',
    spec: ['ตัวถังทนแรงดัน รอยต่อมีวงแหวนซีล', 'แอคชูเอเตอร์ปิดผนึกในเปลือก', 'ปั๊มเจ็ตปลายหาง + ครีบ', 'บินไม่เก่ง หันช้า'] },
  saming: { th: 'สมิง', en: 'SAMING', no: '??-01', mk: 'ไม่ทราบสังกัด', cls: 'raid', role: 'เอซ', boss: true,
    ap: 9000, acs: 2600, enMax: 220, enGen: 95, speed: 39, climb: 33, r: 3.2, h: 11, sc: 1.08, skill: 'pounce', skillTh: 'ตะปบ', skillCd: 9, skillD: '', d: '', spec: [] },
};
const PICKS = Object.keys(FRAMES).filter(k => !FRAMES[k].boss);

/* type: gun | beam | melee | shield | missile | drone | heal
   dmg = ดาเมจ, stg = เกจเซ, rate = นัด/วินาที, spd = ความเร็วกระสุน */
const WEAPONS = {
  /* มือขวา */
  rifle:   { slot:'R', th:'ไรเฟิลจู่โจม', type:'gun', dmg:108, stg:33, rate:7, spd:330, mag:36, rel:1.7, spread:.008, range:270, col:0xffd08a, sfx:'rifle', d:'ยิงต่อเนื่อง ใช้ได้ทุกระยะ' },
  shotgun: { slot:'R', th:'ลูกซองพายุ', type:'gun', dmg:62, stg:36, rate:1.15, pel:11, spd:280, mag:7, rel:2.1, spread:.055, range:75, col:0xffb35c, sfx:'shotgun', d:'ประชิดแล้วเซไว ไกลแล้วแทบไม่เจ็บ' },
  bazooka: { slot:'R', th:'บาซูก้า', type:'gun', dmg:880, stg:640, rate:.7, spd:165, mag:4, rel:2.8, spread:0, splash:9, range:320, size:2.6, col:0xff8a4a, sfx:'bazooka', d:'นัดเดียวเกือบเซ ต้องกะจังหวะ' },
  beam:    { slot:'R', th:'บีมไรเฟิล', type:'beam', dmg:317, stg:112, rate:1.7, spd:620, heat:17, cool:24, spread:0, range:360, chg:1.1, cdmg:1104, cstg:430, cheat:42, col:0x7ff6ff, sfx:'beam', d:'กดค้างเพื่อชาร์จ ระวังความร้อนเต็ม' },
  gatling: { slot:'R', th:'แกตลิง', type:'gun', dmg:68, stg:19, rate:17, spd:300, mag:190, rel:3.4, spread:.02, range:190, spin:.55, slow:.82, col:0xffe39a, sfx:'gat', d:'กดดันไม่หยุด แต่เดินช้าลงตอนยิง' },
  burst:   { slot:'R', th:'เบิร์สต์สามนัด', type:'gun', dmg:128, stg:52, rate:1.9, burst:3, spd:380, mag:27, rel:1.9, spread:.004, range:300, col:0xffd890, sfx:'rifle', d:'ยิงทีละสามนัด แม่นและไกล ต้องกะจังหวะ' },
  sniper:  { slot:'R', th:'สไนเปอร์เรล', type:'snipe', dmg:364, stg:160, cdmg:1420, cstg:448, chg:1.15, spd:1100, mag:5, rel:2.7, spread:0, range:520, slow:.6, col:0xff7a6a, sfx:'sniper', d:'กดค้างซูมและชาร์จ ปล่อยเพื่อยิง เต็มแล้วเจ็บมาก' },
  plasma:  { slot:'R', th:'พลาสมาบอล', type:'gun', dmg:540, stg:330, rate:1.05, spd:120, mag:6, rel:2.6, spread:0, splash:7.5, pool:[230, 4, 8], range:200, size:3, orb:true, col:0x7dffb0, sfx:'plasma', d:'ลูกใหญ่ช้า ตกแล้วทิ้งบ่อพลาสมา ปิดทางเดินได้' },
  flame:   { slot:'R', th:'เครื่องพ่นไฟ', type:'gun', dmg:101, stg:20, rate:13, spd:95, mag:110, rel:3, spread:.07, range:40, fire:true, col:0xff8a2a, sfx:'flame', d:'ระยะสั้นมาก แต่เผาไม่หยุดและทะลุเป้า' },
  /* มือซ้าย */
  saber:   { slot:'L', th:'ดาบบีม', type:'melee', combo:[{d:560,s:270},{d:600,s:270},{d:980,s:420}], lunge:42, reach:8.5, cd:1.1, t:.42, col:0xff5f9e, sfx:'saber', d:'คอมโบ 3 จังหวะ ฟันตอนเซทำให้ล้ม' },
  spear:   { slot:'L', th:'หอกเจาะเกราะ', type:'melee', combo:[{d:1650,s:560}], lunge:64, reach:10, cd:3.4, t:.6, col:0xfff07a, sfx:'spear', d:'แทงครั้งเดียว ไกลและแรง พลาดแล้วโล่ง' },
  shield:  { slot:'L', th:'โล่พลังงาน', type:'shield', cut:.8, drain:12, col:0x9ff0c8, d:'กดค้างกันด้านหน้า 80% กดรับพอดีจะไม่เสียอะไรเลย' },
  smg:     { slot:'L', th:'ปืนกลมือ', type:'gun', dmg:52, stg:22, rate:12, spd:300, mag:44, rel:1.5, spread:.026, range:130, col:0xffd08a, sfx:'smg', d:'ยิงคู่กับมือขวา ดันเกจเซ' },
  claw:    { slot:'L', th:'กรงเล็บ', type:'melee', solid:true, combo:[{d:330,s:150},{d:330,s:150},{d:360,s:170},{d:400,s:190},{d:760,s:320}], lunge:34, reach:7.5, cd:.8, t:.25, col:0xffd9b0, sfx:'saber', d:'ข่วนรัว 5 จังหวะ ไวแต่สั้น' },
  hammer:  { slot:'L', th:'ค้อนไฮดรอลิก', type:'melee', solid:true, combo:[{d:1450,s:820}], lunge:30, reach:10, cd:2.6, t:.85, aoe:13, col:0xffc46b, sfx:'hammer', d:'ช้าแต่หนัก ทุบแล้วคลื่นกระแทกรอบตัว' },
  pulse:   { slot:'L', th:'ปืนพัลส์', type:'gun', dmg:58, stg:34, rate:8.5, spd:260, mag:30, rel:1.6, spread:.012, range:120, pierce:true, col:0x9dc0ff, sfx:'pulse', d:'เกจเซสูง ทะลุโล่และโดมได้' },
  hook:    { slot:'L', th:'ตะขอเคเบิล', type:'hook', dmg:364, stg:364, spd:210, range:105, cd:4.5, col:0xd8e0e0, sfx:'hook', d:'ยิงติดศัตรูหรือตึก แล้วดึงตัวเองพุ่งไปหา' },
  /* หลัง */
  missile: { slot:'B', th:'มิสไซล์ฝูง', type:'missile', dmg:165, stg:62, n:8, spd:88, turn:2.5, cd:7.5, splash:4, range:240, col:0xff9d5c, sfx:'missile', d:'8 ลูกไล่ตามเป้าที่ล็อก' },
  cannon:  { slot:'B', th:'ปืนใหญ่ไหล่', type:'gun', dmg:1550, stg:720, rate:1, cd:8, spd:440, splash:6, spread:0, range:400, size:3, col:0xffc46b, sfx:'cannon', d:'ช้าแต่หนัก เก็บไว้ยิงตอนเซ' },
  drone:   { slot:'B', th:'โดรนหิ่งห้อย', type:'drone', dmg:35, stg:17, n:4, life:10, cd:17, range:120, col:0xb8ff6a, sfx:'drone', d:'โดรน 4 ตัวช่วยยิงเป้าที่ล็อก 10 วินาที' },
  mortar:  { slot:'B', th:'ครกสามลำ', type:'mortar', dmg:640, stg:338, n:6, splash:10, cd:9, range:230, g:46, col:0xffb35c, sfx:'cannon', d:'ยิงโด่งข้ามตึก 6 ลูก ลงที่เป้าซึ่งล็อกไว้' },
  mine:    { slot:'B', th:'ทุ่นระเบิด', type:'mine', dmg:760, stg:520, n:4, splash:9, life:40, cd:12, range:60, col:0xff5a4a, sfx:'drone', d:'โปรยไว้ด้านหลัง 4 ลูก ใครเดินผ่านระเบิด' },
  turret:  { slot:'B', th:'ป้อมปืนพกพา', type:'turret', dmg:39, stg:26, life:16, cd:18, range:110, col:0x9ff0c8, sfx:'smg', d:'วางป้อมยิงอัตโนมัติ 16 วินาที' },
  heal:    { slot:'B', th:'โดรนซ่อม', type:'heal', heal:2700, dur:5, radius:26, cd:22, col:0x8affc1, sfx:'heal', d:'ซ่อมตัวเองและเพื่อนใกล้ ๆ' },
};
const SLOTS = { R: 'มือขวา', L: 'มือซ้าย', B: 'อาวุธหลัง' };
const WKEYS = { R: [], L: [], B: [] };
for (const k in WEAPONS) WKEYS[WEAPONS[k].slot].push(k);

/* สีหุ่น: ชุดสีจากรถแท็กซี่และเรือในกรุงเทพ */
const PAINTS = [
  { th:'เขียวขี้ม้า', a:0x5d6b46, b:0x8b8d72, c:0x2b302b },
  { th:'ทรายไซต์งาน', a:0xb7945c, b:0xd8cba6, c:0x37322a },
  { th:'ส้มเรือด่วน', a:0xc9632a, b:0xcfcabb, c:0x2e2f2f },
  { th:'ครามหม้อฮ่อม', a:0x34527d, b:0xaab4b6, c:0x23292f },
  { th:'แดงอิฐ', a:0x96392e, b:0xb8a58c, c:0x2b2726 },
  { th:'เทาเรือรบ', a:0x7c888b, b:0xb4bbb8, c:0x33393b },
  { th:'ชมพูแท็กซี่', a:0xc94a7a, b:0xd9d5cb, c:0x2f3236 },
  { th:'ดำยางมะตอย', a:0x3b4245, b:0x23282b, c:0xb0472c },
];

const MOBS = {
  drone:  { th:'โดรนแมลงวัน', ap:420,  acs:260,  r:1.7, h:2.6, speed:24 },
  boat:   { th:'เรือปืนหางยาว', ap:1300, acs:700, r:3.2, h:4, speed:26 },
  tank:   { th:'รถถังเต่า', ap:2100, acs:900, r:3.6, h:4.6, speed:15 },
  spider: { th:'แมงมุมพลีชีพ', ap:360, acs:200, r:1.9, h:3, speed:33 },
  gunner: { th:'ปืนซุ่มสามขา', ap:900, acs:400, r:2, h:5.4, speed:0 },
  medic:  { th:'โดรนซ่อมศัตรู', ap:620, acs:300, r:1.9, h:2.6, speed:20 },
};

/* บอส: แต่ละตัวบังคับให้เล่นคนละแบบ */
const BOSSES = {
  yak: { th:'ยักษ์ทวารบาล', en:'YAKSHA-01', hp:68000, acs:9000, r:12, h:46, speed:9, tip:'พังขาให้ทรุด แล้วยิงแกนพลังที่อก', hud:['legL','legR','armL','armR'],
    parts:{ legL:{ th:'ขาซ้าย', hp:9500, mul:.55 }, legR:{ th:'ขาขวา', hp:9500, mul:.55 }, armL:{ th:'แขนซ้าย', hp:9000, mul:.5 }, armR:{ th:'แขนขวา', hp:9000, mul:.5 }, head:{ th:'หัว', hp:1e9, mul:1.15 }, core:{ th:'แกนพลัง', hp:1e9, mul:.35, open:2.6 } } },
  naga: { th:'พญานาคเหล็ก', en:'NAGARAJA-08', hp:60000, acs:1e9, r:6, h:10, speed:44, tip:'ยิงโล่ที่หัวตอนมันโผล่ โล่แตกแล้วมันจะร่วง รุมปล้องที่เปิดได้เลย', hud:['head'],
    parts:{ head:{ th:'โล่หัว', hp:6500, mul:.3 }, core:{ th:'ปล้องพลังงาน', hp:1e9, mul:.3, open:2.1 } } },
  crab: { th:'ปูป้อมปราการ', en:'KRADONG-06', hp:72000, acs:1e9, r:15, h:26, speed:11, tip:'หักขา 2 ข้างให้ทรุด แล้วขึ้นไปยิงปล่องบนหลัง บินเหนือหลังมันได้ตลอด', hud:['leg0','leg1','leg2','leg3','leg4','leg5'],
    parts:{ leg0:{ th:'ขา 1', hp:4600, mul:.5 }, leg1:{ th:'ขา 2', hp:4600, mul:.5 }, leg2:{ th:'ขา 3', hp:4600, mul:.5 }, leg3:{ th:'ขา 4', hp:4600, mul:.5 }, leg4:{ th:'ขา 5', hp:4600, mul:.5 }, leg5:{ th:'ขา 6', hp:4600, mul:.5 }, clawR:{ th:'ก้ามขวา', hp:1e9, mul:.3 }, clawL:{ th:'ก้ามซ้าย', hp:1e9, mul:.3 }, core:{ th:'ปล่องพลังงาน', hp:1e9, mul:1.05, open:2.7 } } },
  hong: { th:'ป้อมบินหงส์', en:'HONGSA-09', hp:68000, acs:1e9, r:16, h:14, speed:20, tip:'ทำลายเครื่องยนต์ 4 ตัวให้มันตก ตัวที่บินไม่เก่งให้ยิงจากดาดฟ้า', hud:['eng0','eng1','eng2','eng3'],
    parts:{ eng0:{ th:'เครื่อง 1', hp:5200, mul:.6 }, eng1:{ th:'เครื่อง 2', hp:5200, mul:.6 }, eng2:{ th:'เครื่อง 3', hp:5200, mul:.6 }, eng3:{ th:'เครื่อง 4', hp:5200, mul:.6 }, head:{ th:'หัวหงส์', hp:1e9, mul:.9 }, core:{ th:'เตาปฏิกรณ์', hp:1e9, mul:.4, open:2.5 } } },
  ace: { th:'สมิง', en:'SAMING', hp:48000, tip:'ดวลล้วน ๆ รอให้มันกระโจนพลาดแล้วสวน หลบเก่งมาก ใช้ท่าหนักตอนมันเซ', hud:[], parts:{} },
};
const BKEYS = Object.keys(BOSSES);

const DIFF = {
  easy:   { th:'สบาย',  aim:.30, react:.75, dmg:.6,  qb:.25, agg:.55 },
  normal: { th:'ปกติ',  aim:.16, react:.42, dmg:.85, qb:.5,  agg:.8 },
  hard:   { th:'โหด',   aim:.08, react:.2,  dmg:1.05,qb:.8,  agg:1 },
};

const MODES = {
  solo:  { th:'ลุยเดี่ยว', en:'SOLO', kind:'mission', ally:0, d:'4 ระลอก แล้วล้มบอส' },
  coop:  { th:'ร่วมรบ', en:'CO-OP', kind:'mission', ally:3, d:'ทีมล่าบอส สูงสุด 6 คน' },
  rush:  { th:'บอสรัช', en:'BOSS RUSH', kind:'mission', ally:2, rush:true, d:'บอสครบ 5 ตัวต่อกัน' },
  war:   { th:'ทีมชิงท่า 3v3', en:'PVP', kind:'war', size:3, goal:900, time:480, d:'ยึดจุด A B C ให้ถึง 900' },
  duel:  { th:'ดวล 1v1', en:'DUEL', kind:'duel', size:1, goal:3, time:360, d:'ล้มอีกฝ่ายครบ 3 ครั้ง' },
  range: { th:'สนามซ้อม', en:'RANGE', kind:'range', d:'ลองอาวุธได้ไม่จำกัด' },
};

const BOTNAMES = ['ช่างโต้ง','พี่วิน','เจ๊หมวย','น้าแอ๊ด','ป้าสมร','ไอ้หนุ่มคลองสาน','ลุงพายเรือ','ผู้กองเมฆ','มดแดง','ก้านกล้วย','เฮียตี๋','สายฟ้าบางนา'];
/* ชุดอาวุธที่บอทแต่ละโครงชอบใช้ */
const BOTLOAD = {
  singh: [['rifle', 'burst', 'beam', 'bazooka'], ['saber', 'shield', 'smg', 'pulse'], ['missile', 'drone', 'cannon']],
  kocha: [['gatling', 'bazooka', 'flame', 'shotgun'], ['shield', 'hammer', 'smg'], ['cannon', 'missile', 'heal']],
  kinnari: [['shotgun', 'rifle', 'beam'], ['saber', 'spear', 'claw'], ['missile', 'drone', 'mine']],
  khaomaew: [['sniper', 'sniper', 'burst'], ['smg', 'pulse', 'saber'], ['turret', 'mine', 'drone']],
  kasorn: [['bazooka', 'gatling', 'plasma'], ['smg', 'pulse', 'shield'], ['mortar', 'cannon', 'mortar']],
  wanorn: [['shotgun', 'flame'], ['hammer', 'claw', 'hook'], ['missile', 'mine']],
  hora: [['beam', 'burst', 'plasma'], ['pulse', 'shield'], ['drone', 'heal', 'turret']],
  chalawan: [['shotgun', 'plasma', 'rifle'], ['claw', 'hammer', 'pulse'], ['missile', 'mine', 'mortar']],
};
