/* BUNKAAR — prototipo v0.1: render del refugio, simulación ligera e interfaz. */
{
const BK = window.BK;
const { ROOMS, PEOPLE, LVL_Y, LVL_H, SHAFT } = BK;
const W = 1560, H = 954, GROUND = 176;
const $ = (s) => document.querySelector(s);
const stage = $('#stage'), cv = $('#world'), c = cv.getContext('2d');

/* ---------- utilidades ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hash = (str) => [...str].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const ell = (x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
const line = (x1, y1, x2, y2, col, w = 1) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
function glow(x, y, rad, col, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); c.restore();
}
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

/* ---------- geometría ---------- */
ROOMS.forEach((r) => {
  r.x = BK.COLX[r.col]; r.w = r.span ? BK.COLW[r.col] + 6 + BK.COLW[r.col + 1] : BK.COLW[r.col];
  r.y = LVL_Y[r.lvl]; r.h = LVL_H; r.fy = r.y + r.h - 9;
  const g = rng(hash(r.id));
  r.stains = Array.from({ length: 9 }, () => [g() * r.w, g() * r.h * 0.8, 6 + g() * 26, g()]);
  r.rust = Array.from({ length: 4 }, () => [g() * r.w, 8 + g() * 40, 20 + g() * 50]);
  r.g = g;
});
const roomById = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
const SPEC = {
  airlock: { wall: '#3a3a33', lamp: '#c9a8ff' }, command: { wall: '#2f3532', lamp: '#a8e0d0' }, radio: { wall: '#34322d', lamp: '#ffcf8a' },
  armory: { wall: '#3a352e', lamp: '#ffcf8a' }, workshop: { wall: '#3b352b', lamp: '#ffd9a0' }, storage: { wall: '#34302a', lamp: '#ffcf8a' },
  dorm: { wall: '#3a332b', lamp: '#ffbe78' }, meeting: { wall: '#36312b', lamp: '#ffc37a' }, kitchen: { wall: '#3d3930', lamp: '#ffd59a' },
  mess: { wall: '#3b342a', lamp: '#ffc77f' }, library: { wall: '#3a3026', lamp: '#ffc27a' }, infirmary: { wall: '#3b413e', lamp: '#eaf6f1' },
  lab: { wall: '#2c3832', lamp: '#bff2a8' }, research: { wall: '#30353a', lamp: '#d5e6ff' }, gym: { wall: '#36332d', lamp: '#ffd59a' },
  greenhouse: { wall: '#2b3327', lamp: '#ff9ad8' }, power: { wall: '#34302a', lamp: '#ffd27a' }, vent: { wall: '#30332f', lamp: '#e8e4d0' },
  water: { wall: '#2b3537', lamp: '#a8dcff' }, build: { wall: '#2a2520', lamp: '#000000' }, dig: { wall: '#2b241d', lamp: '#ffe2a0' }, sealed: { wall: '#211f1b', lamp: '#ff3a2a' }
};

/* ---------- estado ---------- */
const S = {
  t: 0, speed: 1, min: 21 * 60 + 47, day: 412, sel: 'irene', hover: null, hoverRoom: null,
  elev: { y: LVL_Y[1], target: 1, wait: 2, stops: [1, 3, 0, 2, 4, 1, -1, 2] , si: 0 },
  arrival: 'pending', timer: BK.ARRIVAL.timer, quarantine: false, mission: 'available', k: 1, scale: 1
};

/* ---------- escalado del escenario ---------- */
let rock;
function resize() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  S.scale = s;
  stage.style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
  const k = Math.max(0.75, Math.min(2, s * (devicePixelRatio || 1)));
  if (k !== S.k || !rock) { S.k = k; cv.width = Math.round(W * k); cv.height = Math.round(H * k); buildRock(); }
}

/* ---------- roca y tierra (precalculado) ---------- */
function buildRock() {
  rock = document.createElement('canvas');
  rock.width = cv.width; rock.height = cv.height;
  const g = rock.getContext('2d'), k = S.k, r = rng(42);
  g.scale(k, k);
  const grd = g.createLinearGradient(0, GROUND, 0, H);
  grd.addColorStop(0, '#2a2218'); grd.addColorStop(0.15, '#1f1a14'); grd.addColorStop(1, '#100e0b');
  g.fillStyle = grd; g.fillRect(0, GROUND, W, H - GROUND);
  for (let i = 0; i < 2600; i++) {
    const x = r() * W, y = GROUND + r() * (H - GROUND), s = 1 + r() * (y < 300 ? 3 : 7);
    g.fillStyle = `rgba(${r() < 0.5 ? '70,58,44' : '8,6,4'},${0.15 + r() * 0.35})`;
    g.beginPath(); g.ellipse(x, y, s * (1 + r()), s, r() * 3, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,.25)';
  for (let j = 0; j < 14; j++) { g.lineWidth = 1 + r() * 2; g.beginPath(); let y = GROUND + 30 + j * 55 + r() * 20; g.moveTo(0, y); for (let x = 0; x <= W; x += 60) g.lineTo(x, y += (r() - 0.5) * 10); g.stroke(); }
  g.strokeStyle = 'rgba(60,45,30,.55)';
  for (let i = 0; i < 40; i++) { g.lineWidth = 0.6 + r() * 1.4; let x = r() * W, y = GROUND + 2; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) g.lineTo(x += (r() - 0.5) * 16, y += 3 + r() * 6); g.stroke(); }
  // capas de hormigón bajo los niveles
  for (let l = 0; l < 4; l++) {
    const y = LVL_Y[l] + LVL_H;
    g.fillStyle = '#26241f'; g.fillRect(8, y, W - 12, 12);
    g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(8, y, W - 12, 1);
  }
}

/* ---------- superficie ---------- */
const sky = (() => {
  const r = rng(7), far = [], near = [], wins = [];
  for (let x = -20; x < W; x += 26 + r() * 40) { const h = 30 + r() * 80, w = 24 + r() * 46; far.push([x, h, w, r() < 0.4 ? r() * 18 : 0]); if (r() < 0.3) wins.push([x + 6 + r() * (w - 12), GROUND - 26 - r() * (h - 30)]); }
  for (let x = 1000; x < W; x += 50 + r() * 90) near.push([x, 14 + r() * 30, 30 + r() * 40]);
  return { far, near, wins, drops: Array.from({ length: 140 }, () => [r() * W, r() * GROUND, 6 + r() * 8]), clouds: Array.from({ length: 7 }, () => [r() * W, 10 + r() * 60, 120 + r() * 220]) };
})();
const zombies = Array.from({ length: 7 }, (_, i) => ({ x: 1120 + i * 62 + (i % 2) * 20, ph: i * 1.7, k: i, sp: 3 + (i % 3) }));

function drawSurface(t) {
  const g = c.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, '#171a19'); g.addColorStop(0.6, '#2f2f28'); g.addColorStop(1, '#4d4332');
  R(0, 0, W, GROUND, g);
  glow(1380, GROUND - 10, 260, 'rgba(190,90,40,.35)');
  for (const [x, y, w] of sky.clouds) { const cx = ((x + t * 4) % (W + 300)) - 150; c.fillStyle = 'rgba(12,13,12,.35)'; ell(cx, y, w, 12); c.fill(); }
  // horizonte lejano
  for (const [x, h, w, broken] of sky.far) {
    c.fillStyle = '#25261f';
    c.beginPath(); c.moveTo(x, GROUND - 18); c.lineTo(x, GROUND - h); c.lineTo(x + w * 0.4, GROUND - h + broken); c.lineTo(x + w * 0.6, GROUND - h + broken * 0.3); c.lineTo(x + w, GROUND - h + broken * 0.8); c.lineTo(x + w, GROUND - 18); c.fill();
  }
  for (const [x, y] of sky.wins) { R(x, y, 2, 3, `rgba(255,140,60,${0.25 + 0.2 * Math.sin(t * 2 + x)})`); }
  // grúa y paso elevado roto
  line(1180, GROUND - 18, 1180, 30, '#1e1f1a', 3); line(1110, 34, 1300, 34, '#1e1f1a', 3); line(1180, 30, 1300, 34, '#1e1f1a', 1);
  line(1290, 34, 1290, 70, '#1e1f1a', 1);
  c.fillStyle = '#1d1d18'; c.beginPath(); c.moveTo(380, GROUND - 50); c.lineTo(640, GROUND - 56); c.lineTo(650, GROUND - 48); c.lineTo(600, GROUND - 46); c.lineTo(590, GROUND - 30); c.lineTo(390, GROUND - 40); c.fill();
  for (const px of [420, 520]) R(px, GROUND - 46, 8, 30, '#1d1d18');
  // niebla
  const fg = c.createLinearGradient(0, GROUND - 60, 0, GROUND);
  fg.addColorStop(0, 'rgba(90,92,80,0)'); fg.addColorStop(1, 'rgba(90,92,80,.35)');
  R(0, GROUND - 60, W, 60, fg);
  // suelo
  R(0, GROUND - 18, W, 18, '#221d17');
  R(0, GROUND - 18, W, 2, '#3a3226');
  const r = rng(3);
  for (let i = 0; i < 90; i++) R(r() * W, GROUND - 16 + r() * 14, 2 + r() * 6, 1 + r() * 2, 'rgba(10,8,6,.6)');
  // ruinas cercanas
  for (const [x, h, w] of sky.near) { c.fillStyle = '#16150f'; c.beginPath(); c.moveTo(x, GROUND - 18); c.lineTo(x + 4, GROUND - 18 - h); c.lineTo(x + w * 0.5, GROUND - 18 - h * 0.6); c.lineTo(x + w, GROUND - 18 - h * 0.85); c.lineTo(x + w, GROUND - 18); c.fill(); }
  // árbol muerto, coche quemado, señal
  c.strokeStyle = '#14130f'; c.lineWidth = 3; c.beginPath(); c.moveTo(1070, GROUND - 18); c.lineTo(1066, GROUND - 70); c.lineTo(1050, GROUND - 92); c.moveTo(1066, GROUND - 62); c.lineTo(1088, GROUND - 84); c.moveTo(1058, GROUND - 78); c.lineTo(1046, GROUND - 80); c.stroke();
  c.fillStyle = '#1a1714'; c.beginPath(); c.roundRect(1236, GROUND - 38, 84, 22, 5); c.fill(); c.beginPath(); c.moveTo(1252, GROUND - 38); c.lineTo(1262, GROUND - 52); c.lineTo(1296, GROUND - 52); c.lineTo(1306, GROUND - 38); c.fill();
  c.fillStyle = '#0d0c0a'; ell(1254, GROUND - 16, 8, 8); c.fill(); ell(1302, GROUND - 16, 8, 8); c.fill();
  glow(1280, GROUND - 46, 30, 'rgba(255,110,40,.25)', 0.6 + 0.4 * Math.sin(t * 7));
  line(1420, GROUND - 18, 1426, GROUND - 52, '#2a2620', 2); c.save(); c.translate(1426, GROUND - 56); c.rotate(0.18); R(-22, -8, 44, 14, '#3d4a3a'); c.fillStyle = '#c9c4b0'; c.font = '600 9px "Barlow Condensed"'; c.fillText('ZARAGOZA 87', -19, 2); c.restore();

  // valla trasera
  c.strokeStyle = 'rgba(40,38,32,.9)'; c.lineWidth = 1;
  for (let x = 0; x < 880; x += 40) line(x, GROUND - 18, x, GROUND - 44, '#2a2822', 2);
  for (const yy of [GROUND - 42, GROUND - 34, GROUND - 26]) line(0, yy, 880, yy, 'rgba(70,66,56,.7)', 0.7);
  // edificio de acceso
  R(30, GROUND - 62, 210, 46, '#3a3934'); R(30, GROUND - 62, 210, 4, '#4c4a42');
  for (let x = 40; x < 240; x += 34) R(x, GROUND - 56, 1, 40, 'rgba(0,0,0,.25)');
  R(90, GROUND - 48, 46, 32, '#22211d'); R(94, GROUND - 44, 38, 28, '#2c2a25');
  c.fillStyle = '#d6cfb8'; c.font = '700 11px "Barlow Condensed"'; c.fillText('ACCESO 01', 160, GROUND - 42);
  for (let i = 0; i < 6; i++) R(150 + i * 14, GROUND - 30, 12, 12, i % 2 ? '#c9a43a' : '#1b1a16');
  c.fillStyle = '#5a5240'; for (let i = 0; i < 5; i++) { c.beginPath(); c.roundRect(244 + i * 16, GROUND - 28 + (i % 2) * 2, 18, 10, 4); c.fill(); }
  // foco
  R(46, GROUND - 74, 10, 12, '#22211d'); glow(52, GROUND - 70, 40, 'rgba(255,230,180,.45)');
  // castillete del ascensor
  const sx = SHAFT.x, sw = SHAFT.w;
  c.strokeStyle = '#3a3830'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(sx, GROUND - 16); c.lineTo(sx + 12, 36); c.lineTo(sx + sw - 12, 36); c.lineTo(sx + sw, GROUND - 16); c.stroke();
  c.lineWidth = 1.2; for (let y = 50; y < GROUND - 20; y += 22) { c.beginPath(); c.moveTo(sx + 4 + (y - 36) * 0.08, y); c.lineTo(sx + sw - 4 - (y - 36) * 0.08, y + 22); c.moveTo(sx + sw - 4 - (y - 36) * 0.08, y); c.lineTo(sx + 4 + (y - 36) * 0.08, y + 22); c.stroke(); }
  c.save(); c.translate(sx + sw / 2, 34); c.rotate(S.elevMoving ? t * 3 : 0); c.strokeStyle = '#5a564a'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 4); line(-11, 0, 11, 0, '#5a564a', 1.2); } c.restore();
  R(sx + sw / 2 - 2, 18, 4, 8, '#2a2822');
  if (Math.sin(t * 3) > 0) glow(sx + sw / 2, 18, 16, 'rgba(255,40,30,.9)');
  // torre de vigilancia
  const tx = 846;
  c.strokeStyle = '#2d2b25'; c.lineWidth = 3; c.beginPath(); c.moveTo(tx - 14, GROUND - 18); c.lineTo(tx - 8, 96); c.moveTo(tx + 26, GROUND - 18); c.lineTo(tx + 20, 96); c.moveTo(tx - 12, 150); c.lineTo(tx + 22, 120); c.moveTo(tx + 24, 150); c.lineTo(tx - 10, 120); c.stroke();
  R(tx - 16, 92, 44, 5, '#3a362e'); R(tx - 16, 78, 3, 14, '#3a362e'); R(tx + 25, 78, 3, 14, '#3a362e');
  c.fillStyle = '#2a2620'; c.beginPath(); c.moveTo(tx - 20, 68); c.lineTo(tx + 6, 58); c.lineTo(tx + 32, 68); c.fill();
  // haz del reflector hacia la puerta
  const beam = 0.5 + Math.sin(t * 0.6) * 0.12;
  c.save(); c.globalCompositeOperation = 'lighter';
  const bg = c.createLinearGradient(tx + 20, 84, 980, GROUND);
  bg.addColorStop(0, 'rgba(255,240,200,.32)'); bg.addColorStop(1, 'rgba(255,240,200,0)');
  c.fillStyle = bg; c.beginPath(); c.moveTo(tx + 22, 84); c.lineTo(900 + beam * 40, GROUND - 10); c.lineTo(1010 + beam * 60, GROUND - 10); c.closePath(); c.fill(); c.restore();
  // puerta norte
  R(884, GROUND - 60, 6, 44, '#2d2b25'); R(948, GROUND - 60, 6, 44, '#2d2b25');
  for (let x = 892; x < 948; x += 6) line(x, GROUND - 56, x, GROUND - 18, 'rgba(70,66,56,.9)', 1);
  c.strokeStyle = 'rgba(90,86,74,.9)'; c.lineWidth = 0.8; for (let x = 884; x < 954; x += 5) { c.beginPath(); c.arc(x, GROUND - 62, 2.5, 0, 7); c.stroke(); }
  // supervivientes en la superficie
  const guard = PEOPLE.find((p) => p.id === 'guard');
  BK.drawPerson(c, tx + 6, 92, guard.look, { dir: 1, ph: t, pose: 'stand' });
  people.find((p) => p.d.id === 'guard').sx = tx + 6; people.find((p) => p.d.id === 'guard').sy = 92;
  // grupo que llega
  if (S.arrival === 'pending' || S.arrival === 'investigating') {
    const gx = 972, gy = GROUND - 16;
    glow(gx + 8, gy - 26, 26, 'rgba(255,230,170,.35)', 0.8 + Math.random() * 0.2);
    const A = BK.ARRIVAL.group;
    BK.drawPerson(c, gx, gy, A[0].look, { dir: -1, ph: t, pose: 'talk' });
    BK.drawPerson(c, gx + 14, gy, A[1].look, { dir: -1, ph: t * 0.7, pose: 'stand', s: 0.68 });
    BK.drawPerson(c, gx + 34, gy, A[2].look, { dir: -1, ph: 0, pose: 'sit' });
    c.fillStyle = 'rgba(140,20,15,.8)'; c.fillRect(gx + 30, gy - 1, 7, 2);
    BK.drawPerson(c, gx + 52, gy, A[3].look, { dir: 1, ph: t * 0.5, pose: 'stand' });
    marker(gx + 24, gy - 60, 'arrive', t);
  }
  // infectados acercándose
  for (const z of zombies) {
    z.x -= z.sp * S.dt * 0.6;
    if (z.x < 1050) z.x = 1560 + Math.random() * 60;
    BK.drawZombie(c, z.x, GROUND - 16, -1, t * 2.2 + z.ph, z.k);
  }
  // lluvia
  c.strokeStyle = 'rgba(170,180,160,.22)'; c.lineWidth = 1;
  c.beginPath();
  for (const d of sky.drops) { const y = (d[1] + t * 260) % GROUND, x = (d[0] - t * 40 + W) % W; c.moveTo(x, y); c.lineTo(x - 2, y + d[2]); }
  c.stroke();
}

/* ---------- salas ---------- */
function shell(r, t) {
  const sp = SPEC[r.type];
  R(r.x, r.y, r.w, r.h, sp.wall);
  for (let x = r.x + 46; x < r.x + r.w; x += 46) R(x, r.y, 1.5, r.h, 'rgba(0,0,0,.22)');
  R(r.x, r.y + r.h * 0.58, r.w, 2, 'rgba(255,255,255,.05)'); R(r.x, r.y + r.h * 0.58 + 2, r.w, r.h * 0.42, 'rgba(0,0,0,.12)');
  for (const [x, y, s, a] of r.stains) { c.fillStyle = `rgba(0,0,0,${0.06 + a * 0.1})`; ell(r.x + x, r.y + y, s, s * 0.6); c.fill(); }
  for (const [x, y, l] of r.rust) { const g = c.createLinearGradient(0, r.y + y, 0, r.y + y + l); g.addColorStop(0, 'rgba(110,60,30,.28)'); g.addColorStop(1, 'rgba(110,60,30,0)'); R(r.x + x, r.y + y, 3, l, g); }
  R(r.x, r.y, r.w, 8, '#1a1916'); R(r.x, r.y + 8, r.w, 3, 'rgba(0,0,0,.3)');
  line(r.x, r.y + 14, r.x + r.w, r.y + 14, '#4a463c', 3); line(r.x, r.y + 13, r.x + r.w, r.y + 13, 'rgba(255,255,255,.06)', 1);
  R(r.x, r.fy, r.w, 9, '#1c1a16'); R(r.x, r.fy, r.w, 1.5, '#4a463c');
  for (let x = r.x + 4; x < r.x + r.w; x += 8) R(x, r.fy + 3, 4, 1, 'rgba(255,255,255,.04)');
}
function lampsOf(r) { return r.w > 300 ? [r.x + r.w * 0.27, r.x + r.w * 0.73] : [r.x + r.w / 2]; }
function flick(r, t) {
  if (r.id === 'reuniones') { const v = Math.sin(t * 13) + Math.sin(t * 7.3) + Math.sin(t * 2.1); return v > 1.2 ? 0.15 : 0.85; }
  if (r.type === 'sealed') return Math.sin(t * 4) > 0.2 ? 1 : 0.2;
  return 0.96 + Math.sin(t * 9 + r.x) * 0.04;
}
function lighting(r, t) {
  const sp = SPEC[r.type];
  c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
  const f = flick(r, t);
  const dark = r.type === 'build' ? 0.5 : r.type === 'sealed' ? 0.66 : 0.4;
  const g = c.createRadialGradient(r.x + r.w / 2, r.y + 20, 10, r.x + r.w / 2, r.y + r.h / 2, r.w * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, `rgba(0,0,0,${dark * 0.35 + (1 - f) * 0.3})`); g.addColorStop(1, `rgba(0,0,0,${dark + (1 - f) * 0.25})`);
  R(r.x, r.y, r.w, r.h, g);
  if (sp.lamp !== '#000000') {
    for (const lx of lampsOf(r)) {
      R(lx - 9, r.y + 8, 18, 4, '#141310');
      R(lx - 6, r.y + 12, 12, 2, rgba(sp.lamp, 0.9 * f));
      c.save(); c.globalCompositeOperation = 'lighter';
      const cg = c.createLinearGradient(0, r.y + 12, 0, r.fy);
      cg.addColorStop(0, rgba(sp.lamp, 0.22 * f)); cg.addColorStop(1, rgba(sp.lamp, 0.02));
      c.fillStyle = cg; c.beginPath(); c.moveTo(lx - 7, r.y + 13); c.lineTo(lx + 7, r.y + 13); c.lineTo(lx + 60, r.fy); c.lineTo(lx - 60, r.fy); c.fill();
      c.restore();
      glow(lx, r.y + 16, 70, rgba(sp.lamp, 0.25), f);
    }
  }
  c.restore();
}
function frame(r) {
  c.strokeStyle = '#191814'; c.lineWidth = 6; c.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  c.strokeStyle = '#3d3a32'; c.lineWidth = 1; c.strokeRect(r.x - 0.5, r.y - 0.5, r.w + 1, r.h + 1);
  if (S.hoverRoom === r) { c.strokeStyle = 'rgba(111,179,166,.85)'; c.lineWidth = 2; c.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); }
}
function plate(r) {
  if (r.type === 'build') return;
  const staffNow = people.filter((p) => p.d.room === r.id && ['work', 'talk', 'sit'].includes(p.d.act)).length;
  c.font = '600 12px "Barlow Condensed", sans-serif';
  const warnTxt = r.id === 'taller' ? 'Sin personal' : r.id === 'reuniones' ? 'Sin luz estable' : '';
  const tw = c.measureText(r.name).width, ww = warnTxt ? c.measureText(warnTxt).width + 12 : 0;
  const w = tw + 16 + (r.staff ? r.staff * 8 + 6 : 0) + ww;
  c.fillStyle = 'rgba(8,8,7,.7)'; c.beginPath(); c.roundRect(r.x + 6, r.y + 18, w, 18, 2); c.fill();
  c.fillStyle = r.type === 'sealed' ? '#d0503f' : '#d9d2c0';
  c.fillText(r.name, r.x + 13, r.y + 31);
  for (let i = 0; i < r.staff; i++) { c.fillStyle = i < Math.min(staffNow, r.staff) ? '#6fb3a6' : '#3a3830'; c.fillRect(r.x + 19 + tw + i * 8, r.y + 24, 5, 6); }
  if (warnTxt) { const wx = r.x + 6 + w - ww - 4; c.fillStyle = 'rgba(226,166,84,.18)'; c.fillRect(wx, r.y + 20, ww, 14); c.fillStyle = '#e2a654'; c.fillText(warnTxt, wx + 6, r.y + 31); }
  if (r.id === 'excav') { R(r.x + 10, r.y + 42, 90, 4, '#2a2925'); R(r.x + 10, r.y + 42, 57, 4, '#e2a654'); }
}

/* Utilería de cada tipo de sala */
const PROPS = {
  airlock(r, t) {
    const { x, y, fy } = r;
    c.fillStyle = '#2a2925'; ell(x + 44, fy - 44, 34, 34); c.fill(); c.strokeStyle = '#55524a'; c.lineWidth = 4; ell(x + 44, fy - 44, 30, 30); c.stroke();
    c.save(); c.translate(x + 44, fy - 44); c.rotate(0.4); for (let i = 0; i < 3; i++) { c.rotate(Math.PI * 2 / 3); line(0, 0, 0, 22, '#6a665a', 3); } c.restore();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; R(x + 44 + Math.cos(a) * 27 - 1.5, fy - 44 + Math.sin(a) * 27 - 1.5, 3, 3, '#7a7464'); }
    // escalera de acceso
    for (let yy = y + 16; yy < fy; yy += 9) R(x + 92, yy, 16, 2, '#4a463c'); R(x + 90, y, 2, fy - y, '#4a463c'); R(x + 108, y, 2, fy - y, '#4a463c');
    // ducha química
    R(x + 120, y + 30, 50, 4, '#5a564a'); for (let i = 0; i < 4; i++) R(x + 126 + i * 12, y + 34, 3, 4, '#6a665a');
    c.strokeStyle = 'rgba(180,200,255,.35)'; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 10; i++) { const yy = y + 40 + ((t * 120 + i * 23) % 80); const xx = x + 127 + (i % 4) * 12; c.moveTo(xx, yy); c.lineTo(xx, yy + 5); } c.stroke();
    // celda de observación
    R(x + 182, y + 30, 50, fy - y - 30, 'rgba(0,0,0,.25)');
    for (let xx = x + 184; xx < x + 232; xx += 7) R(xx, y + 30, 2, fy - y - 30, '#5f5b50');
    for (let i = 0; i < 9; i++) R(x + 8 + i * 22, fy + 2, 11, 6, '#c9a43a');
    glow(x + 150, y + 40, 60, 'rgba(160,110,255,.25)');
  },
  command(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const mx = x + 40 + i * 56, my = y + 38 + j * 34;
      R(mx - 2, my - 2, 52, 30, '#121311');
      const live = i === 2 && j === 0;
      R(mx, my, 48, 26, live ? '#3a4a3a' : '#1f3a34');
      c.fillStyle = 'rgba(160,240,210,.18)'; for (let k = 0; k < 6; k++) c.fillRect(mx, my + ((t * 30 + k * 5 + i * 7) % 26), 48, 1);
      if (live) { // cámara de la puerta: siluetas
        R(mx, my + 18, 48, 8, '#26302a'); for (let k = 0; k < 4; k++) R(mx + 24 + k * 5, my + 9 + (k === 1 ? 4 : 0), 3, 9 - (k === 1 ? 4 : 0), '#0d1210');
        c.fillStyle = '#d0503f'; c.font = '600 7px Barlow'; c.fillText('CAM 03 · REC', mx + 2, my + 7);
      } else { R(mx + 6, my + 8, 20 + i * 5, 2, 'rgba(160,240,210,.45)'); R(mx + 6, my + 13, 14 + j * 9, 2, 'rgba(160,240,210,.3)'); }
      glow(mx + 24, my + 13, 34, 'rgba(120,220,190,.18)');
    }
    R(x + 30, fy - 30, 190, 30, '#24231f'); R(x + 30, fy - 30, 190, 3, '#3a3830');
    for (let i = 0; i < 14; i++) R(x + 40 + i * 12, fy - 24, 4, 3, ['#6fb3a6', '#e2a654', '#d0503f'][(i + Math.floor(t * 2)) % 3]);
    if (S.arrival === 'pending') { glow(x + w - 22, y + 24, 40, 'rgba(255,60,40,.6)', 0.5 + 0.5 * Math.sin(t * 6)); R(x + w - 26, y + 18, 8, 8, '#a02a20'); }
  },
  radio(r, t) {
    const { x, y, w, fy } = r;
    for (let j = 0; j < 4; j++) { R(x + 14, y + 34 + j * 22, 74, 20, '#22211d'); for (let k = 0; k < 3; k++) { c.fillStyle = '#6a665a'; ell(x + 24 + k * 14, y + 44 + j * 22, 3.5, 3.5); c.fill(); } const v = Math.abs(Math.sin(t * (3 + j) + j)) * 18; R(x + 66, y + 48 + j * 22 - v * 0.5, 14, 2, '#e2a654'); R(x + 66, y + 40 + j * 22, 14, 10, 'rgba(226,166,84,.1)'); }
    R(x + 110, y + 40, 70, 44, '#101a14'); c.strokeStyle = '#7ef0a0'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 66; i++) { const yy = y + 62 + Math.sin(i * 0.4 + t * 8) * 8 * Math.sin(t * 1.3 + i * 0.05); i ? c.lineTo(x + 112 + i, yy) : c.moveTo(x + 112, yy); } c.stroke();
    glow(x + 145, y + 62, 40, 'rgba(120,255,160,.18)');
    R(x + 100, fy - 28, w - 110, 6, '#3a3428'); R(x + 108, fy - 22, 4, 22, '#2a2620'); R(x + w - 18, fy - 22, 4, 22, '#2a2620');
    line(x + 150, fy - 28, x + 150, fy - 40, '#222', 2); c.fillStyle = '#333'; ell(x + 150, fy - 43, 3, 4); c.fill();
    R(x + 190, y + 30, 36, 50, '#8a8065'); for (let i = 0; i < 6; i++) R(x + 194 + (i * 7) % 28, y + 36 + i * 7, 3, 3, '#d0503f');
    line(x + w - 20, y, x + w - 20, y + 30, '#222', 2);
  },
  armory(r) {
    const { x, y, w, fy } = r;
    R(x + 12, y + 30, 120, 60, '#2a2721');
    for (let i = 0; i < 6; i++) { c.save(); c.translate(x + 22 + i * 19, y + 34); c.rotate(0.05); R(-2, 0, 4, 52, '#15140f'); R(-3, 30, 6, 12, '#3a2a1c'); c.restore(); }
    R(x + 140, y + 36, 80, 40, '#2a2721'); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) R(x + 148 + i * 18, y + 42 + j * 16, 12, 6, '#15140f');
    for (let i = 0; i < 4; i++) { R(x + 150 + (i % 2) * 34, fy - 18 - Math.floor(i / 2) * 18, 32, 17, '#3c4630'); c.fillStyle = '#c9c4a0'; c.font = '600 7px Barlow'; c.fillText('7.62', x + 158 + (i % 2) * 34, fy - 7 - Math.floor(i / 2) * 18); }
    R(x + 60, fy - 26, 70, 5, '#3a3428'); R(x + 64, fy - 21, 4, 21, '#2a2620'); R(x + 122, fy - 21, 4, 21, '#2a2620');
    R(x + 92, fy - 30, 8, 4, '#d7b54a'); glow(x + 96, fy - 28, 12, 'rgba(255,220,120,.5)');
  },
  workshop(r, t) {
    const { x, y, w, fy } = r;
    R(x + 14, y + 30, 100, 56, '#4a3f30');
    for (let i = 0; i < 18; i++) R(x + 20 + (i % 6) * 16, y + 36 + Math.floor(i / 6) * 17, 2, 2, '#1d1a15');
    [[22, 40, 4, 18], [40, 38, 14, 4], [62, 42, 3, 22], [78, 38, 10, 10], [96, 42, 4, 16], [30, 60, 22, 3], [70, 62, 18, 5]].forEach(([a, b, cc, d]) => R(x + a, y + b, cc, d, '#1b1915'));
    // moto
    c.strokeStyle = '#141310'; c.lineWidth = 4; ell(x + 150, fy - 14, 13, 13); c.stroke(); ell(x + 208, fy - 14, 13, 13); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(x + 150, fy - 14); c.lineTo(x + 172, fy - 36); c.lineTo(x + 198, fy - 34); c.lineTo(x + 208, fy - 14); c.moveTo(x + 172, fy - 36); c.lineTo(x + 166, fy - 48); c.stroke();
    R(x + 176, fy - 34, 22, 12, '#6a2e22'); R(x + 170, fy - 28, 12, 10, '#2a2a2a');
    R(x + 20, fy - 28, 90, 6, '#3a3428'); R(x + 24, fy - 22, 4, 22, '#2a2620'); R(x + 102, fy - 22, 4, 22, '#2a2620'); R(x + 30, fy - 38, 16, 10, '#55524a');
    R(x + 226, y + 20, 18, 14, '#2a2620');
  },
  storage(r) {
    const { x, y, w, fy } = r, g = rng(hash(r.id + 's'));
    for (let s = 0; s < Math.floor(w / 80); s++) {
      const sx = x + 14 + s * 80;
      R(sx, y + 30, 3, fy - y - 30, '#4a463c'); R(sx + 66, y + 30, 3, fy - y - 30, '#4a463c');
      for (let lv = 0; lv < 3; lv++) { const yy = y + 56 + lv * 30; R(sx, yy, 69, 3, '#4a463c'); let bx = sx + 4; while (bx < sx + 60) { const bw = 10 + g() * 14, bh = 10 + g() * 14; R(bx, yy - bh, bw, bh, ['#6a5a40', '#5a4a34', '#3c4630', '#7a6a4a', '#3a4a52'][Math.floor(g() * 5)]); bx += bw + 2; } }
    }
    c.fillStyle = '#3a4246'; for (let i = 0; i < 2; i++) { c.beginPath(); c.roundRect(x + w - 40 - i * 22, fy - 28, 18, 28, 3); c.fill(); }
  },
  dorm(r, t) {
    const { x, y, w, fy } = r;
    const bunks = r.id === 'dorm1' ? [20, 110] : [20, 130];
    bunks.forEach((bx, i) => {
      const X = x + bx;
      R(X, fy - 78, 4, 78, '#4a463c'); R(X + 76, fy - 78, 4, 78, '#4a463c');
      R(X, fy - 26, 80, 8, '#55524a'); R(X + 2, fy - 32, 76, 7, '#d8d0bc'); R(X + 30, fy - 33, 46, 8, ['#6a3a32', '#3a4a5a', '#4a5a3a', '#6a5a3a'][i + (r.id === 'dorm2' ? 2 : 0)]);
      R(X, fy - 68, 80, 8, '#55524a'); R(X + 2, fy - 74, 76, 7, '#d8d0bc'); R(X + 30, fy - 75, 46, 8, ['#5a4a6a', '#6a5a3a', '#3a4a5a', '#6a3a32'][i + (r.id === 'dorm2' ? 2 : 0)]);
      R(X + 4, fy - 34, 12, 5, '#efe6d2'); R(X + 4, fy - 76, 12, 5, '#efe6d2');
    });
    if (r.id === 'dorm1') {
      // taquilla de Sergio Leal
      R(x + 200, fy - 72, 28, 72, '#4a4f4a'); R(x + 202, fy - 70, 24, 30, '#3e423e'); R(x + 206, fy - 66, 12, 14, '#c9c0a8'); R(x + 208, fy - 64, 8, 8, '#6a6a6a');
      R(x + 210, fy - 36, 3, 6, '#e8dcc0'); glow(x + 211, fy - 38, 14, 'rgba(255,190,100,.7)', 0.7 + Math.random() * 0.3);
      for (let i = 0; i < 3; i++) R(x + 216 + i * 3, fy - 36, 2, 6, '#8a2a2a');
    } else {
      // cortinas de familia
      c.fillStyle = 'rgba(120,90,70,.75)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + 214 + i * 5, y + 22); c.quadraticCurveTo(x + 216 + i * 5 + Math.sin(t + i) * 2, y + 80, x + 214 + i * 5, fy); c.lineTo(x + 218 + i * 5, fy); c.lineTo(x + 218 + i * 5, y + 22); c.fill(); }
      line(x + 108, y + 22, x + w - 8, y + 22, '#5a564a', 2);
      R(x + 110, y + 40, 14, 18, '#c9c0a8'); R(x + 112, y + 42, 10, 10, '#8a7a6a');
    }
  },
  meeting(r, t) {
    const { x, y, w, fy } = r;
    R(x + 20, fy - 26, 150, 6, '#4a3a2a'); R(x + 26, fy - 20, 5, 20, '#2a2218'); R(x + 160, fy - 20, 5, 20, '#2a2218');
    for (let i = 0; i < 5; i++) { R(x + 30 + i * 30, fy - 34, 3, 34, '#2a2620'); R(x + 30 + i * 30, fy - 16, 14, 3, '#2a2620'); }
    // Muro de los Ausentes
    R(x + 18, y + 30, 150, 64, '#2a2520');
    c.fillStyle = '#b8ab8a'; c.font = '600 8px "Barlow Condensed"'; c.fillText('LOS AUSENTES', x + 66, y + 40);
    const g = rng(99);
    for (let i = 0; i < 14; i++) { const px = x + 24 + (i % 7) * 20, py = y + 46 + Math.floor(i / 7) * 22; R(px, py, 14, 18, '#cfc4a8'); R(px + 2, py + 2, 10, 10, ['#5a5048', '#6a5a4a', '#4a4a4a'][Math.floor(g() * 3)]); }
    for (let i = 0; i < 5; i++) { const cx = x + 30 + i * 30; R(cx, y + 96, 3, 6, '#e8dcc0'); glow(cx + 1.5, y + 94, 12, 'rgba(255,190,100,.6)', 0.6 + Math.sin(t * 9 + i) * 0.3); }
    R(x + 186, y + 30, 40, 54, '#c9c2b0'); c.fillStyle = '#3a3a3a'; c.font = '600 6px Barlow'; c.fillText('ACTA 41', x + 192, y + 40); for (let i = 0; i < 5; i++) R(x + 191, y + 45 + i * 6, 28 - i * 3, 1.5, '#666');
  },
  kitchen(r, t) {
    const { x, y, w, fy } = r;
    R(x + 14, fy - 32, 110, 32, '#3e3a32'); R(x + 14, fy - 34, 110, 3, '#6a665a');
    for (let i = 0; i < 3; i++) { R(x + 24 + i * 34, fy - 44, 22, 12, '#5a5a56'); R(x + 22 + i * 34, fy - 46, 26, 3, '#6a6a66'); glow(x + 35 + i * 34, fy - 33, 12, 'rgba(255,120,40,.5)', 0.6 + Math.sin(t * 8 + i) * 0.3); }
    R(x + 10, y + 22, 118, 18, '#2a2824'); R(x + 30, y + 40, 78, 6, '#2a2824');
    c.fillStyle = 'rgba(220,220,210,.12)'; for (let i = 0; i < 8; i++) { const ph = (t * 0.6 + i * 0.13) % 1; ell(x + 30 + (i % 3) * 34 + Math.sin(ph * 6 + i) * 4, fy - 50 - ph * 40, 3 + ph * 8, 3 + ph * 6); c.fill(); }
    R(x + 140, fy - 32, 84, 32, '#3e3a32'); R(x + 140, fy - 34, 84, 3, '#6a665a'); R(x + 170, fy - 32, 26, 10, '#2a2a28');
    for (let i = 0; i < 7; i++) R(x + 144 + i * 11, y + 46, 8, 12, ['#8a6a3a', '#6a3a2a', '#9a8a5a', '#4a5a3a'][i % 4]); R(x + 140, y + 58, 84, 3, '#4a463c');
    for (let i = 0; i < 4; i++) { line(x + 150 + i * 18, y + 18, x + 150 + i * 18, y + 30, '#555', 1); c.fillStyle = '#2a2a2a'; ell(x + 150 + i * 18, y + 34, 6, 4); c.fill(); }
  },
  mess(r, t) {
    const { x, y, w, fy } = r;
    for (let k = 0; k < 2; k++) { const X = x + 26 + k * 120; R(X, fy - 24, 96, 5, '#4a3a2a'); R(X + 4, fy - 19, 4, 19, '#2a2218'); R(X + 88, fy - 19, 4, 19, '#2a2218'); R(X - 6, fy - 12, 108, 4, '#3a2e22'); for (let i = 0; i < 3; i++) R(X + 12 + i * 28, fy - 27, 12, 3, '#8a8a80'); }
    R(x + 20, y + 30, 60, 42, '#5a4a36'); for (let i = 0; i < 5; i++) R(x + 24 + (i % 3) * 18, y + 34 + Math.floor(i / 3) * 18, 14, 14, ['#d8cfb0', '#c9b88a', '#e0d8c0'][i % 3]);
    R(x + 180, y + 34, 50, 26, '#2a2824'); c.fillStyle = '#e8dcc0'; c.font = '600 9px "Barlow Condensed"'; c.fillText('MENÚ DÍA 412', x + 183, y + 44); c.fillText('Guiso de lentejas', x + 183, y + 55);
  },
  library(r, t) {
    const { x, y, w, fy } = r, g = rng(5);
    for (const sx of [x + 10, x + w - 66]) {
      R(sx, y + 24, 58, fy - y - 24, '#3a2a1c');
      for (let lv = 0; lv < 4; lv++) { const yy = y + 50 + lv * 26; R(sx, yy, 58, 3, '#2a1d12'); let bx = sx + 3; while (bx < sx + 54) { const bw = 3 + g() * 4, bh = 14 + g() * 8; R(bx, yy - bh, bw, bh, ['#6a2a22', '#2a4a3a', '#8a6a3a', '#3a3a5a', '#7a6a5a', '#4a3a2a'][Math.floor(g() * 6)]); bx += bw + 0.6; } }
    }
    // tablón de investigación
    R(x + 82, y + 28, 74, 46, '#7a5a3a'); const pts = [[90, 34], [120, 38], [140, 52], [100, 60], [130, 64]];
    pts.forEach(([a, b]) => R(x + a, y + b, 10, 8, '#d8cfb0'));
    c.strokeStyle = '#b03020'; c.lineWidth = 0.8; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(x + a + 5, y + b + 4) : c.moveTo(x + a + 5, y + b + 4)); c.stroke();
    R(x + 86, fy - 26, 70, 5, '#4a3a2a'); R(x + 90, fy - 21, 4, 21, '#2a2218'); R(x + 148, fy - 21, 4, 21, '#2a2218');
    R(x + 140, fy - 36, 4, 10, '#2a3a2a'); c.fillStyle = '#2a5a3a'; c.beginPath(); c.moveTo(x + 134, fy - 36); c.lineTo(x + 150, fy - 36); c.lineTo(x + 146, fy - 42); c.lineTo(x + 138, fy - 42); c.fill();
    glow(x + 142, fy - 30, 30, 'rgba(255,210,140,.45)');
    R(x + 104, fy - 30, 18, 4, '#e8e0cc'); R(x + 106, fy - 31, 10, 1, '#333');
    R(x + 120, fy - 18, 16, 3, '#2a2620'); R(x + 122, fy - 15, 3, 15, '#2a2620'); R(x + 133, fy - 15, 3, 15, '#2a2620');
  },
  infirmary(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < 2; i++) {
      const bx = x + 16 + i * 92;
      R(bx, fy - 22, 70, 5, '#8a8a84'); R(bx + 2, fy - 17, 3, 17, '#6a6a66'); R(bx + 64, fy - 17, 3, 17, '#6a6a66'); R(bx, fy - 27, 70, 6, '#e4e8e4'); R(bx, fy - 34, 4, 12, '#8a8a84');
      R(bx + 66, fy - 66, 2, 66, '#8a8a84'); R(bx + 60, fy - 66, 14, 2, '#8a8a84'); R(bx + 62, fy - 64, 8, 12, 'rgba(200,220,230,.6)');
    }
    // monitor ECG
    R(x + 14, y + 34, 54, 32, '#101412'); c.strokeStyle = '#6ff09a'; c.lineWidth = 1.2; c.beginPath();
    for (let i = 0; i <= 50; i++) { const ph = ((i + t * 40) % 50); const v = ph > 30 && ph < 34 ? (ph === 31 ? -12 : ph < 32 ? 8 : -3) : 0; const yy = y + 52 + (ph > 30 && ph < 34 ? (ph - 30 < 1 ? 6 : ph - 30 < 2 ? -12 : 4) : 0) + v * 0; i ? c.lineTo(x + 16 + i, yy) : c.moveTo(x + 16, yy); }
    c.stroke(); c.fillStyle = '#d0503f'; c.font = '600 8px Barlow'; c.fillText('39.2°', x + 46, y + 42);
    glow(x + 40, y + 50, 30, 'rgba(110,240,150,.2)');
    R(x + w - 54, y + 30, 42, 60, '#c8ccc4'); R(x + w - 40, y + 40, 14, 4, '#c0392b'); R(x + w - 35, y + 35, 4, 14, '#c0392b');
    for (let i = 0; i < 3; i++) R(x + w - 50, y + 60 + i * 9, 34, 2, '#8a8e86');
    c.fillStyle = '#c0392b'; c.font = '600 8px Barlow'; c.fillText('18 dosis', x + w - 50, y + 88);
  },
  lab(r, t) {
    const { x, y, w, fy } = r;
    // celda de contención con K-7
    const cx = x + w - 104;
    R(cx, y + 24, 92, fy - y - 24, 'rgba(60,90,60,.35)');
    const lunge = Math.max(0, Math.sin(t * 0.7)) ** 12;
    const kx = cx + 58 - lunge * 26;
    line(cx + 90, fy - 30, kx + 4, fy - 26, '#555', 1.5);
    BK.drawPerson(c, kx, fy, { skin: '#8fa07e', hair: '#1e1c18', hs: 'long', shirt: '#5a4a4a', pants: '#2a2622', acc: [] }, { dir: -1, ph: t * 0.8, pose: lunge > 0.3 ? 'walk' : 'stand' });
    R(kx - 1, fy - 22, 3, 2, '#d7b54a');
    c.fillStyle = 'rgba(180,255,190,.08)'; c.fillRect(cx, y + 24, 92, fy - y - 24);
    c.strokeStyle = 'rgba(200,255,210,.35)'; c.lineWidth = 2; c.strokeRect(cx, y + 24, 92, fy - y - 24);
    line(cx + 10, y + 34, cx + 26, y + 80, 'rgba(255,255,255,.18)', 2);
    if (lunge > 0.5) { c.strokeStyle = `rgba(255,255,255,${lunge * 0.4})`; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 4, fy - 40); c.lineTo(cx + 14, fy - 46); c.lineTo(cx + 8, fy - 54); c.stroke(); }
    c.fillStyle = '#c9a43a'; c.font = '700 9px "Barlow Condensed"'; c.fillText('K-7', cx + 4, y + 34);
    glow(cx + 46, y + 70, 70, 'rgba(140,255,150,.18)');
    // banco y campana
    R(x + 14, fy - 28, 120, 28, '#3a403a'); R(x + 14, fy - 30, 120, 3, '#7a807a');
    R(x + 20, y + 26, 70, 38, '#2a302a'); R(x + 22, y + 28, 66, 30, 'rgba(160,220,180,.15)');
    for (let i = 0; i < 4; i++) { const fx = x + 30 + i * 24; c.fillStyle = ['#7ef0a0', '#e2a654', '#9b88c9', '#d0503f'][i]; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(fx, fy - 30); c.lineTo(fx + 10, fy - 30); c.lineTo(fx + 7, fy - 44); c.lineTo(fx + 3, fy - 44); c.fill(); c.globalAlpha = 1; if (i === 0) { const b = (t * 2) % 1; c.fillStyle = 'rgba(200,255,210,.7)'; ell(fx + 5, fy - 32 - b * 14, 1.2, 1.2); c.fill(); } }
    R(x + 104, fy - 44, 8, 14, '#22251f'); R(x + 100, fy - 48, 16, 4, '#22251f');
    c.fillStyle = '#c9a43a'; c.beginPath(); c.moveTo(x + 112, y + 68); c.lineTo(x + 124, y + 88); c.lineTo(x + 100, y + 88); c.fill(); c.fillStyle = '#111'; c.font = '700 11px Barlow'; c.fillText('!', x + 110, y + 86);
  },
  research(r, t) {
    const { x, y, w, fy } = r;
    R(x + 14, y + 28, 100, 54, '#d8d8d0'); c.strokeStyle = '#2a3a6a'; c.lineWidth = 1;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + 20, y + 36 + i * 8); for (let k = 0; k < 8; k++) c.lineTo(x + 22 + k * 11, y + 36 + i * 8 + Math.sin(k * 3 + i) * 2); c.stroke(); }
    c.strokeStyle = '#b03020'; c.beginPath(); c.arc(x + 88, y + 52, 10, 0, 7); c.stroke();
    R(x + 130, fy - 28, 96, 5, '#3a3830'); R(x + 134, fy - 23, 4, 23, '#2a2620'); R(x + 218, fy - 23, 4, 23, '#2a2620');
    for (let i = 0; i < 2; i++) { R(x + 140 + i * 40, fy - 52, 30, 22, '#151815'); R(x + 142 + i * 40, fy - 50, 26, 17, '#23384a'); glow(x + 155 + i * 40, fy - 41, 24, 'rgba(140,190,255,.2)'); R(x + 152 + i * 40, fy - 30, 6, 2, '#2a2620'); }
    R(x + w - 30, y + 26, 20, fy - y - 26, '#1a1c1a'); for (let i = 0; i < 10; i++) R(x + w - 26, y + 32 + i * 9, 3, 2, Math.sin(t * 5 + i * 2) > 0 ? '#6ff09a' : '#2a3a2a');
    R(x + 120, y + 30, 24, 18, '#c9c0a8'); R(x + 124, y + 34, 16, 2, '#555'); R(x + 124, y + 38, 12, 2, '#555');
  },
  gym(r, t) {
    const { x, y, w, fy } = r;
    R(x + 10, fy - 4, w - 20, 4, '#2a3a2a');
    line(x + 120, y + 14, x + 120, y + 26, '#555', 2);
    c.save(); c.translate(x + 120, y + 26); c.rotate(Math.sin(t * 2.4) * 0.12); c.fillStyle = '#6a2a22'; c.beginPath(); c.roundRect(-9, 0, 18, 46, 7); c.fill(); R(-9, 8, 18, 3, '#4a1a12'); c.restore();
    R(x + 20, y + 40, 4, fy - y - 40, '#4a463c'); R(x + 60, y + 40, 4, fy - y - 40, '#4a463c'); R(x + 20, y + 40, 44, 3, '#6a665a');
    for (let i = 0; i < 3; i++) { R(x + 24, fy - 30 - i * 18, 36, 3, '#55524a'); c.fillStyle = '#1a1a1a'; ell(x + 26, fy - 28 - i * 18, 3, 6); c.fill(); ell(x + 58, fy - 28 - i * 18, 3, 6); c.fill(); }
    R(x + 170, fy - 60, 6, 60, '#5a4a36'); c.fillStyle = '#8a7a5a'; c.beginPath(); c.roundRect(x + 160, fy - 76, 26, 30, 8); c.fill(); ell(x + 173, fy - 84, 7, 8); c.fill();
    for (let i = 0; i < 5; i++) line(x + 164 + i * 4, fy - 70 + i * 3, x + 170 + i * 4, fy - 66 + i * 3, '#3a2a1a', 1);
  },
  greenhouse(r, t) {
    const { x, y, w, fy } = r, g = rng(11);
    for (let i = 0; i < 5; i++) { const lx = x + 40 + i * ((w - 80) / 4); R(lx - 20, y + 16, 40, 4, '#2a2a28'); R(lx - 18, y + 20, 36, 2, '#ff8ad0'); glow(lx, y + 24, 60, 'rgba(255,90,200,.22)', 0.9 + Math.sin(t * 2 + i) * 0.05); }
    for (let tier = 0; tier < 2; tier++) {
      const yy = tier ? fy - 20 : y + 74;
      R(x + 14, yy, w - 28, 6, '#d8d8d8'); R(x + 14, yy + 6, w - 28, 3, '#2a5a7a');
      for (let px = x + 22; px < x + w - 22; px += 14) {
        const h2 = 12 + g() * 14, sway = Math.sin(t * 1.2 + px) * 1.2;
        c.fillStyle = ['#4a7a3a', '#5a8a3a', '#3a6a3a'][Math.floor(g() * 3)];
        ell(px + sway, yy - h2 * 0.6, 6, h2 * 0.6); c.fill(); ell(px - 4 + sway, yy - h2 * 0.3, 4, 5); c.fill();
        if (g() < 0.4) { c.fillStyle = '#c0392b'; ell(px + 3 + sway, yy - h2 * 0.4, 2.2, 2.2); c.fill(); }
      }
      if (!tier) { R(x + 14, yy + 9, 3, fy - yy - 9, '#4a463c'); R(x + w - 17, yy + 9, 3, fy - yy - 9, '#4a463c'); }
    }
    c.fillStyle = 'rgba(220,240,255,.06)'; for (let i = 0; i < 20; i++) { const ph = (t * 0.2 + i * 0.05) % 1; ell(x + (i * 37) % w, fy - ph * 100, 6, 4); c.fill(); }
  },
  power(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < 2; i++) {
      const gx = x + 20 + i * 150;
      R(gx, fy - 62, 120, 62, '#4a4a3a'); R(gx, fy - 62, 120, 4, '#6a6a56'); R(gx + 6, fy - 54, 60, 44, '#3a3a2e');
      for (let k = 0; k < 6; k++) R(gx + 10 + k * 9, fy - 52, 4, 40, '#2a2a22');
      c.save(); c.translate(gx + 96, fy - 32); c.rotate(t * 12 * (i ? 1 : 0.9)); c.strokeStyle = '#8a8a76'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.stroke(); for (let k = 0; k < 3; k++) { c.rotate(Math.PI * 2 / 3); line(0, 0, 0, 15, '#8a8a76', 3); } c.restore();
      R(gx + 30, y + 14, 10, fy - 62 - y - 14, '#2e2c26');
      c.fillStyle = 'rgba(120,120,110,.12)'; for (let k = 0; k < 4; k++) { const ph = (t * 0.4 + k * 0.25 + i * 0.1) % 1; ell(gx + 35, y + 30 - ph * 10, 6 + ph * 10, 4); c.fill(); }
      glow(gx + 60, fy - 40, 50, 'rgba(255,200,100,.1)', 0.8 + Math.sin(t * 20) * 0.2);
    }
    // baterías
    const bx = x + 330;
    R(bx, fy - 74, 150, 74, '#262620');
    for (let i = 0; i < 6; i++) { R(bx + 6 + i * 24, fy - 66, 18, 58, '#1a1a16'); const lvl = [0.9, 0.85, 0.8, 0.7, 0.62, 0.4][i]; R(bx + 9 + i * 24, fy - 12 - 50 * lvl, 12, 50 * lvl, lvl < 0.5 ? '#e2a654' : '#6fb3a6'); }
    R(bx + 20, y + 28, 120, 34, '#1a1a16');
    for (let i = 0; i < 3; i++) { c.strokeStyle = '#d8d0b0'; c.lineWidth = 1; c.beginPath(); c.arc(bx + 40 + i * 40, y + 52, 12, Math.PI, 0); c.stroke(); const a = Math.PI + 0.6 + i * 0.5 + Math.sin(t * 1.5 + i) * 0.15; line(bx + 40 + i * 40, y + 52, bx + 40 + i * 40 + Math.cos(a) * 11, y + 52 + Math.sin(a) * 11, i === 2 ? '#d0503f' : '#e2a654', 1.5); }
    if (Math.random() < 0.05 * S.speed) glow(x + 300 + Math.random() * 20, fy - 50, 20, 'rgba(180,220,255,.9)');
  },
  vent(r, t) {
    const { x, y, w, fy } = r;
    c.fillStyle = '#22231f'; ell(x + 80, y + 76, 50, 50); c.fill(); c.strokeStyle = '#5a5a50'; c.lineWidth = 5; ell(x + 80, y + 76, 48, 48); c.stroke();
    c.save(); c.translate(x + 80, y + 76); c.rotate(t * 7); c.fillStyle = '#6a6a5e'; for (let i = 0; i < 5; i++) { c.rotate(Math.PI * 2 / 5); c.beginPath(); c.ellipse(0, -22, 8, 20, 0.4, 0, 7); c.fill(); } c.fillStyle = '#333'; ell(0, 0, 7, 7); c.fill(); c.restore();
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; for (let i = -40; i <= 40; i += 8) line(x + 80 + i, y + 32, x + 80 + i, y + 120, 'rgba(0,0,0,.35)', 1);
    R(x + 150, y + 14, 34, fy - y - 14, '#4a4a42'); for (let i = 0; i < 5; i++) R(x + 152, y + 30 + i * 18, 30, 10, '#3a3a32');
    R(x + 196, y + 30, 28, 70, '#5a564a'); for (let i = 0; i < 7; i++) R(x + 198, y + 34 + i * 9, 24, 4, '#3a382f');
    c.fillStyle = 'rgba(200,200,190,.18)'; for (let i = 0; i < 14; i++) { const ph = (t * 0.8 + i * 0.07) % 1; c.fillRect(x + 130 + ph * 90, y + 40 + (i * 13) % 70, 2, 1); }
  },
  water(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < 2; i++) {
      const tx = x + 16 + i * 70;
      c.fillStyle = '#4a5458'; c.beginPath(); c.roundRect(tx, y + 28, 56, fy - y - 28, 10); c.fill();
      R(tx + 22, y + 40, 10, fy - y - 54, '#1a2226'); const lvl = i ? 0.42 : 0.74; const lh = (fy - y - 54) * lvl; R(tx + 23, fy - 14 - lh + Math.sin(t * 2 + i) * 0.8, 8, lh, '#4aa0d8');
      glow(tx + 27, fy - 30, 30, 'rgba(90,170,255,.18)');
    }
    line(x + 160, y + 40, x + 160, fy, '#3a5a6a', 6); line(x + 72, y + 50, x + 160, y + 50, '#3a5a6a', 6); line(x + 160, y + 80, x + w - 10, y + 80, '#3a5a6a', 6);
    R(x + 176, fy - 40, 46, 40, '#3a4044'); const pist = Math.sin(t * 4) * 6; R(x + 192, fy - 62 + pist, 14, 24, '#7a8084');
    c.fillStyle = '#e2a654'; c.font = '600 8px Barlow'; c.fillText('FILTROS 41%', x + 172, fy - 46);
    const d = (t * 1.4) % 1; c.fillStyle = 'rgba(140,200,255,.8)'; ell(x + 160, y + 92 + d * 30, 1.5, 2.5); c.fill();
  },
  build(r) {
    const { x, y, w, h } = r;
    R(x, y, w, h, '#1d1914');
    c.setLineDash([6, 5]); c.strokeStyle = 'rgba(111,179,166,.55)'; c.lineWidth = 1.5; c.strokeRect(x + 10, y + 10, w - 20, h - 20); c.setLineDash([]);
    for (let i = 0; i < 3; i++) { R(x + 30 + i * 70, y + 20, 4, h - 30, '#4a3a26'); } R(x + 26, y + 60, 160, 4, '#4a3a26');
    c.fillStyle = 'rgba(111,179,166,.9)'; c.font = '600 28px "Barlow Condensed"'; c.textAlign = 'center'; c.fillText('+', x + w / 2, y + h / 2 + 2); c.font = '600 13px "Barlow Condensed"'; c.fillText('Construir', x + w / 2, y + h / 2 + 22); c.textAlign = 'start';
  },
  dig(r, t) {
    const { x, y, w, fy } = r;
    c.fillStyle = '#17130f'; c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w - 60, y); c.lineTo(x + w - 80, y + 40); c.lineTo(x + w - 66, y + 80); c.lineTo(x + w - 90, fy); c.lineTo(x + w, fy); c.fill();
    for (let i = 0; i < 3; i++) { R(x + 20 + i * 60, y + 14, 6, fy - y - 14, '#5a4128'); R(x + 14 + i * 60, y + 14, 18, 5, '#5a4128'); }
    R(x, fy + 4, w, 2, '#5a564a'); R(x + 40, fy - 22, 44, 18, '#4a463c'); c.fillStyle = '#1a1a1a'; ell(x + 48, fy - 2, 4, 4); c.fill(); ell(x + 76, fy - 2, 4, 4); c.fill();
    for (let i = 0; i < 5; i++) { c.fillStyle = '#3a3026'; ell(x + 46 + i * 8, fy - 24, 5, 4); c.fill(); }
    glow(x + 150, y + 30, 50, 'rgba(255,220,150,.4)');
    if (Math.sin(t * 6) > 0.85) { c.fillStyle = 'rgba(200,180,150,.6)'; for (let i = 0; i < 6; i++) c.fillRect(x + w - 92 + Math.random() * 20, fy - 40 + Math.random() * 30, 2, 2); }
  },
  sealed(r, t) {
    const { x, y, w, fy } = r;
    const shake = Math.sin(t * 0.9) > 0.97 ? (Math.random() - 0.5) * 3 : 0;
    R(x, y, w, r.h, '#1a1815');
    R(x + 40 + shake, y + 20, 156, fy - y - 20, '#4a3a2c');
    for (let i = 0; i < 6; i++) R(x + 44 + shake, y + 30 + i * 16, 148, 3, '#3a2c20');
    c.fillStyle = '#8a3a2a'; c.font = '700 52px "Barlow Condensed"'; c.fillText('C', x + 104 + shake, y + 96);
    for (let i = 0; i < 8; i++) R(x + 40 + i * 20, fy - 10, 10, 10, i % 2 ? '#c9a43a' : '#1b1a16');
    c.strokeStyle = 'rgba(20,10,8,.8)'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + 150 + i * 4, y + 40); c.lineTo(x + 140 + i * 5, y + 90); c.stroke(); }
    R(x + 210, y + 22, 10, 6, '#3a1a14');
  }
};

/* ---------- pozo y ascensor ---------- */
function drawShaft(t) {
  const { x, w } = SHAFT, top = GROUND - 16, bot = LVL_Y[4] + LVL_H;
  R(x, top, w, bot - top, '#121210');
  for (let yy = top; yy < bot; yy += 26) { line(x + 3, yy, x + w - 16, yy + 26, 'rgba(70,66,56,.35)', 1); line(x + w - 16, yy, x + 3, yy + 26, 'rgba(70,66,56,.35)', 1); }
  R(x + 2, top, 3, bot - top, '#3a3830'); R(x + w - 19, top, 3, bot - top, '#3a3830');
  R(x + w - 14, top, 2, bot - top, '#4a463c'); R(x + w - 3, top, 2, bot - top, '#4a463c'); for (let yy = top + 4; yy < bot; yy += 8) R(x + w - 14, yy, 13, 1.5, '#4a463c');
  for (let l = 0; l < 5; l++) { R(x, LVL_Y[l] + LVL_H - 2, w, 4, '#3a3830'); c.fillStyle = '#c9a43a'; c.font = '700 10px "Barlow Condensed"'; c.fillText('N' + (l + 1), x + 6, LVL_Y[l] + 14); }
  // ascensor
  const e = S.elev, ty = e.target < 0 ? GROUND - 60 : LVL_Y[e.target] + LVL_H - 50;
  if (Math.abs(e.y - ty) > 0.5) { e.y += Math.sign(ty - e.y) * Math.min(Math.abs(ty - e.y), 46 * S.dt); S.elevMoving = true; }
  else { S.elevMoving = false; e.wait -= S.dt; if (e.wait <= 0) { e.si = (e.si + 1) % e.stops.length; e.target = e.stops[e.si]; e.wait = 3; } }
  line(x + 21, 34, x + 21, e.y, '#5a564a', 1.2);
  const ex = x + 4, ey = e.y;
  R(ex, ey, 36, 48, 'rgba(30,30,26,.9)'); R(ex, ey, 36, 3, '#6a665a'); R(ex, ey + 45, 36, 3, '#6a665a');
  glow(ex + 18, ey + 6, 26, 'rgba(255,210,140,.5)');
  const ch = people.find((p) => p.d.id === 'chema');
  ch.sx = ex + 18; ch.sy = ey + 45;
  BK.drawPerson(c, ch.sx, ch.sy, ch.d.look, { dir: 1, ph: t, pose: 'stand', s: 0.92 });
  R(ex + 24, ey + 34, 10, 10, '#6a6a5a');
  for (let i = 0; i < 5; i++) R(ex + 2 + i * 8, ey + 3, 1, 42, 'rgba(120,116,100,.7)');
}

/* ---------- conductos entre sistemas ---------- */
function drawConduits(t) {
  const off = (t * 30) % 12;
  c.save();
  c.setLineDash([6, 6]);
  for (let l = 0; l < 4; l++) {
    const y = LVL_Y[l] + LVL_H + 3;
    c.lineDashOffset = -off; line(10, y, W - 6, y, l === 1 ? 'rgba(226,166,84,.35)' : 'rgba(226,166,84,.6)', 1.5);
    c.lineDashOffset = off; line(10, y + 6, W - 6, y + 6, 'rgba(90,170,230,.45)', 1.5);
  }
  c.lineDashOffset = off; line(752, GROUND, 752, LVL_Y[4] + LVL_H, 'rgba(226,166,84,.6)', 1.5);
  c.lineDashOffset = -off; line(818, GROUND, 818, LVL_Y[4] + LVL_H, 'rgba(90,170,230,.45)', 1.5);
  c.restore();
  // puertas entre salas
  for (const r of ROOMS) { if (r.type === 'sealed' || r.type === 'build') continue; R(r.x + r.w - 1, r.fy - 34, 4, 34, '#0c0b09'); }
}

/* ---------- supervivientes ---------- */
const people = PEOPLE.map((d, i) => {
  const r = roomById[d.room];
  const p = { d, r, dir: d.dir || (i % 2 ? 1 : -1), ph: i * 1.3, state: 'idle', wait: 2 + (i % 5), x: 0, y: 0 };
  if (r) { p.home = r.x + r.w * d.at; p.x = p.home; p.y = r.fy; }
  return p;
});
const PS = 1.15;
const MARK = { irene: 'story', nadia: 'story', ramiro: 'conflict', diego: 'conflict', oscar: 'love', vale: 'love', aitor: 'med', raul: 'mystery', mateo: 'memory' };
const MCOL = { story: '#e8dcc0', conflict: '#d0503f', love: '#d77a8c', med: '#d0503f', mystery: '#9b88c9', memory: '#9b88c9', arrive: '#e2a654' };

function marker(x, y, k, t) {
  const b = Math.sin(t * 3) * 1.5;
  c.save(); c.translate(x, y + b);
  c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.moveTo(0, -9); c.lineTo(8, 0); c.lineTo(0, 9); c.lineTo(-8, 0); c.fill();
  c.strokeStyle = MCOL[k]; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = MCOL[k]; c.font = '700 10px Barlow'; c.textAlign = 'center';
  const g = { story: '✎', conflict: '!', love: '♥', med: '+', mystery: '?', memory: '◆', arrive: '!' }[k];
  c.fillText(g, 0, 3.5); c.textAlign = 'start';
  c.restore();
  if (k === 'story') glow(x, y + b, 16, 'rgba(255,240,200,.35)', 0.5 + Math.sin(t * 3) * 0.3);
}

function updatePeople(dt) {
  for (const p of people) {
    const { d, r } = p;
    p.ph += dt * (p.state === 'walk' ? 7 : 3);
    if (!r || ['guard', 'elevator'].includes(d.act)) continue;
    if (d.act === 'work' || d.act === 'walk' || d.act === 'dog') {
      if (p.state === 'walk') {
        const dx = p.tx - p.x; p.dir = Math.sign(dx) || p.dir;
        p.x += Math.sign(dx) * Math.min(Math.abs(dx), (d.act === 'dog' ? 26 : 16) * dt);
        if (Math.abs(dx) < 0.5) { p.state = 'idle'; p.wait = p.back ? 10 + Math.random() * 14 : 2 + Math.random() * 3; if (p.back) p.dir = d.act === 'dog' ? -1 : (p.home > r.x + r.w / 2 ? 1 : -1); }
      } else {
        p.wait -= dt;
        if (p.wait <= 0) {
          p.state = 'walk';
          if (!p.back) { p.tx = p.home; p.back = true; }
          else { p.tx = r.x + 24 + Math.random() * (r.w - 48); p.back = false; }
        }
      }
    }
  }
}
function poseOf(p) {
  const a = p.d.act;
  if (p.state === 'walk') return 'walk';
  if (a === 'work') return p.back ? 'work' : 'stand';
  if (a === 'talk') return 'talk';
  if (a === 'sit') return 'sit';
  if (a === 'sleep' || a === 'patient') return 'lie';
  return 'stand';
}
function drawPeople(t) {
  for (const p of people) {
    const { d } = p;
    if (!p.r || d.act === 'guard' || d.act === 'elevator') continue;
    if (d.act === 'dog') { BK.drawDog(c, p.x, p.y, p.dir, p.ph, p.state !== 'walk'); p.sx = p.x; p.sy = p.y; continue; }
    const pose = poseOf(p);
    let x = p.x, y = p.y;
    if (d.act === 'sleep') { x = p.r.x + 62; y = p.r.fy - 32; }
    if (d.act === 'patient') { x = p.r.x + 50; y = p.r.fy - 26; }
    if (d.act === 'sit' && d.id === 'mateo') { x = p.r.x + 122; }
    if (d.act === 'sit' && d.id === 'elena') { R(p.r.x + 148, p.r.fy - 20, 18, 20, '#3a2e22'); }
    p.sx = x; p.sy = y;
    BK.drawPerson(c, x, y, d.look, { dir: d.act === 'sit' && d.id === 'mateo' ? -1 : p.dir, ph: p.ph, pose, sleep: true, s: PS });
    if (d.act === 'sleep') { c.fillStyle = 'rgba(220,220,240,.6)'; c.font = '600 10px Barlow'; for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3) % 1; c.globalAlpha = 1 - ph; c.fillText('z', x - 30 + ph * 10 + i * 3, y - 12 - ph * 22); } c.globalAlpha = 1; }
  }
}
function headTop(p) { if (p.d.act === 'sleep' || p.d.act === 'patient') return p.sy - 24; if (p.d.act === 'elevator') return p.sy - 50; if (p.d.act === 'guard') return p.sy - 50; if (p.d.act === 'dog') return p.sy - 26; return p.sy - 58; }
function drawOverheads(t) {
  for (const p of people) {
    if (p.sx == null) continue;
    const k = MARK[p.d.id], top = headTop(p);
    if (k) marker(p.sx, top, k, t + p.ph * 0.1);
    if (S.sel === p.d.id || S.hover === p) {
      c.strokeStyle = S.sel === p.d.id ? '#6fb3a6' : 'rgba(221,214,198,.7)'; c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(p.sx, p.sy + 1, 13, 4, 0, 0, Math.PI * 2); c.stroke();
      const nm = p.d.name;
      c.font = '600 12px "Barlow Condensed"'; const tw = c.measureText(nm).width;
      const ny = k ? top - 14 : top + 2;
      c.fillStyle = 'rgba(8,8,7,.8)'; c.beginPath(); c.roundRect(p.sx - tw / 2 - 5, ny - 12, tw + 10, 16, 2); c.fill();
      c.fillStyle = S.sel === p.d.id ? '#9fe0d3' : '#e8e0cc'; c.fillText(nm, p.sx - tw / 2, ny);
    }
  }
}

/* ---------- conversaciones ---------- */
const talk = {};
function drawBubbles(t) {
  for (const [room, lines] of Object.entries(BK.CHATTER)) {
    const st = talk[room] || (talk[room] = { i: Math.floor(Math.random() * lines.length), until: 0.5 + Math.random() * 3, show: false });
    st.until -= S.dt;
    if (st.until <= 0) { st.show = !st.show; if (st.show) st.i = (st.i + 1) % lines.length; st.until = st.show ? 3.6 : 1.4 + Math.random() * 2.5; }
    if (!st.show) continue;
    const [who, txt] = lines[st.i];
    const p = people.find((q) => q.d.id === who);
    if (!p || p.sx == null) continue;
    bubble(p.sx, headTop(p) - (MARK[who] ? 12 : 0) - (S.sel === who ? 16 : 0), txt, room === 'armeria');
  }
}
function bubble(x, y, txt, angry) {
  c.font = '500 11.5px Barlow, sans-serif';
  const words = txt.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (c.measureText(n).width > 150 && cur) { lines.push(cur); cur = w; } else cur = n; }
  lines.push(cur);
  const tw = Math.max(...lines.map((l) => c.measureText(l).width)), bw = tw + 14, bh = lines.length * 14 + 8;
  let bx = Math.min(Math.max(x - bw / 2, 6), W - bw - 6), by = y - bh - 6;
  c.fillStyle = angry ? '#f0d6cc' : '#e8e1cf'; c.strokeStyle = angry ? '#b0402f' : 'rgba(0,0,0,.6)'; c.lineWidth = 1;
  c.beginPath(); c.roundRect(bx, by, bw, bh, 4); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 4, by + bh - 0.5); c.lineTo(x, by + bh + 6); c.lineTo(x + 4, by + bh - 0.5); c.fill();
  c.fillStyle = '#1e1a14'; lines.forEach((l, i) => c.fillText(l, bx + 7, by + 15 + i * 14));
}

/* ---------- partículas ambientales ---------- */
const dust = Array.from({ length: 70 }, () => [Math.random() * W, GROUND + Math.random() * (H - GROUND), Math.random() * 0.6 + 0.2]);

/* ---------- bucle principal ---------- */
let last = performance.now(), clockAcc = 0;
function loop(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now;
  const mult = [0, 1, 2, 3.5][S.speed];
  S.dt = rdt * mult; S.t += S.dt;
  clockAcc += S.dt;
  if (clockAcc >= 2) { clockAcc -= 2; S.min++; if (S.min >= 1440) { S.min = 0; S.day++; } $('#time').textContent = `${String(Math.floor(S.min / 60)).padStart(2, '0')}:${String(S.min % 60).padStart(2, '0')}`; $('#day').textContent = `Día ${S.day}`; }
  if (S.arrival === 'pending' && S.timer > 0) { S.timer -= S.dt * 0.5; const tm = $('#atimer'); if (tm) tm.textContent = fmtT(S.timer); }
  updatePeople(S.dt);
  render(S.t);
  requestAnimationFrame(loop);
}
const fmtT = (s) => s <= 0 ? '¡Ya están aquí!' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function render(t) {
  c.setTransform(S.k, 0, 0, S.k, 0, 0);
  c.drawImage(rock, 0, 0, W, H);
  drawSurface(t);
  for (const r of ROOMS) { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); shell(r, t); PROPS[r.type](r, t); c.restore(); }
  drawConduits(t);
  drawShaft(t);
  if (S.quarantine) { const r = roomById.esclusa; BK.ARRIVAL.group.forEach((g, i) => BK.drawPerson(c, r.x + 192 + i * 10, r.fy, g.look, { dir: -1, ph: t + i, pose: i === 2 ? 'sit' : 'stand', s: g.kid ? 0.68 : 0.95 })); }
  drawPeople(t);
  for (const r of ROOMS) lighting(r, t);
  for (const r of ROOMS) { frame(r); plate(r); }
  // polvo en suspensión
  c.fillStyle = 'rgba(220,210,180,.25)';
  for (const d of dust) { d[0] = (d[0] + d[2] * S.dt * 6) % W; c.fillRect(d[0], d[1] + Math.sin(t + d[0]) * 3, 1.2, 1.2); }
  drawOverheads(t);
  drawBubbles(t);
  // viñeta global
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.05);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  R(0, 0, W, H, v);
}

/* ---------- entrada ---------- */
function toWorld(e) { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; }
function personAt(x, y) {
  let best = null, bd = 1e9;
  for (const p of people) {
    if (p.sx == null) continue;
    const lie = p.d.act === 'sleep' || p.d.act === 'patient';
    const inside = lie ? Math.abs(x - p.sx) < 24 && y > p.sy - 14 && y < p.sy + 6 : Math.abs(x - p.sx) < 12 && y > p.sy - 52 && y < p.sy + 4;
    if (inside) { const d = Math.abs(x - p.sx); if (d < bd) { bd = d; best = p; } }
  }
  return best;
}
const roomAt = (x, y) => ROOMS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) || null;
const tip = $('#tip');
cv.addEventListener('mousemove', (e) => {
  const [x, y] = toWorld(e);
  S.hover = personAt(x, y); S.hoverRoom = S.hover ? null : roomAt(x, y);
  cv.style.cursor = S.hover || S.hoverRoom ? 'pointer' : 'default';
  const sb = stage.getBoundingClientRect(), sx = (e.clientX - sb.left) / S.scale, sy = (e.clientY - sb.top) / S.scale;
  let html = '';
  if (S.hover) { const d = S.hover.d; html = `<h4>${esc(d.name)} ${esc(d.surname || '')}</h4>${esc(d.job)} · ${esc(d.role)}<div class="m">${esc(d.status || '')}${d.psych ? ' · ' + esc(d.psych) : ''}<br>Clic: seleccionar · Doble clic: abrir archivo</div>`; }
  else if (S.hoverRoom) { const r = S.hoverRoom; const n = people.filter((p) => p.d.room === r.id).map((p) => p.d.name); html = `<h4>${esc(r.name)}</h4>${esc(r.desc)}<div class="m">${r.power < 0 ? 'Produce ' + (-r.power) + ' kW' : 'Consumo ' + r.power + ' kW'} · Puestos ${r.staff}${n.length ? '<br>Ahora: ' + n.map(esc).join(', ') : ''}</div>`; }
  if (html) { tip.innerHTML = html; tip.hidden = false; tip.style.left = Math.min(sx + 16, 1560 - 300) + 'px'; tip.style.top = Math.min(sy + 14, 1000 - tip.offsetHeight) + 'px'; } else tip.hidden = true;
});
cv.addEventListener('mouseleave', () => { tip.hidden = true; S.hover = null; S.hoverRoom = null; });
cv.addEventListener('click', (e) => { const [x, y] = toWorld(e); const p = personAt(x, y); if (p) { S.sel = p.d.id; buildQuick(); } });
cv.addEventListener('dblclick', (e) => { const [x, y] = toWorld(e); const p = personAt(x, y); if (p) openArchive(p.d.id); });

/* ===================== INTERFAZ ===================== */
const byId = Object.fromEntries(PEOPLE.map((p) => [p.id, p]));
const FALLEN = { id: 'sergio', name: 'Sergio', surname: 'Leal Duarte', age: 49, gender: 'Hombre', nat: 'Portuguesa-española', origin: 'Badajoz, España', job: 'Técnico de ascensores', role: 'Fallecido · día 410', importance: 'Recurrente', dead: true,
  look: { skin: '#d4a684', hair: '#4a4a4a', hs: 'short', shirt: '#4a4a40', pants: '#2a2a2a', acc: ['moustache'] }, psych: '—', status: 'Fallecido', skills: { combate: 3, inteligencia: 6, liderazgo: 4, medicina: 1, ingenieria: 8, negociacion: 5, exploracion: 3, investigacion: 3 },
  chapters: [{ t: 'I · El hombre del ascensor', open: true, text: 'Reparó el ascensor del refugio con piezas de tres edificios distintos. Silbaba fados mientras subía y bajaba.' }, { t: 'II · La caída', open: true, text: 'Murió el día 410 al ceder un cable durante una reparación. Chema estaba a su lado. Desde entonces, Chema hace todos los viajes del ascensor.' }, { t: 'III · La carta', open: false, hint: 'Su taquilla del Dormitorio A sigue cerrada. ¿Quién tiene la llave?' }],
  memories: [{ n: 'Dibujo de Mateo', d: '«El hombre del ascensor». Sonríe.', found: true }], missions: [{ n: 'Entregar la carta de Sergio', s: 'Inconclusa' }], timeline: [{ d: 'Refugio · día 55', t: 'Llega al refugio.' }, { d: 'Refugio · día 410', t: 'Muere en el pozo del ascensor.' }, { d: 'Refugio · día 413, 08:00', t: 'Funeral programado.' }],
  relations: [{ id: 'chema', type: 'Mejor amigo', v: 85, note: 'Chema no ha vuelto a dormir en el Dormitorio A.' }, { id: 'mateo', type: 'Afecto', v: 60, note: '' }] };

function genericOf(d) {
  if (d.chapters && d.needs) return d;
  const g = rng(hash(d.id));
  const ella = d.gender === 'Mujer';
  const need = () => Math.round(30 + g() * 60);
  return Object.assign({
    needs: { hambre: need(), sed: need(), sueno: need(), higiene: need(), salud: d.id === 'aitor' ? 34 : need(), estres: need(), moral: need(), social: need(), privacidad: need(), seguridad: need(), pertenencia: need() },
    chapters: [
      { t: 'I · Primeras impresiones', open: true, text: `Antes del colapso: ${d.job.toLowerCase()} en ${d.origin}. Hoy, en el refugio: ${d.role.toLowerCase()}. Aún no has hablado con ${ella ? 'ella' : 'él'} a solas.` },
      { t: 'II · Lo que no cuenta', open: false, hint: 'Conversación privada en la Sala de reuniones.' },
      { t: 'III · Misión personal', open: false, hint: `Requiere que ${d.name} confíe en el director (>50).` }
    ],
    memories: [], missions: [], timeline: [], relations: []
  }, d);
}

function buildTop() {
  $('#res').innerHTML = BK.RES.map((r) => `<div class="r${r.warn ? ' warn' : ''}${r.bad ? ' bad' : ''}" title="${esc(r.label)}">${BK.icon(r.icon, r.bad ? '#d0503f' : '#c9c1ae')}<div><div class="l">${esc(r.label)}</div><div class="v">${esc(r.val)}</div><div class="s">${esc(r.sub)}</div></div></div>`).join('');
  const sp = [['Pausa', '<rect x="5" y="4" width="4" height="16"/><rect x="15" y="4" width="4" height="16"/>'], ['Normal', '<path d="M6 4l14 8-14 8z"/>'], ['Rápido', '<path d="M2 5l10 7-10 7zM12 5l10 7-10 7z"/>'], ['Muy rápido', '<path d="M1 5l7 7-7 7zM8 5l7 7-7 7zM15 5l7 7-7 7z"/>']];
  $('#speed').innerHTML = sp.map(([l, p], i) => `<button data-s="${i}" class="${i === S.speed ? 'on' : ''}" aria-label="${l}" title="${l} (${i === 0 ? 'Espacio' : i})"><svg viewBox="0 0 24 24">${p}</svg></button>`).join('');
  $('#speed').onclick = (e) => { const b = e.target.closest('button'); if (b) setSpeed(+b.dataset.s); };
}
function setSpeed(s) { S.speed = s; document.querySelectorAll('#speed button').forEach((b) => b.classList.toggle('on', +b.dataset.s === s)); }

function bar(label, v, invert) { const bad = invert ? v > 65 : v < 35, mid = invert ? v > 45 : v < 55; return `<div class="bar ${bad ? 'hi' : mid ? 'mid' : ''}">${label}<div><i style="width:${v}%"></i></div></div>`; }
function buildQuick() {
  const d = genericOf(byId[S.sel]);
  const n = d.needs;
  const notes = { irene: '«Planta 4» — Irene se ha quedado mirando la misión de San Lázaro más de un minuto.', nadia: 'K-7 solo reacciona ante ella. Nadie más lo sabe.', ramiro: 'Lleva la llave del arsenal colgada del cuello.', diego: 'El taller está parado mientras discute.', mateo: 'Su cuaderno tiene una página nueva: Sergio Leal.', aitor: 'La fiebre no baja. Quedan 18 dosis.', raul: 'Dice que los golpes de la Sección C siguen un ritmo.' };
  $('#quick').innerHTML = `<h2>Archivo de supervivientes <span class="cnt">23</span></h2>
  <div class="qhead"><canvas id="qp"></canvas><div><div class="qname">${esc(d.name)} ${esc(d.surname)}</div>
  <div class="qsub">${d.age} años · ${esc(d.job)}</div><div class="qsub">${esc(d.role)} · ${esc(d.status || '')}</div>
  <span class="badge ${d.importance === 'Protagonista' ? 'p' : ''}">${esc(d.importance || 'Habitante')}</span></div></div>
  <div class="qbars">${bar('Salud', n.salud)}${bar('Estrés', n.estres, true)}${bar('Moral', n.moral)}${bar('Sueño', n.sueno)}</div>
  ${notes[d.id] ? `<div class="qnote">${esc(notes[d.id])}</div>` : ''}
  <div class="row"><button class="btn pri" style="flex:1" id="openA">Abrir archivo</button><button class="btn" id="talkB">Hablar en privado</button></div>`;
  BK.portrait($('#qp'), d.look, { tired: d.id === 'irene', dog: d.id === 'tizon', hurt: d.id === 'aitor' });
  $('#openA').onclick = () => openArchive(d.id);
  $('#talkB').onclick = () => flash(`Conversación privada con ${d.name} programada para las 23:00 en la Sala de reuniones.`);
}

function buildEvents() {
  $('#events').innerHTML = BK.EVENTS.map((e, i) => `<li class="${e.c}${e.isNew ? ' new' : ''}"><span class="h">${e.h}</span><span>${e.t}${e.tag ? `<br><span class="tg">${esc(e.tag)}</span>` : ''}</span></li>`).join('');
  $('#feed .cnt').textContent = BK.EVENTS.length;
  BK.EVENTS.forEach((e) => (e.isNew = false));
}
function pushEvent(c2, t, tag) { BK.EVENTS.unshift({ h: $('#time').textContent, c: c2, t, tag, isNew: true }); BK.EVENTS.length = Math.min(BK.EVENTS.length, 12); buildEvents(); }

function buildMission() {
  const m = BK.MISSION;
  $('#mission').innerHTML = `<div class="mk"><span>${esc(m.kind)} · disponible</span><span>${esc(m.dist)}</span></div>
  <div class="mt">${esc(m.title)}</div><div class="mr">${esc(m.region)}</div>
  <div class="mmap"><canvas id="mm"></canvas></div>
  <div class="risk">Riesgo ${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= m.riskN ? 'on' : ''}"></i>`).join('')} <span style="margin-left:6px;color:#d0503f">${esc(m.risk)}</span><span style="margin-left:auto">Jefe: «La Madre»</span></div>
  <div class="who">Recomendados ${m.recommended.map((id) => `<canvas data-p="${id}" title="${esc(byId[id].name)}"></canvas>`).join('')}</div>
  <button class="btn pri wide" id="prep">${S.mission === 'sent' ? 'Equipo en preparación · salida 05:00' : 'Preparar expedición'}</button>`;
  BK.drawMap($('#mm'), [-1.7, 0.9, 40.55, 41.95], false);
  document.querySelectorAll('#mission canvas[data-p]').forEach((cv2) => BK.portrait(cv2, byId[cv2.dataset.p].look));
  $('#prep').onclick = openMission;
}

const NAV = [['Refugio', 'bunker'], ['Supervivientes', 'file'], ['Construcción', 'hammer'], ['Misiones', 'flag', 2], ['Mapa mundial', 'globe'], ['Investigación', 'flask'], ['Inventario', 'box'], ['Relaciones', 'link', 1], ['Acontecimientos', 'bell', 3]];
function buildNav() {
  $('#nav').innerHTML = NAV.map(([n, ic, dot], i) => `${i === 1 || i === 5 ? '<span class="sep"></span>' : ''}<button data-i="${i}" class="${i === 0 ? 'on' : ''}">${BK.icon(ic)}<span>${n}</span><span class="k">${i + 1 === 10 ? 0 : i === 0 ? 'R' : 'F' + i}</span>${dot ? `<span class="dot">${dot}</span>` : ''}</button>`).join('');
  $('#nav').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i;
    document.querySelectorAll('#nav button').forEach((x) => x.classList.toggle('on', x === b));
    if (i === 0) closeModal();
    else if (i === 1) openArchive(S.sel);
    else if (i === 3 || i === 4) openMission();
    else if (i === 7) openArchive(S.sel, 'rel');
    else if (i === 8) { closeModal(); $('#feed').scrollIntoView(); flash('Registro completo de acontecimientos en el panel derecho.'); }
    else flash(`${NAV[i][0]}: panel previsto para el prototipo 0.2.`);
  };
}

function buildToast() {
  const A = BK.ARRIVAL, el = $('#arrival');
  if (S.arrival === 'resolved') { el.className = 'toast done'; el.innerHTML = `<div class="tk"><span>Llegada resuelta</span></div><h3>${esc(S.arrivalText)}</h3><p>${esc(S.arrivalCons)}</p><div class="row"><button class="btn" id="tclose">Cerrar</button></div>`; $('#tclose').onclick = () => (el.hidden = true); return; }
  el.className = 'toast';
  el.innerHTML = `<div class="tk"><span>Nueva llegada · puerta norte</span><span>Infectados a <b class="tm" id="atimer">${fmtT(S.timer)}</b></span></div>
  <h3>${esc(A.title)}: 4 personas</h3><p>${esc(A.lead)}</p>
  <div class="foot"><div class="faces">${A.group.map((g, i) => `<canvas data-g="${i}" class="${g.hurt ? 'hurt' : ''}" title="${esc(g.n)} — ${esc(g.d)}"></canvas>`).join('')}</div>
  <div class="row"><button class="btn pri" id="aEval">Evaluar</button><button class="btn" id="aOk">Abrir</button><button class="btn red" id="aNo">Rechazar</button></div></div>`;
  el.querySelectorAll('canvas[data-g]').forEach((cv2) => { const g = A.group[+cv2.dataset.g]; BK.portrait(cv2, g.look, { hurt: g.hurt }); });
  $('#aEval').onclick = openArrival; $('#aOk').onclick = () => resolveArrival('accept'); $('#aNo').onclick = () => resolveArrival('reject');
}

/* ---------- Modales ---------- */
const modal = $('#modal'), win = $('#win');
function openModal(html, cls = '') { win.className = 'win ' + cls; win.innerHTML = html; modal.hidden = false; win.querySelector('.x').onclick = closeModal; }
function closeModal() { modal.hidden = true; document.querySelectorAll('#nav button').forEach((x, i) => x.classList.toggle('on', i === 0)); }
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

const NEEDS = [['hambre', 'Hambre'], ['sed', 'Sed'], ['sueno', 'Sueño'], ['higiene', 'Higiene'], ['salud', 'Salud'], ['estres', 'Estrés'], ['moral', 'Moral'], ['social', 'Relaciones'], ['privacidad', 'Privacidad'], ['seguridad', 'Seguridad'], ['pertenencia', 'Pertenencia']];
const SK = [['combate', 'Combate'], ['inteligencia', 'Inteligencia'], ['liderazgo', 'Liderazgo'], ['medicina', 'Medicina'], ['ingenieria', 'Ingeniería'], ['negociacion', 'Negociación'], ['exploracion', 'Exploración'], ['investigacion', 'Investigación']];

function openArchive(id, tab = 'hist') {
  const all = [...PEOPLE, FALLEN];
  const d = genericOf(all.find((p) => p.id === id) || PEOPLE[0]);
  const list = all.map((p) => `<button class="pp ${p.id === d.id ? 'on' : ''}" data-id="${p.id}"><canvas data-p="${p.id}"></canvas><span><span class="n">${esc(p.name)}${p.dead ? ' †' : ''}</span><br><span class="j">${esc(p.role)}</span></span><i class="mk2 ${{ story: '', conflict: 'red', love: 'rose', med: 'red', mystery: 'vio', memory: 'vio' }[MARK[p.id]] ?? 'none'}"></i></button>`).join('')
    + BK.AWAY.map((a) => `<div class="pp" style="opacity:.55"><span></span><span><span class="n">${esc(a.name)}</span><br><span class="j">${esc(a.where)} · vuelve en ${esc(a.eta)}</span></span></div>`).join('');
  const unk = '<span class="locked">Por descubrir</span>';
  const f = (v) => (v ? esc(v) : unk);
  const kv = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const isProt = !!d.appearance;
  const html = `<div class="wh">${BK.icon('file', '#9b9586')}<h2>Archivo de supervivientes</h2><span class="sub">23 habitantes · 2 en expedición · 1 fallecido reciente</span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb arch">
    <div class="list"><div class="flt"><span class="on">Todos</span><span>Protagonistas</span><span>Heridos</span><span>En riesgo</span><span>Con historia nueva</span></div>${list}</div>
    <div class="prof">
      <div class="ph"><canvas id="bigp"></canvas><div><div class="nm">${esc(d.name)} ${esc(d.surname)}</div>
        <div class="meta"><b>${d.age}</b> años · ${esc(d.gender)} · ${esc(d.nat)}<br>${esc(d.origin)}<br>Antes: <b>${esc(d.job)}</b><br>Ahora: <b>${esc(d.role)}</b><br>Llegada: ${esc(d.arrived || 'Día ' + (100 + hash(d.id) % 300))}</div>
        <span class="badge ${d.importance === 'Protagonista' ? 'p' : ''}">${esc(d.importance || 'Habitante')}</span> <span class="badge" style="color:#c9c1ae">${esc(d.psych)}</span></div></div>
      <div class="blk"><h3>Identidad</h3>${kv([['Apariencia', f(d.appearance)], ['Vestimenta', f(d.clothes)], ['Voz', f(d.voice)]])}</div>
      <div class="blk"><h3>Personalidad y psicología</h3>${d.traits ? `<div class="chips" style="margin-bottom:8px">${d.traits.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
        ${kv([['Fortalezas', f(d.strengths)], ['Debilidades', f(d.weaknesses)], ['Miedos', f(d.fears)], ['Fobia', f(d.phobia)], ['Valores', f(d.values)], ['Creencias', f(d.beliefs)], ['Aspiración', f(d.aspiration)], ['Conflicto', f(d.conflict)], ['Bajo presión', f(d.extreme)], ['Secreto', isProt ? '<span class="locked">██████ ███ ████ — descubre más capítulos</span>' : unk]])}</div>
      <div class="blk"><h3>Capacidades</h3><div class="skills">${SK.map(([k, l]) => `<div class="sk">${l}<b>${d.skills[k]}</b><div>${Array.from({ length: 10 }, (_, i) => `<i class="${i < d.skills[k] ? 'on' : ''}"></i>`).join('')}</div></div>`).join('')}</div></div>
      <div class="blk"><h3>Estado físico y psicológico</h3><div class="needs">${NEEDS.map(([k, l]) => bar(l, d.needs[k], k === 'estres')).join('')}</div></div>
    </div>
    <div class="story">
      <div class="tabs">${[['hist', 'Historia', d.chapters.length], ['mem', 'Recuerdos', d.memories.length], ['rel', 'Relaciones', d.relations.length], ['mis', 'Misiones personales', d.missions.length], ['vida', 'Acontecimientos de su vida', d.timeline.length]].map(([k, l, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${l} <i>${n}</i></button>`).join('')}</div>
      <div class="tb" id="tb"></div>
    </div>
  </div>`;
  openModal(html);
  BK.portrait($('#bigp'), d.look, { tired: d.id === 'irene', dog: d.id === 'tizon', hurt: d.id === 'aitor', dead: d.dead });
  win.querySelectorAll('canvas[data-p]').forEach((x) => { const p = all.find((q) => q.id === x.dataset.p); BK.portrait(x, p.look, { dog: p.id === 'tizon', dead: p.dead }); });
  win.querySelectorAll('.pp[data-id]').forEach((b) => (b.onclick = () => openArchive(b.dataset.id, tab)));
  const tabs = win.querySelectorAll('.tabs button');
  tabs.forEach((b) => (b.onclick = () => { tabs.forEach((x) => x.classList.toggle('on', x === b)); fillTab(d, b.dataset.t); }));
  fillTab(d, tab);
  document.querySelectorAll('#nav button').forEach((x, i) => x.classList.toggle('on', i === (tab === 'rel' ? 7 : 1)));
}
function fillTab(d, k) {
  const tb = $('#tb');
  if (k === 'hist') {
    const open = d.chapters.filter((c2) => c2.open).length;
    tb.innerHTML = `<div style="color:#9b9586;font-size:13px;margin-bottom:12px">${open} de ${d.chapters.length} capítulos descubiertos. La historia avanza con conversaciones, objetos, misiones y decisiones.</div>` +
      d.chapters.map((ch, i) => ch.open ? `<div class="ch"><h4>${esc(ch.t)}</h4><p>${esc(ch.text)}</p>${i === open - 1 && d.id === 'irene' ? '<span class="stamp">NUEVO</span>' : ''}</div>` : `<div class="ch lk"><h4>${esc(ch.t)}</h4>${esc(ch.hint)}</div>`).join('');
  } else if (k === 'mem') {
    tb.innerHTML = d.memories.length ? `<div class="mem">${d.memories.map((m) => `<div class="${m.found ? '' : 'no'}"><h5>${m.found ? esc(m.n) : 'Objeto sin descubrir'}</h5>${m.found ? esc(m.d) : 'Puede aparecer en una expedición, en su taquilla o en una confesión.'}</div>`).join('')}</div>` : '<p class="empty">Ningún recuerdo descubierto todavía. Revisa sus objetos personales o habla con quienes le conocen.</p>';
  } else if (k === 'rel') {
    const all = [...PEOPLE, FALLEN];
    tb.innerHTML = d.relations.length ? d.relations.map((r) => { const o = all.find((p) => p.id === r.id); const v = r.v; return `<div class="rel"><canvas data-r="${r.id}"></canvas><div><div class="rt">${esc(o.name)} ${esc(o.surname)} · <span style="color:${v < 0 ? '#d0503f' : '#6fb3a6'}">${esc(r.type)}</span></div><div class="rn">${esc(r.note || '')}</div></div><div class="meter"><i style="${v < 0 ? `right:50%;width:${-v / 2}%;background:#d0503f` : `left:50%;width:${v / 2}%;background:#6fb3a6`}"></i></div></div>`; }).join('') : '<p class="empty">Sus vínculos aún no son visibles. Obsérvale en el comedor y en las asambleas.</p>';
    tb.querySelectorAll('canvas[data-r]').forEach((x) => { const p = all.find((q) => q.id === x.dataset.r); BK.portrait(x, p.look); });
  } else if (k === 'mis') {
    tb.innerHTML = d.missions.length ? d.missions.map((m) => `<div class="ms"><b>${esc(m.n)}</b><span class="${m.s === 'Disponible' ? 'av' : ''}">${esc(m.s)}</span></div>`).join('') : '<p class="empty">Sin misiones personales desbloqueadas.</p>';
  } else {
    tb.innerHTML = d.timeline.length ? `<div class="tl">${d.timeline.map((e) => `<div><b>${esc(e.d)}</b>${esc(e.t)}</div>`).join('')}</div>` : '<p class="empty">Su línea de vida se irá completando a medida que le conozcas.</p>';
  }
}

function openArrival() {
  const A = BK.ARRIVAL, inv = S.arrival === 'investigating';
  const html = `<div class="wh">${BK.icon('people', '#e2a654')}<h2>${esc(A.title)}</h2><span class="sub">Infectados a ${fmtT(S.timer)} de la puerta</span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb arr"><div>
    ${A.group.map((g, i) => `<div class="pc"><canvas data-g="${i}"></canvas><div><b>${esc(g.n)}</b>${esc(g.d)}</div></div>`).join('')}
  </div><div>
    <h3 style="font:600 14px 'Barlow Condensed';color:#6d685d;margin:0 0 8px">Lo que sabes</h3>
    <ul class="intel">${A.intel.map((x) => `<li>${esc(x)}</li>`).join('')}${inv ? '<li>Ramiro: «El chico lleva la mochila de un soldado de la Brigada. No es suya».</li><li>Marta admite que Bilal no es su hermano: «Nos salvó en Caspe. Le dispararon por ello».</li>' : '<li class="lk">¿Quién disparó a Bilal? — requiere investigar</li><li class="lk">¿Qué hay en la mochila militar? — requiere investigar</li>'}</ul>
    <h3 style="font:600 14px 'Barlow Condensed';color:#6d685d;margin:16px 0 8px">Decisión del director</h3>
    <div class="opt">
      <button data-a="accept"><b>Aceptar a los cuatro</b><span>+4 habitantes. Irene atiende a Bilal (−2 medicamentos). Riesgo desconocido.</span></button>
      ${inv ? '' : '<button data-a="investigate"><b>Investigar antes de decidir</b><span>Ramiro los interroga a través de la reja. Bilal pierde sangre mientras tanto.</span></button>'}
      <button data-a="quarantine"><b>Condicionar: cuarentena de 48 h en la esclusa</b><span>Entran, pero aislados. Diego tiene fobia a esa celda: no le pidas que los vigile.</span></button>
      <button data-a="split"><b>Aceptar solo a Marta y Noa</b><span>Lars tendrá que cerrar la puerta delante de los otros dos.</span></button>
      <button data-a="reject" class="danger"><b>Rechazar y cerrar la puerta</b><span>La comunidad lo recordará. Amara conoce la voz de Marta.</span></button>
    </div>
  </div></div>`;
  openModal(html, 'small');
  win.querySelectorAll('canvas[data-g]').forEach((x) => { const g = A.group[+x.dataset.g]; BK.portrait(x, g.look, { hurt: g.hurt }); });
  win.querySelectorAll('.opt button').forEach((b) => (b.onclick = () => resolveArrival(b.dataset.a)));
}
function resolveArrival(a) {
  const R2 = {
    accept: ['Has abierto la puerta a los cuatro', 'Irene se lleva a Bilal a la enfermería. Ramiro protesta en la asamblea.', 'arrive', '<b>Marta, Noa, Bilal</b> y el chico entran al refugio. Ramiro no está de acuerdo.'],
    quarantine: ['Cuarentena de 48 h en la esclusa', 'Los cuatro esperan en la celda de observación. Noa canta para no tener miedo.', 'arrive', 'Los recién llegados entran en <b>cuarentena</b> en la esclusa.'],
    split: ['Solo Marta y Noa', 'Marta no deja de gritar el nombre de Bilal desde la esclusa. Lars no ha bajado de la torre.', 'grief', 'Has separado al grupo. <b>Lars</b> cierra la puerta a Bilal y al chico. Moral −6.'],
    reject: ['Puerta cerrada', 'Amara apaga la banda 7. Nadie habla en la cena.', 'grief', 'Has rechazado a los cuatro. <b>Amara</b> deja de hablarte. Moral −9.']
  };
  if (a === 'investigate') { S.arrival = 'investigating'; pushEvent('story', '<b>Ramiro</b> interroga al grupo a través de la reja de la puerta norte.', 'Investigación en curso'); openArrival(); return; }
  const [title, cons, cls, ev] = R2[a];
  S.arrival = 'resolved'; S.arrivalText = title; S.arrivalCons = cons; S.quarantine = a === 'quarantine';
  pushEvent(cls, ev, a === 'accept' ? 'Nuevas historias: 4' : a === 'quarantine' ? 'Decisión condicionada' : 'Consecuencia permanente');
  closeModal(); buildToast();
}

function openMission() {
  const m = BK.MISSION;
  const cands = PEOPLE.filter((p) => !['tizon', 'aitor', 'elena', 'guard', 'chema', 'samira'].includes(p.id));
  const sel = new Set(S.team || m.recommended.slice(0, 3));
  const eq = S.eq || { armas: true, cuerpo: true, med: 4, rac: 6, mun: 120, radio: true };
  let ap = S.ap ?? 0;
  const html = `<div class="wh">${BK.icon('flag', '#e2a654')}<h2>${esc(m.title)}</h2><span class="sub">${esc(m.kind)} · ${esc(m.region)} · ${esc(m.dist)}</span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb exp"><div>
    <h3>Mapa mundial · Península ibérica</h3><div class="bigmap"><canvas id="bm"></canvas></div>
    <p style="font-size:14px;color:#cfc8b6;margin:12px 0 6px">${esc(m.desc)}</p>
    <div class="chips" style="margin:8px 0">${m.threats.map((x) => `<span style="border-color:#5a2a24;color:#e0a090">${esc(x)}</span>`).join('')}</div>
    <div class="chips">${m.rewards.map((x) => `<span style="border-color:#2f5d56;color:#9fe0d3">${esc(x)}</span>`).join('')}</div>
    <h3>Jefe conocido</h3>
    <div style="display:grid;grid-template-columns:70px 1fr;gap:12px;align-items:center;background:#1c1513;border:1px solid #4a2a24;padding:10px"><canvas id="boss" style="width:70px;height:82px"></canvas><div style="font-size:13.5px;color:#cfc8b6"><b style="font:600 18px 'Barlow Condensed';display:block">«La Madre» — paciente 0417</b>Una mujer de dos metros y medio que arrastra camillas soldadas a su espalda. Protege el sótano del hospital y llama a los infectados con un llanto. La luz ultravioleta la ralentiza: investigación pendiente en el laboratorio.</div></div>
  </div><div>
    <h3>Participantes <span style="color:#9b9586" id="pc"></span></h3><div class="picks">${cands.map((p) => `<button class="pick ${sel.has(p.id) ? 'on' : ''}" data-id="${p.id}"><canvas data-p="${p.id}"></canvas><span><b>${esc(p.name)}</b>${m.recommended.includes(p.id) ? '<span class="rec">Recomendado</span>' : esc(p.role)}</span></button>`).join('')}</div>
    <h3>Equipamiento</h3><div class="seg" id="eq">${[['armas', 'Armas de fuego'], ['cuerpo', 'Cuerpo a cuerpo'], ['radio', 'Radio portátil'], ['med', 'Medicamentos'], ['rac', 'Raciones'], ['mun', 'Munición']].map(([k, l]) => `<button data-k="${k}" class="${eq[k] ? 'on' : ''}">${l}${typeof eq[k] === 'number' ? ' · ' + eq[k] : ''}</button>`).join('')}</div>
    <h3>Estrategia de aproximación</h3><div class="seg" id="ap">${m.approaches.map((x, i) => `<button data-i="${i}" class="${i === ap ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>
    <div class="odds"><div style="display:flex;justify-content:space-between;align-items:end"><div><div style="font-size:12px;color:#9b9586">Probabilidad estimada de regreso de todo el equipo</div><div class="big" id="od">—</div></div><button class="btn pri" id="go">Enviar expedición</button></div><div class="meter2"><i id="odb"></i></div><ul id="notes"></ul></div>
  </div></div>`;
  openModal(html);
  BK.drawMap($('#bm'), [-10, 8, 35.6, 46.2], true);
  BK.portrait($('#boss'), { skin: '#9aa48a', hair: '#2a2420', hs: 'long', shirt: '#c8ccc0', acc: [] }, { hurt: true, sad: true });
  win.querySelectorAll('canvas[data-p]').forEach((x) => BK.portrait(x, byId[x.dataset.p].look));
  const calc = () => {
    const team = [...sel].map((id) => byId[id]);
    let o = 10; const notes = [];
    for (const p of team) o += (p.skills.combate + p.skills.exploracion + p.skills.medicina * 0.6) * 0.55;
    if (team.length > 4) { o -= 8; notes.push('Más de 4 personas: el grupo hace ruido (−8 %).'); }
    if (eq.armas) o += 6; if (eq.cuerpo) o += 3; if (eq.radio) o += 3; o += eq.med * 1.2; if (!eq.rac) { o -= 10; notes.push('Sin raciones para 2 días de viaje.'); }
    o += [6, -6, 2][ap];
    if (!sel.has('irene')) { o -= 12; notes.push('Sin Irene, nadie conoce el acceso a la planta 4 (−12 %).'); }
    if (sel.has('irene') && sel.has('nadia')) notes.push('Irene y Nadia juntas: posible enfrentamiento por lo que encuentren.');
    if (sel.has('ramiro') && sel.has('diego')) { o -= 6; notes.push('Ramiro y Diego no se cubrirán las espaldas (−6 %).'); }
    if (ap === 2 && sel.has('irene')) notes.push('La Cosecha reconocerá a Irene. Su capítulo IV se revelará durante la misión.');
    if (!team.some((p) => p.skills.medicina >= 6)) notes.push('Nadie del equipo puede tratar heridas graves.');
    if (eq.med > 0) notes.push(`Se llevan ${eq.med} de las 18 dosis del refugio: Aitor seguirá con fiebre.`);
    notes.push('Mientras estén fuera, sus puestos quedarán vacíos.');
    o = Math.max(5, Math.min(92, Math.round(o)));
    $('#od').textContent = o + ' %'; $('#odb').style.width = o + '%';
    $('#pc').textContent = `${team.length} / 4`;
    $('#notes').innerHTML = notes.map((n) => `<li>${esc(n)}</li>`).join('');
    S.team = [...sel]; S.eq = eq; S.ap = ap;
  };
  win.querySelectorAll('.pick').forEach((b) => (b.onclick = () => { const id = b.dataset.id; sel.has(id) ? sel.delete(id) : sel.add(id); b.classList.toggle('on', sel.has(id)); calc(); }));
  win.querySelectorAll('#eq button').forEach((b) => (b.onclick = () => { const k = b.dataset.k; if (typeof eq[k] === 'number') { const steps = { med: [0, 2, 4, 6], rac: [0, 6, 12], mun: [0, 60, 120, 240] }[k]; eq[k] = steps[(steps.indexOf(eq[k]) + 1) % steps.length]; b.textContent = b.textContent.split(' · ')[0] + ' · ' + eq[k]; b.classList.toggle('on', eq[k] > 0); } else { eq[k] = !eq[k]; b.classList.toggle('on', eq[k]); } calc(); }));
  win.querySelectorAll('#ap button').forEach((b) => (b.onclick = () => { ap = +b.dataset.i; win.querySelectorAll('#ap button').forEach((x) => x.classList.toggle('on', x === b)); calc(); }));
  $('#go').onclick = () => { if (!sel.size) return flash('Selecciona al menos un participante.'); S.mission = 'sent'; pushEvent('story', `Expedición a <b>San Lázaro</b> preparada: ${[...sel].map((id) => byId[id].name).join(', ')}. Salida a las 05:00.`, 'Misión principal'); closeModal(); buildMission(); };
  calc();
  document.querySelectorAll('#nav button').forEach((x, i) => x.classList.toggle('on', i === 3));
}

let ft;
function flash(msg) { const f = $('#flash'); f.textContent = msg; f.hidden = false; clearTimeout(ft); ft = setTimeout(() => (f.hidden = true), 2600); }

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
  else if (e.key === ' ') { e.preventDefault(); setSpeed(S.speed ? 0 : 1); }
  else if (['1', '2', '3'].includes(e.key)) setSpeed(+e.key);
  else if (e.key.toLowerCase() === 'a' && modal.hidden) openArchive(S.sel);
});
addEventListener('resize', resize);

/* ---------- arranque ---------- */
resize(); buildTop(); buildEvents(); buildNav();
const boot = () => {
  buildQuick(); buildMission(); buildToast();
  const q = new URLSearchParams(location.search).get('view') || location.hash.slice(1);
  if (q === 'archivo') openArchive('irene');
  if (q === 'llegada') openArrival();
  if (q === 'expedicion') openMission();
  requestAnimationFrame(loop);
};
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);
}
