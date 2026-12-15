/* BUNKAAR — mundo: cámara táctil (arrastrar, pellizcar), render del refugio por cuadrícula,
   habitantes, superficie y capas de construcción. Lee BK.S y BK.view; no modifica la partida. */
{
const BK = window.BK, G = BK.G, CAT = BK.CATALOG;
const W = G.W, H = G.H, GROUND = G.GROUND;
const cv = document.getElementById('world'), c0 = cv.getContext('2d');
let c = c0; // se cambia temporalmente a un lienzo auxiliar al guardar la utilería de una sala
const PS = 1.15;

/* ---------- utilidades de dibujo ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
/* R: rectángulo relleno; dentro de la utilería de las salas (INK) lleva contorno de tinta, como el resto del arte cómic */
let INK = false;
const R = (x, y, w, h, col) => {
  c.fillStyle = col; c.fillRect(x, y, w, h);
  if (INK && w >= 3 && h >= 3) {
    // volumen: arista superior iluminada y caída de sombra hacia la base (luz cenital)
    if (h >= 6) { c.fillStyle = 'rgba(255,246,228,.09)'; c.fillRect(x, y, w, Math.min(2, h * 0.2)); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, y + h * 0.62, w, h * 0.38); }
    if (w >= 8) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + w * 0.8, y, w * 0.2, h); }
    c.lineWidth = 0.9; c.strokeStyle = 'rgba(14,10,7,.7)'; c.strokeRect(x + 0.45, y + 0.45, w - 0.9, h - 0.9);
  }
};
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const ell = (x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
const line = (x1, y1, x2, y2, col, w = 1) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
/* mientras se dibuja la utilería de una sala, los brillos se guardan (GLOWQ) para reproducirlos
   después del mapa de luz: así iluminan la sala en lugar de quedar oscurecidos por ella */
let GLOWQ = null;
function glow(x, y, rad, col, a = 1) {
  if (GLOWQ) { GLOWQ.push([x, y, rad, col, a]); return; }
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, a); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); c.restore();
}
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/* ---------- cámara ---------- */
const cam = { x: 0, y: 0, z: 1 };
let vw = 800, vh = 450, dpr = 1;
const insets = () => { const i = BK.ui ? BK.ui.insets() : {}; return { top: i.top || 0, bottom: i.bottom || 0, left: i.left || 0 }; };
function minZoom() { const ins = insets(); return Math.min((vw - ins.left) / W, (vh - ins.top - ins.bottom) / (H - 40)) * 0.98; }
function clampCam() {
  const ins = insets();
  cam.z = Math.max(minZoom(), Math.min(2.6, cam.z));
  const lf = ins.left / cam.z, vwW = vw / cam.z - lf, top = ins.top / cam.z, bot = ins.bottom / cam.z, vhW = vh / cam.z;
  if (vwW >= W) cam.x = -(vwW - W) / 2 - lf; else cam.x = Math.max(-30 - lf, Math.min(W - vwW + 30 - lf, cam.x));
  const minY = -top - 20, maxY = H - vhW + bot + 20;
  cam.y = maxY < minY ? (minY + maxY) / 2 : Math.max(minY, Math.min(maxY, cam.y));
}
function resize() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  clampCam();
}
const toWorld = (sx, sy) => [cam.x + sx / cam.z, cam.y + sy / cam.z];
function zoomAt(sx, sy, nz) { const [wx, wy] = toWorld(sx, sy); cam.z = nz; clampCam(); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam(); }
function centerOn(wx, wy, z) { if (z) cam.z = z; clampCam(); const ins = insets(); cam.x = wx - (ins.left + (vw - ins.left) / 2) / cam.z; cam.y = wy - (ins.top + (vh - ins.top - ins.bottom) / 2) / cam.z; clampCam(); BK.S && (BK.S.cam = { ...cam }); }

/* ---------- entrada: arrastrar, pellizcar, tocar, rueda ---------- */
const ptrs = new Map();
let drag = null, pinch = null, moved = 0;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; moved = 0; }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; moved = 99; }
});
cv.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.z * (d / pinch.d));
    BK.emit('cam'); return;
  }
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    moved = Math.max(moved, Math.hypot(dx, dy));
    if (moved > 8) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; clampCam(); BK.emit('cam'); }
  }
});
function up(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 0) {
    if (drag && moved <= 8) tap(e.clientX, e.clientY);
    drag = null;
    if (BK.S) BK.S.cam = { ...cam };
  } else if (ptrs.size === 1) { const [p] = [...ptrs.values()]; drag = { x: p.x, y: p.y, cx: cam.x, cy: cam.y }; }
}
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)); BK.emit('cam'); if (BK.S) BK.S.cam = { ...cam }; }, { passive: false });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  const k = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key];
  if (k) { cam.x += k[0] / cam.z; cam.y += k[1] / cam.z; clampCam(); BK.emit('cam'); }
});

function cellAt(wx, wy) {
  const c2 = Math.floor((wx - G.M) / G.CW);
  for (let l = 0; l < G.LEVELS; l++) { const y = BK.LY(l); if (wy >= y && wy < y + G.PITCH) return c2 >= 0 && c2 < G.COLS ? { l, c: c2 } : null; }
  return null;
}
function personAt(wx, wy) {
  let best = null, bd = 1e9;
  for (const p of BK.S.people) {
    if (p._sx == null || (p.away && !p.leaving && !p.returning)) continue;
    const lie = p._pose === 'lie';
    const hit = lie ? Math.abs(wx - p._sx) < 26 && wy > p._sy - 18 && wy < p._sy + 8 : Math.abs(wx - p._sx) < 15 && wy > p._sy - 80 && wy < p._sy + 6;
    if (hit) { const d = Math.abs(wx - p._sx); if (d < bd) { bd = d; best = p; } }
  }
  return best;
}
function tap(sx, sy) {
  const [wx, wy] = toWorld(sx, sy), cell = cellAt(wx, wy);
  const p = personAt(wx, wy);
  const r = cell ? BK.grid.roomAt(cell.l, cell.c) : null;
  BK.emit('tap', { wx, wy, sx, sy, cell, person: p, room: r });
}

/* ---------- roca (precalculada) ---------- */
let rock = null;
function buildRock() {
  const k = 1.25;
  rock = document.createElement('canvas'); rock.width = Math.round(W * k); rock.height = Math.round(H * k);
  const g = rock.getContext('2d'), r = rng(42);
  g.scale(k, k);
  const grd = g.createLinearGradient(0, GROUND, 0, H);
  grd.addColorStop(0, '#2a2218'); grd.addColorStop(0.15, '#1f1a14'); grd.addColorStop(1, '#0f0d0a');
  g.fillStyle = grd; g.fillRect(0, GROUND - 20, W, H - GROUND + 20);
  for (let i = 0; i < 3200; i++) {
    const x = r() * W, y = GROUND + r() * (H - GROUND), s = 1 + r() * (y < 300 ? 3 : 7);
    g.fillStyle = `rgba(${r() < 0.5 ? '70,58,44' : '8,6,4'},${0.15 + r() * 0.35})`;
    g.beginPath(); g.ellipse(x, y, s * (1 + r()), s, r() * 3, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,.25)';
  for (let j = 0; j < 18; j++) { g.lineWidth = 1 + r() * 2; g.beginPath(); let y = GROUND + 30 + j * 55 + r() * 20; g.moveTo(0, y); for (let x = 0; x <= W; x += 60) g.lineTo(x, y += (r() - 0.5) * 10); g.stroke(); }
  g.strokeStyle = 'rgba(60,45,30,.55)';
  for (let i = 0; i < 40; i++) { g.lineWidth = 0.6 + r() * 1.4; let x = r() * W, y = GROUND + 2; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) g.lineTo(x += (r() - 0.5) * 16, y += 3 + r() * 6); g.stroke(); }
  // marcas de nivel en la roca
  g.font = '700 12px "Barlow Condensed", sans-serif'; g.fillStyle = 'rgba(201,164,58,.45)';
  for (let l = 0; l < G.LEVELS; l++) g.fillText('P' + (l + 1), 8, BK.LY(l) + 16);
}

/* ---------- superficie ---------- */
const sky = (() => {
  const r = rng(7), far = [], near = [], wins = [];
  for (let x = -20; x < W; x += 26 + r() * 40) { const h = 30 + r() * 80, w = 24 + r() * 46; far.push([x, h, w, r() < 0.4 ? r() * 18 : 0]); if (r() < 0.3) wins.push([x + 6 + r() * (w - 12), GROUND - 26 - r() * (h - 30)]); }
  for (let x = 1150; x < W; x += 50 + r() * 90) near.push([x, 14 + r() * 30, 30 + r() * 40]);
  return { far, near, wins, drops: Array.from({ length: 140 }, () => [r() * W, r() * GROUND, 6 + r() * 8]), clouds: Array.from({ length: 7 }, () => [r() * W, 10 + r() * 60, 120 + r() * 220]) };
})();
const zombies = Array.from({ length: 7 }, (_, i) => ({ x: 1200 + i * 52, ph: i * 1.7, k: i, sp: 3 + (i % 3), v: 'errante' }));
/* v0.8: la superficie refleja la amenaza: con más amenaza aparecen corredores y bilis (BK.attackMix) */
const surfVariant = () => { const w = BK.S && BK.S.story && BK.S.story.world; return BK.attackVariant ? BK.attackVariant(w ? w.threat : 1) : 'errante'; };
const GATE = 1000, TOWER = 950;

function drawSurface(t, dt) {
  const S = BK.S;
  const g = c.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, '#171a19'); g.addColorStop(0.6, '#2f2f28'); g.addColorStop(1, '#4d4332');
  R(-200, -400, W + 400, GROUND + 400, g);
  glow(1380, GROUND - 10, 260, 'rgba(190,90,40,.35)');
  for (const [x, y, w] of sky.clouds) { const cx = ((x + t * 4) % (W + 300)) - 150; c.fillStyle = 'rgba(12,13,12,.35)'; ell(cx, y, w, 12); c.fill(); }
  for (const [x, h, w, broken] of sky.far) {
    c.fillStyle = '#25261f'; c.beginPath(); c.moveTo(x, GROUND - 18); c.lineTo(x, GROUND - h); c.lineTo(x + w * 0.4, GROUND - h + broken); c.lineTo(x + w * 0.6, GROUND - h + broken * 0.3); c.lineTo(x + w, GROUND - h + broken * 0.8); c.lineTo(x + w, GROUND - 18); c.fill();
  }
  for (const [x, y] of sky.wins) R(x, y, 2, 3, `rgba(255,140,60,${0.25 + 0.2 * Math.sin(t * 2 + x)})`);
  line(1180, GROUND - 18, 1180, 30, '#1e1f1a', 3); line(1110, 34, 1300, 34, '#1e1f1a', 3); line(1180, 30, 1300, 34, '#1e1f1a', 1); line(1290, 34, 1290, 70, '#1e1f1a', 1);
  c.fillStyle = '#1d1d18'; c.beginPath(); c.moveTo(420, GROUND - 50); c.lineTo(680, GROUND - 56); c.lineTo(690, GROUND - 48); c.lineTo(640, GROUND - 46); c.lineTo(630, GROUND - 30); c.lineTo(430, GROUND - 40); c.fill();
  for (const px of [460, 560]) R(px, GROUND - 46, 8, 30, '#1d1d18');
  const fg = c.createLinearGradient(0, GROUND - 60, 0, GROUND);
  fg.addColorStop(0, 'rgba(90,92,80,0)'); fg.addColorStop(1, 'rgba(90,92,80,.35)');
  R(-200, GROUND - 60, W + 400, 60, fg);
  R(-200, GROUND - 18, W + 400, 22, '#221d17'); R(-200, GROUND - 18, W + 400, 2, '#3a3226');
  const r = rng(3);
  for (let i = 0; i < 90; i++) R(r() * W, GROUND - 16 + r() * 14, 2 + r() * 6, 1 + r() * 2, 'rgba(10,8,6,.6)');
  for (const [x, h, w] of sky.near) { c.fillStyle = '#16150f'; c.beginPath(); c.moveTo(x, GROUND - 18); c.lineTo(x + 4, GROUND - 18 - h); c.lineTo(x + w * 0.5, GROUND - 18 - h * 0.6); c.lineTo(x + w, GROUND - 18 - h * 0.85); c.lineTo(x + w, GROUND - 18); c.fill(); }
  c.strokeStyle = '#14130f'; c.lineWidth = 3; c.beginPath(); c.moveTo(1120, GROUND - 18); c.lineTo(1116, GROUND - 70); c.lineTo(1100, GROUND - 92); c.moveTo(1116, GROUND - 62); c.lineTo(1138, GROUND - 84); c.stroke();
  c.fillStyle = '#1a1714'; c.beginPath(); c.roundRect(1236, GROUND - 38, 84, 22, 5); c.fill(); c.beginPath(); c.moveTo(1252, GROUND - 38); c.lineTo(1262, GROUND - 52); c.lineTo(1296, GROUND - 52); c.lineTo(1306, GROUND - 38); c.fill();
  c.fillStyle = '#0d0c0a'; ell(1254, GROUND - 16, 8, 8); c.fill(); ell(1302, GROUND - 16, 8, 8); c.fill();
  glow(1280, GROUND - 46, 30, 'rgba(255,110,40,.25)', 0.6 + 0.4 * Math.sin(t * 7));
  line(1420, GROUND - 18, 1426, GROUND - 52, '#2a2620', 2); c.save(); c.translate(1426, GROUND - 56); c.rotate(0.18); R(-29, -8, 58, 14, '#3d4a3a'); c.fillStyle = '#c9c4b0'; c.font = '600 9px "Barlow Condensed"'; c.fillText('S. LORENZO 87', -26, 2); c.restore();
  // valla trasera
  for (let x = 0; x < GATE; x += 40) line(x, GROUND - 18, x, GROUND - 44, '#2a2822', 2);
  for (const yy of [GROUND - 42, GROUND - 34, GROUND - 26]) line(0, yy, GATE, yy, 'rgba(70,66,56,.7)', 0.7);
  // edificio de acceso (sobre la columna de entrada)
  const ex = BK.CX(1) - 50;
  R(ex, GROUND - 62, 210, 46, '#3a3934'); R(ex, GROUND - 62, 210, 4, '#4c4a42');
  for (let x = ex + 10; x < ex + 210; x += 34) R(x, GROUND - 56, 1, 40, 'rgba(0,0,0,.25)');
  R(BK.CX(1) + 16, GROUND - 48, 46, 32, '#22211d'); R(BK.CX(1) + 20, GROUND - 44, 38, 28, '#2c2a25');
  c.fillStyle = '#d6cfb8'; c.font = '700 11px "Barlow Condensed"'; c.fillText('ACCESO 01', ex + 130, GROUND - 42);
  for (let i = 0; i < 5; i++) R(ex + 130 + i * 14, GROUND - 30, 12, 12, i % 2 ? '#c9a43a' : '#1b1a16');
  R(ex + 16, GROUND - 74, 10, 12, '#22211d'); glow(ex + 22, GROUND - 70, 40, 'rgba(255,230,180,.45)');
  // castilletes sobre ascensores del nivel 1
  for (const rm of S.rooms) if (rm.type === 'ascensor' && rm.lvl === 0) {
    const sx = BK.CX(rm.col), sw = G.CW;
    c.strokeStyle = '#3a3830'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx + 6, GROUND - 16); c.lineTo(sx + 18, 50); c.lineTo(sx + sw - 18, 50); c.lineTo(sx + sw - 6, GROUND - 16); c.stroke();
    c.save(); c.translate(sx + sw / 2, 48); c.rotate(t * 2); c.strokeStyle = '#5a564a'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.stroke(); line(-10, 0, 10, 0, '#5a564a', 1.2); line(0, -10, 0, 10, '#5a564a', 1.2); c.restore();
    if (Math.sin(t * 3) > 0) glow(sx + sw / 2, 34, 14, 'rgba(255,40,30,.9)');
  }
  // torre de vigilancia
  c.strokeStyle = '#2d2b25'; c.lineWidth = 3; c.beginPath(); c.moveTo(TOWER - 14, GROUND - 18); c.lineTo(TOWER - 8, 96); c.moveTo(TOWER + 26, GROUND - 18); c.lineTo(TOWER + 20, 96); c.moveTo(TOWER - 12, 150); c.lineTo(TOWER + 22, 120); c.moveTo(TOWER + 24, 150); c.lineTo(TOWER - 10, 120); c.stroke();
  R(TOWER - 16, 92, 44, 5, '#3a362e'); R(TOWER - 16, 78, 3, 14, '#3a362e'); R(TOWER + 25, 78, 3, 14, '#3a362e');
  c.fillStyle = '#2a2620'; c.beginPath(); c.moveTo(TOWER - 20, 68); c.lineTo(TOWER + 6, 58); c.lineTo(TOWER + 32, 68); c.fill();
  const lars = BK.person('guard');
  if (lars && !lars.away) BK.drawPerson(c, TOWER + 6, 92, BK.PERSON.guard.look, { id: 'guard', dir: 1, ph: t, pose: 'stand' });
  const arr = BK.arrival();
  if (arr || lars) {
    const beam = 0.5 + Math.sin(t * 0.6) * 0.12;
    c.save(); c.globalCompositeOperation = 'lighter';
    const bg = c.createLinearGradient(TOWER + 20, 84, GATE + 80, GROUND);
    bg.addColorStop(0, 'rgba(255,240,200,.32)'); bg.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = bg; c.beginPath(); c.moveTo(TOWER + 22, 84); c.lineTo(GATE + beam * 40, GROUND - 10); c.lineTo(GATE + 110 + beam * 60, GROUND - 10); c.closePath(); c.fill(); c.restore();
  }
  // puerta norte
  R(GATE - 16, GROUND - 60, 6, 44, '#2d2b25'); R(GATE + 48, GROUND - 60, 6, 44, '#2d2b25');
  for (let x = GATE - 8; x < GATE + 48; x += 6) line(x, GROUND - 56, x, GROUND - 18, 'rgba(70,66,56,.9)', 1);
  c.strokeStyle = 'rgba(90,86,74,.9)'; c.lineWidth = 0.8; for (let x = GATE - 16; x < GATE + 54; x += 5) { c.beginPath(); c.arc(x, GROUND - 62, 2.5, 0, 7); c.stroke(); }
  // grupo en la puerta
  let front = 1500;
  if (arr) {
    const gx = GATE + 72, gy = GROUND - 16;
    glow(gx + 8, gy - 26, 26, 'rgba(255,230,170,.35)', 0.8 + Math.random() * 0.2);
    arr.people.forEach((id, i) => { const d = BK.PERSON[id]; BK.drawPerson(c, gx + i * 17, gy, d.look, { id: d.id, dir: -1, ph: t * 0.7 + i, pose: d.id === 'bilal' || d.id === 'aitor' ? 'sit' : i ? 'stand' : 'talk', s: BK.isChild(id) ? 0.7 : 1 }); });
    BK.marker && BK.marker(c, gx + arr.people.length * 8, gy - 62, 'arrive', t);
    front = gx + 300; // los infectados merodean lejos: ya no hay cuenta atrás
  }
  for (const z of zombies) {
    const target = Math.max(front, 1150);
    z.x -= z.sp * dt * (z.v === 'corredor' ? 1.5 : z.v === 'bilis' ? 0.45 : 0.6);
    if (z.x < target) { z.x = target + 260 + Math.random() * 120; z.v = surfVariant(); }
    BK.drawZombie(c, z.x, GROUND - 16, -1, t * (z.v === 'corredor' ? 3.2 : 2.2) + z.ph, z.k, z.v);
  }
  c.strokeStyle = 'rgba(170,180,160,.22)'; c.lineWidth = 1; c.beginPath();
  for (const d of sky.drops) { const y = (d[1] + t * 260) % GROUND, x = (d[0] - t * 40 + W) % W; c.moveTo(x, y); c.lineTo(x - 2, y + d[2]); }
  c.stroke();
}

/* ---------- celdas excavadas sin sala ---------- */
function drawCave(l, col, t, digging) {
  const x = BK.CX(col), y = BK.LY(l), w = G.CW, h = G.RH;
  R(x, y, w, h, '#1d1914');
  const r = rng(l * 97 + col * 13);
  for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '60,48,36' : '6,5,4'},.35)`; ell(x + r() * w, y + r() * h, 4 + r() * 10, 3 + r() * 6); c.fill(); }
  R(x, y + h - 9, w, 9, '#241f19'); R(x, y + h - 9, w, 1.5, '#3a3226');
  R(x + 10, y + 8, 5, h - 17, '#4a3a26'); R(x + w - 15, y + 8, 5, h - 17, '#4a3a26'); R(x + 6, y + 6, w - 12, 5, '#4a3a26');
  R(x, y + h, w, G.PITCH - G.RH, '#26241f');
  if (digging) {
    c.fillStyle = 'rgba(15,12,9,.85)';
    const k = 1 - digging;
    c.fillRect(x + w * (1 - k), y, w * k + 1, h);
    if (Math.sin(t * 9 + col) > 0.6) glow(x + w * (1 - k), y + h - 30, 14, 'rgba(255,220,150,.8)');
  }
}

/* ---------- salas ---------- */
const SPEC = {
  airlock: { wall: '#3a3a33', lamp: '#c9a8ff' }, command: { wall: '#2f3532', lamp: '#a8e0d0' }, radio: { wall: '#34322d', lamp: '#ffcf8a' },
  armory: { wall: '#3a352e', lamp: '#ffcf8a' }, workshop: { wall: '#3b352b', lamp: '#ffd9a0' }, storage: { wall: '#34302a', lamp: '#ffcf8a' },
  dorm: { wall: '#3a332b', lamp: '#ffbe78' }, meeting: { wall: '#36312b', lamp: '#ffc37a' }, kitchen: { wall: '#3d3930', lamp: '#ffd59a' },
  mess: { wall: '#3b342a', lamp: '#ffc77f' }, library: { wall: '#3a3026', lamp: '#ffc27a' }, infirmary: { wall: '#3b413e', lamp: '#eaf6f1' },
  lab: { wall: '#2c3832', lamp: '#bff2a8' }, research: { wall: '#30353a', lamp: '#d5e6ff' }, gym: { wall: '#36332d', lamp: '#ffd59a' },
  greenhouse: { wall: '#2b3327', lamp: '#ff9ad8' }, power: { wall: '#34302a', lamp: '#ffd27a' }, vent: { wall: '#30332f', lamp: '#e8e4d0' },
  water: { wall: '#2b3537', lamp: '#a8dcff' }, well: { wall: '#2e3433', lamp: '#bfe2ff' }, generator: { wall: '#34302a', lamp: '#ffd27a' },
  battery: { wall: '#2e302c', lamp: '#bfeee0' }, defense: { wall: '#33352e', lamp: '#ffcf8a' }, stairs: { wall: '#2c2a25', lamp: '#ffcf8a' }, elevator: { wall: '#23221e', lamp: '#ffcf8a' }
};
/* Utilería de cada tipo de sala */
/* ---------- utilería con volumen ----------
   Primitivas de dibujo para muebles y máquinas: luz cenital (arriba claro, abajo oscuro), aristas,
   tornillería, desgaste y suciedad. Los degradados se guardan por color y tamaño y se aplican trasladando el lienzo. */
const GC = new Map();
function gcache(k, mk) { let g = GC.get(k); if (!g) { if (GC.size > 1500) GC.clear(); g = mk(); GC.set(k, g); } return g; }
const T2 = (h, f) => BK.tone(h, f);
/* caja metálica o de madera con volumen: degradado vertical, arista iluminada, sombra lateral y contorno */
function vbox(x, y, w, h, col, o = {}) {
  if (w < 1 || h < 1) return;
  if (cam.z < 0.8) { // de lejos: relleno plano con arista y base; el volumen no se aprecia a este tamaño
    c.fillStyle = col; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y + h * 0.6, w, h * 0.4);
    c.fillStyle = 'rgba(255,244,224,.12)'; c.fillRect(x, y, w, Math.min(1.6, h)); return;
  }
  if (cam.z < 1.6) { // distancia media: volumen en bandas sólidas (mucho más barato que un degradado)
    c.fillStyle = T2(col, 0.1); c.fillRect(x, y, w, h * 0.3); c.fillStyle = col; c.fillRect(x, y + h * 0.3, w, h * 0.35);
    c.fillStyle = T2(col, -0.22); c.fillRect(x, y + h * 0.65, w, h * 0.2); c.fillStyle = T2(col, -0.4); c.fillRect(x, y + h * 0.85, w, h * 0.15);
    c.fillStyle = 'rgba(255,244,224,.13)'; c.fillRect(x, y, w, Math.min(1.6, h));
    if (w > 10) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + w - Math.min(5, w * 0.12), y, Math.min(5, w * 0.12), h); }
    if (o.screws && w > 14 && h > 12) { c.fillStyle = 'rgba(200,190,160,.5)'; c.fillRect(x + 2.5, y + 2.5, 1.2, 1.2); c.fillRect(x + w - 3.5, y + 2.5, 1.2, 1.2); }
    if (o.wear && cam.z > 0.95) { const g0 = rng(hash(x * 7 + y)); c.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < w * h / 320; i++) c.fillRect(x + g0() * w, y + g0() * h, 1 + g0() * 3, 0.8); }
    c.lineWidth = 0.9; c.strokeStyle = 'rgba(12,9,6,.78)'; c.strokeRect(x + 0.45, y + 0.45, w - 0.9, h - 0.9); return;
  }
  const g = gcache('v' + col + h, () => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T2(col, 0.12)); gr.addColorStop(0.35, col); gr.addColorStop(1, T2(col, -0.42)); return gr; });
  c.save(); c.translate(x, y); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,244,224,.13)'; c.fillRect(0, 0, w, Math.min(1.6, h));
  if (w > 10) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(w - Math.min(5, w * 0.12), 0, Math.min(5, w * 0.12), h); }
  if (o.screws && w > 14 && h > 12 && cam.z > 0.7) { c.fillStyle = 'rgba(200,190,160,.5)'; for (const [sx, sy] of [[2.5, 2.5], [w - 3.5, 2.5], [2.5, h - 3.5], [w - 3.5, h - 3.5]]) c.fillRect(sx, sy, 1.2, 1.2); }
  const fine = cam.z > 0.95; // detalles finos solo de cerca
  if (o.wear && fine) { const g0 = rng(hash(x * 7 + y)); c.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < w * h / 160; i++) c.fillRect(g0() * w, g0() * h, 1 + g0() * 3, 0.8); c.fillStyle = 'rgba(255,240,210,.08)'; for (let i = 0; i < w / 10; i++) c.fillRect(g0() * w, g0() * h, 2 + g0() * 4, 0.6); }
  if (o.rust && cam.z > 1.6) { const g0 = rng(hash(x + y * 3)); for (let i = 0; i < 3; i++) { const rx = g0() * w, ry = h * (0.5 + g0() * 0.5); const rg = c.createRadialGradient(rx, ry, 0, rx, ry, 6 + g0() * 6); rg.addColorStop(0, 'rgba(120,60,25,.45)'); rg.addColorStop(1, 'rgba(120,60,25,0)'); c.fillStyle = rg; c.fillRect(rx - 12, ry - 12, 24, 24); } }
  c.lineWidth = 0.9; c.strokeStyle = 'rgba(12,9,6,.78)'; c.strokeRect(0.45, 0.45, w - 0.9, h - 0.9);
  c.restore();
}
/* cilindro vertical (depósito, bidón, bombona): degradado horizontal con brillo especular */
function cyl(x, y, w, h, col, o = {}) {
  if (cam.z < 1.6) {
    const rr0 = cam.z < 0.8 ? 0 : (o.r == null ? Math.min(w / 2, 8) : o.r);
    c.fillStyle = col; if (rr0) { c.beginPath(); c.roundRect(x, y, w, h, rr0); c.fill(); } else c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + w * 0.62, y + rr0 * 0.4, w * 0.38 - rr0 * 0.3, h - rr0 * 0.8); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + rr0 * 0.3, y + rr0 * 0.4, w * 0.12, h - rr0 * 0.8);
    c.fillStyle = 'rgba(255,244,224,.16)'; c.fillRect(x + w * 0.24, y + rr0 * 0.5, Math.max(1, w * 0.1), h - rr0);
    if (cam.z >= 0.8) { if (o.bands) for (const bnd of o.bands) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y + bnd * h, w, 1.6); } c.lineWidth = 0.9; c.strokeStyle = 'rgba(12,9,6,.8)'; if (rr0) c.stroke(); else c.strokeRect(x, y, w, h); }
    return;
  }
  const g = gcache('c' + col + w, () => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, T2(col, -0.45)); gr.addColorStop(0.28, T2(col, 0.22)); gr.addColorStop(0.42, T2(col, 0.05)); gr.addColorStop(1, T2(col, -0.55)); return gr; });
  const rr = o.r == null ? Math.min(w / 2, 8) : o.r;
  c.save(); c.translate(x, y); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, w, h, rr); c.fill();
  c.lineWidth = 0.9; c.strokeStyle = 'rgba(12,9,6,.8)'; c.stroke();
  if (o.bands) for (const b of o.bands) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, b * h, w, 1.6); c.fillStyle = 'rgba(255,240,210,.12)'; c.fillRect(0, b * h + 1.6, w, 0.8); }
  c.restore();
}
/* tubería con brillo y bridas */
function pipe(x1, y1, x2, y2, d, col, flange = true) {
  const v = x1 === x2;
  const xx = Math.min(x1, x2) - (v ? d / 2 : 0), yy = Math.min(y1, y2) - (v ? 0 : d / 2), w = v ? d : Math.abs(x2 - x1), h = v ? Math.abs(y2 - y1) : d;
  if (cam.z < 1.6) { c.fillStyle = col; c.fillRect(xx, yy, w, h); if (cam.z >= 0.8) { c.fillStyle = 'rgba(255,244,224,.18)'; if (v) c.fillRect(xx + d * 0.25, yy, Math.max(0.8, d * 0.2), h); else c.fillRect(xx, yy + d * 0.25, w, Math.max(0.8, d * 0.2)); c.fillStyle = 'rgba(0,0,0,.3)'; if (v) c.fillRect(xx + d * 0.65, yy, d * 0.35, h); else c.fillRect(xx, yy + d * 0.65, w, d * 0.35); } if (!flange || cam.z < 0.8) return; for (const [fx, fy2] of [[x1, y1], [x2, y2]]) { const fw = v ? d + 3 : 3, fh = v ? 3 : d + 3; c.fillStyle = T2(col, -0.2); c.fillRect(fx - fw / 2, fy2 - fh / 2, fw, fh); } return; }
  const k = 'p' + col + d + (v ? 'v' : 'h');
  const g = gcache(k, () => { const gr = v ? c.createLinearGradient(0, 0, d, 0) : c.createLinearGradient(0, 0, 0, d); gr.addColorStop(0, T2(col, -0.3)); gr.addColorStop(0.3, T2(col, 0.3)); gr.addColorStop(1, T2(col, -0.55)); return gr; });
  c.save(); c.translate(xx, yy); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
  if (flange) for (const [fx, fy2] of [[x1, y1], [x2, y2]]) { const fw = v ? d + 3 : 3, fh = v ? 3 : d + 3; c.fillStyle = T2(col, -0.2); c.fillRect(fx - fw / 2 - (v ? 0 : 0), fy2 - fh / 2, fw, fh); c.strokeStyle = 'rgba(12,9,6,.7)'; c.lineWidth = 0.6; c.strokeRect(fx - fw / 2, fy2 - fh / 2, fw, fh); }
}
/* volante de válvula */
function valve(x, y, r0, col = '#a0402a') { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r0, 0, 7); c.stroke(); line(x - r0, y, x + r0, y, col, 1.2); line(x, y - r0, x, y + r0, col, 1.2); c.fillStyle = '#2a2420'; c.fillRect(x - 1, y - 1, 2, 2); }
/* pantalla: marco, cristal con reflejo y líneas de barrido */
function screenFrame(x, y, w, h, t, tint = 'rgba(160,240,210,.14)') {
  c.fillStyle = 'rgba(255,255,255,.05)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * 0.45, y); c.lineTo(x + w * 0.15, y + h); c.lineTo(x, y + h); c.fill();
  c.fillStyle = tint; for (let k = 0; k < h; k += 2.5) c.fillRect(x, y + k, w, 0.6);
  const sy = (t * 18) % (h + 10) - 5; c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x, y + sy, w, 3);
}
/* tabla de madera con veta */
function plank(x, y, w, h, col) {
  vbox(x, y, w, h, col);
  if (cam.z < 0.95) return;
  c.strokeStyle = 'rgba(30,18,8,.35)'; c.lineWidth = 0.5; const g0 = rng(hash(x * 3 + y * 5));
  for (let i = 1; i < Math.max(2, h / 2.2); i++) { const yy = y + i * (h / Math.max(2, h / 2.2)); c.beginPath(); c.moveTo(x + 1, yy); c.bezierCurveTo(x + w * 0.3, yy + (g0() - 0.5) * 1.2, x + w * 0.7, yy + (g0() - 0.5) * 1.2, x + w - 1, yy); c.stroke(); }
}
/* manta con pliegues */
function blanket(x, y, w, h, col) {
  const g = gcache('b' + col + h, () => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T2(col, 0.15)); gr.addColorStop(1, T2(col, -0.35)); return gr; });
  c.save(); c.translate(x, y); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 1.5); c.quadraticCurveTo(w * 0.3, -1, w * 0.55, 1); c.quadraticCurveTo(w * 0.8, -0.5, w, 1.5); c.lineTo(w, h + 2); c.fill();
  c.strokeStyle = 'rgba(12,9,6,.7)'; c.lineWidth = 0.8; c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.7; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(w * i / 4, 2); c.quadraticCurveTo(w * i / 4 + 3, h * 0.6, w * i / 4 - 1, h + 1); c.stroke(); }
  c.restore();
}
/* caja de madera de transporte: tablas, listones en X y plantilla */
function crateW(x, y, w, h, col = '#6a5a40') {
  plank(x, y, w, h, col);
  c.strokeStyle = 'rgba(20,12,6,.55)'; c.lineWidth = 1; c.strokeRect(x + 2, y + 2, w - 4, h - 4);
  line(x + 3, y + 3, x + w - 3, y + h - 3, 'rgba(20,12,6,.45)', 1.4); line(x + w - 3, y + 3, x + 3, y + h - 3, 'rgba(20,12,6,.45)', 1.4);
  if (w > 22 && h > 14) { c.fillStyle = 'rgba(20,12,6,.35)'; c.font = '700 6px "Barlow Condensed"'; c.fillText('Nº' + ((x * 7 + y) % 90 + 10 | 0), x + w * 0.3, y + h * 0.58); }
}
/* bidón metálico */
function drum(x, y, w, h, col) { cyl(x, y, w, h, col, { r: 2.5, bands: [0.3, 0.7] }); c.fillStyle = T2(col, -0.35); c.fillRect(x + 1, y - 1.5, w - 2, 2.2); }
/* cables colgando en catenaria */
function cable(x1, y1, x2, y2, sag, col = '#14120f', w = 1.2) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); c.stroke(); }
/* mesa de patas metálicas con tablero */
function table(x, y, w, legH, top = '#4a3a2a', leg = '#2a2620') { vbox(x + 3, y + 4, 3, legH, leg); vbox(x + w - 6, y + 4, 3, legH, leg); plank(x, y, w, 5, top); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 2, y + 5, w - 4, 1.5); }
/* silla de tubo */
function chair(x, fy, dir = 1, col = '#3a3a34') { const bx = dir > 0 ? x : x + 12; line(bx, fy, bx, fy - 26, col, 2); line(x + 12 - (dir > 0 ? 0 : 12), fy, x + 12 - (dir > 0 ? 0 : 12), fy - 12, col, 2); vbox(x - 1, fy - 13, 15, 3, T2(col, 0.1)); vbox(bx - 1.5, fy - 26, 3, 12, T2(col, 0.05)); }
/* charco y suciedad en el suelo */
function puddle(x, fy, w, col = 'rgba(10,8,6,.45)') { c.fillStyle = col; ell(x + w / 2, fy - 0.5, w / 2, 1.6); c.fill(); c.fillStyle = 'rgba(255,240,220,.08)'; ell(x + w * 0.45, fy - 1, w * 0.2, 0.5); c.fill(); }
/* hoja de papel clavada */
function paper(x, y, w, h, col = '#d8cfb0') { c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(((x * 13 + y) % 7 - 3) * 0.015); vbox(-w / 2, -h / 2, w, h, col); c.fillStyle = 'rgba(40,30,20,.45)'; for (let i = 0; i < h / 3 - 1; i++) c.fillRect(-w / 2 + 2, -h / 2 + 2.5 + i * 3, (w - 4) * (0.5 + ((i * 7) % 5) / 10), 0.7); c.fillStyle = '#8a2a20'; c.fillRect(-0.8, -h / 2 - 0.5, 1.6, 1.6); c.restore(); }

const PROPS = {
  airlock(r, t) {
    const { x, y, w, fy } = r;
    // compuerta estanca con volante de cierre
    c.fillStyle = '#1c1b18'; ell(x + 44, fy - 44, 36, 36); c.fill();
    const dg = gcache('airdoor', () => { const g = c.createRadialGradient(-10, -12, 4, 0, 0, 34); g.addColorStop(0, '#6e6a5c'); g.addColorStop(1, '#2a2924'); return g; });
    c.save(); c.translate(x + 44, fy - 44); c.fillStyle = dg; ell(0, 0, 31, 31); c.fill(); c.strokeStyle = 'rgba(12,9,6,.85)'; c.lineWidth = 1; c.stroke();
    c.strokeStyle = '#4a473e'; c.lineWidth = 3; ell(0, 0, 24, 24); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillStyle = '#8a8470'; c.fillRect(Math.cos(a) * 28 - 1, Math.sin(a) * 28 - 1, 2, 2); }
    c.rotate(0.4 + Math.sin(t * 0.3) * 0.05); c.strokeStyle = '#8a3a2a'; c.lineWidth = 3; ell(0, 0, 12, 12); c.stroke();
    for (let i = 0; i < 3; i++) { c.rotate(Math.PI * 2 / 3); line(0, 0, 0, 12, '#7a3428', 2.5); }
    c.fillStyle = '#b0a890'; ell(0, 0, 3, 3); c.fill(); c.restore();
    // escalera de acceso
    vbox(x + 90, y, 3, fy - y, '#4a463c'); vbox(x + 107, y, 3, fy - y, '#4a463c');
    for (let yy = y + 16; yy < fy; yy += 9) vbox(x + 92, yy, 16, 2, '#5a564a');
    // ducha química con depósito
    pipe(x + 120, y + 14, x + 120, y + 30, 3, '#6a665a', false); vbox(x + 118, y + 28, 56, 5, '#5a564a', { screws: true });
    for (let i = 0; i < 4; i++) vbox(x + 125 + i * 12, y + 33, 4, 4, '#7a766a');
    c.strokeStyle = 'rgba(190,205,255,.35)'; c.lineWidth = 0.8; c.beginPath();
    for (let i = 0; i < 12; i++) { const yy = y + 40 + ((t * 120 + i * 23) % 80); const xx = x + 127 + (i % 4) * 12 + Math.sin(i) * 1.5; c.moveTo(xx, yy); c.lineTo(xx, yy + 5); } c.stroke();
    R(x + 116, fy - 3, 62, 3, '#1e1d1a'); puddle(x + 118, fy, 58, 'rgba(120,110,160,.3)');
    // celda de observación
    c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(x + 182, y + 30, 50, fy - y - 30);
    for (let xx = x + 184; xx < x + 232; xx += 7) cyl(xx, y + 30, 2.4, fy - y - 30, '#6a665a', { r: 1 });
    vbox(x + 182, y + 26, 52, 5, '#4a473e', { screws: true }); vbox(x + 222, y + 70, 6, 10, '#3a3830');
    // franjas de peligro gastadas
    for (let i = 0; i < 9; i++) { vbox(x + 8 + i * 22, fy + 2, 11, 6, i % 3 ? '#c9a43a' : '#a8883a'); }
    glow(x + 150, y + 40, 60, 'rgba(160,110,255,.25)');
  },
  command(r, t) {
    const { x, y, w, fy } = r;
    // bastidor de monitores
    vbox(x + 34, y + 30, 176, 74, '#1e1f1c', { screws: true });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const mx = x + 40 + i * 56, my = y + 38 + j * 34;
      vbox(mx - 2, my - 2, 52, 30, '#2a2b27');
      const live = i === 2 && j === 0;
      R(mx, my, 48, 26, live ? '#2c3a2e' : '#14302a');
      if (live) { // cámara de la puerta: siluetas
        R(mx, my + 18, 48, 8, '#1e2620'); for (let k = 0; k < 4; k++) R(mx + 24 + k * 5, my + 9 + (k === 1 ? 4 : 0), 3, 9 - (k === 1 ? 4 : 0), '#0a0f0c');
        c.fillStyle = '#e06050'; c.font = '600 7px Barlow'; c.fillText('CAM 03 · REC', mx + 2, my + 7);
      } else { R(mx + 5, my + 6, 20 + i * 5, 1.6, 'rgba(160,240,210,.6)'); R(mx + 5, my + 11, 14 + j * 9, 1.6, 'rgba(160,240,210,.4)'); for (let k = 0; k < 5; k++) R(mx + 30 + k * 3, my + 20 - ((k * 7 + i * 3 + Math.floor(t * 2)) % 9), 2, 2 + ((k * 7 + i * 3 + Math.floor(t * 2)) % 9), 'rgba(160,240,210,.45)'); }
      screenFrame(mx, my, 48, 26, t + i + j);
      glow(mx + 24, my + 13, 34, 'rgba(120,220,190,.18)');
    }
    cable(x + 60, y + 104, x + 110, fy - 30, 14); cable(x + 150, y + 104, x + 200, fy - 4, 20, '#1a1814');
    // consola inclinada
    c.fillStyle = '#2e2d28'; c.beginPath(); c.moveTo(x + 30, fy - 30); c.lineTo(x + 220, fy - 30); c.lineTo(x + 214, fy - 40); c.lineTo(x + 36, fy - 40); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.9; c.stroke();
    vbox(x + 30, fy - 30, 190, 30, '#2a2925', { wear: true });
    for (let i = 0; i < 14; i++) { const col = ['#6fb3a6', '#e2a654', '#d0503f'][(i + Math.floor(t * 2)) % 3]; R(x + 40 + i * 12, fy - 37, 4, 2.4, col); }
    for (let i = 0; i < 6; i++) { c.fillStyle = '#6a665a'; ell(x + 50 + i * 26, fy - 18, 3.4, 3.4); c.fill(); line(x + 50 + i * 26, fy - 18, x + 50 + i * 26 + Math.cos(i + 1) * 3, fy - 18 + Math.sin(i + 1) * 3, '#1a1814', 1); }
    paper(x + 8, y + 40, 18, 24); vbox(x + 230, fy - 22, 8, 22, '#3a3830'); // taza y termo
    if (BK.arrival()) { glow(x + w - 22, y + 24, 40, 'rgba(255,60,40,.6)', 0.5 + 0.5 * Math.sin(t * 6)); vbox(x + w - 26, y + 18, 8, 8, '#a02a20'); }
  },
  radio(r, t) {
    const { x, y, w, fy } = r;
    // bastidor de radios militares apiladas
    vbox(x + 10, y + 28, 82, fy - y - 28, '#1e1d19', { screws: true });
    for (let j = 0; j < 4; j++) {
      vbox(x + 14, y + 34 + j * 22, 74, 20, j % 2 ? '#3a3e30' : '#33372a', { screws: true });
      for (let k = 0; k < 3; k++) { c.fillStyle = '#1a1814'; ell(x + 24 + k * 14, y + 44 + j * 22, 3.8, 3.8); c.fill(); c.fillStyle = '#8a8470'; ell(x + 23.4 + k * 14, y + 43.4 + j * 22, 1.4, 1.4); c.fill(); }
      vbox(x + 64, y + 38 + j * 22, 18, 12, '#141410');
      const v = Math.abs(Math.sin(t * (3 + j) + j)) * 9; R(x + 66, y + 48 + j * 22 - v, 2, v, '#e2a654'); R(x + 70, y + 48 + j * 22 - v * 0.6, 2, v * 0.6, '#e2a654'); R(x + 74, y + 48 + j * 22 - v * 0.8, 2, v * 0.8, '#e2a654');
      glow(x + 73, y + 44 + j * 22, 10, 'rgba(226,166,84,.4)');
    }
    // osciloscopio
    vbox(x + 106, y + 36, 78, 52, '#2a2b26', { screws: true });
    R(x + 110, y + 40, 70, 44, '#0c1810');
    c.strokeStyle = 'rgba(120,255,160,.15)'; c.lineWidth = 0.5; for (let i = 1; i < 6; i++) line(x + 110 + i * 11.7, y + 40, x + 110 + i * 11.7, y + 84, 'rgba(120,255,160,.12)', 0.5);
    c.strokeStyle = '#7ef0a0'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 66; i++) { const yy = y + 62 + Math.sin(i * 0.4 + t * 8) * 8 * Math.sin(t * 1.3 + i * 0.05); i ? c.lineTo(x + 112 + i, yy) : c.moveTo(x + 112, yy); } c.stroke();
    screenFrame(x + 110, y + 40, 70, 44, t, 'rgba(120,255,160,.08)');
    glow(x + 145, y + 62, 40, 'rgba(120,255,160,.18)');
    // mesa, micrófono y auriculares
    table(x + 100, fy - 28, w - 110, 24, '#3a3428');
    line(x + 150, fy - 28, x + 150, fy - 40, '#222', 2); c.fillStyle = '#2a2a2a'; ell(x + 150, fy - 43, 3, 4); c.fill(); c.fillStyle = '#4a4a44'; ell(x + 149, fy - 44, 1.2, 1.6); c.fill();
    c.strokeStyle = '#1a1a18'; c.lineWidth = 1.6; c.beginPath(); c.arc(x + 172, fy - 31, 6, Math.PI, 0); c.stroke(); vbox(x + 164, fy - 33, 4, 5, '#2a2a28'); vbox(x + 176, fy - 33, 4, 5, '#2a2a28');
    // mapa con chinchetas
    vbox(x + 190, y + 30, 38, 50, '#a8987a', { wear: true }); c.strokeStyle = 'rgba(60,80,110,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x + 194, y + 40); c.bezierCurveTo(x + 204, y + 50, x + 214, y + 44, x + 224, y + 60); c.moveTo(x + 192, y + 66); c.lineTo(x + 226, y + 58); c.stroke();
    for (let i = 0; i < 6; i++) { R(x + 194 + (i * 7) % 28, y + 36 + i * 7, 2.6, 2.6, '#d0503f'); }
    cable(x + w - 20, y, x + w - 20, y + 30, 0, '#1a1814', 2); cable(x + 88, y + 60, x + 106, y + 70, 10);
  },
  armory(r) {
    const { x, y, w, fy } = r;
    // armero con fusiles
    vbox(x + 12, y + 30, 120, 60, '#2c2922', { screws: true, wear: true });
    vbox(x + 12, y + 30, 120, 4, '#3a362e');
    for (let i = 0; i < 6; i++) {
      c.save(); c.translate(x + 22 + i * 19, y + 36); c.rotate(0.05);
      vbox(-1.5, 0, 3, 34, '#181712'); vbox(-2.5, 8, 5, 10, '#24221c'); vbox(-3, 30, 6, 16, '#4a3220'); R(-0.6, -3, 1.2, 4, '#111');
      c.restore();
    }
    vbox(x + 12, y + 80, 120, 6, '#3a362e');
    if (w < 200) { for (let i = 0; i < 2; i++) vbox(x + w - 38, fy - 18 - i * 18, 32, 17, '#3c4630', { screws: true }); return; }
    // estante de cargadores
    vbox(x + 140, y + 36, 80, 40, '#2a2721', { screws: true });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) vbox(x + 148 + i * 18, y + 42 + j * 16, 12, 9, '#191812');
    // cajas de munición
    for (let i = 0; i < 4; i++) { const bx = x + 150 + (i % 2) * 34, by = fy - 18 - Math.floor(i / 2) * 18; vbox(bx, by, 32, 17, '#3c4630', { screws: true }); vbox(bx + 12, by - 2, 8, 3, '#2a2a24'); c.fillStyle = '#d8d0a0'; c.font = '600 7px Barlow'; c.fillText('7.62', bx + 8, by + 11); }
    // banco de limpieza
    table(x + 60, fy - 26, 70, 22, '#3a3428');
    vbox(x + 70, fy - 30, 30, 4, '#1a1814'); vbox(x + 92, fy - 30, 8, 4, '#d7b54a'); glow(x + 96, fy - 28, 12, 'rgba(255,220,120,.5)');
    paper(x + 106, fy - 32, 14, 6, '#c8c0a0');
  },
  workshop(r, t) {
    const { x, y, w, fy } = r;
    // panel perforado con herramientas
    vbox(x + 14, y + 30, 100, 56, '#4a3f30', { wear: true });
    c.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) c.fillRect(x + 18 + i * 8, y + 34 + j * 8.5, 1.2, 1.2);
    // llave, martillo, sierra, alicates, destornilladores
    vbox(x + 22, y + 40, 3, 20, '#7a7a74'); vbox(x + 19, y + 38, 9, 4, '#7a7a74');
    vbox(x + 38, y + 38, 16, 4, '#5a5a56'); vbox(x + 44, y + 42, 3, 16, '#6a4a2a');
    c.fillStyle = '#8a8a84'; c.beginPath(); c.moveTo(x + 60, y + 42); c.lineTo(x + 80, y + 42); c.lineTo(x + 80, y + 50); c.lineTo(x + 62, y + 48); c.fill(); vbox(x + 78, y + 40, 6, 12, '#6a3a22');
    line(x + 90, y + 40, x + 94, y + 58, '#9a2a20', 2.5); line(x + 96, y + 40, x + 92, y + 58, '#9a2a20', 2.5);
    for (let i = 0; i < 4; i++) { vbox(x + 28 + i * 7, y + 64, 3, 6, ['#c0392b', '#2a6ab0', '#d0a030', '#3a8a3a'][i]); line(x + 29.5 + i * 7, y + 70, x + 29.5 + i * 7, y + 78, '#9a9a94', 1); }
    vbox(x + 70, y + 64, 22, 10, '#2a2a28'); // caja de puntas
    // moto a medio reparar
    puddle(x + 150, fy, 60);
    c.strokeStyle = '#121110'; c.lineWidth = 4; ell(x + 150, fy - 14, 13, 13); c.stroke(); ell(x + 208, fy - 14, 13, 13); c.stroke();
    c.strokeStyle = '#4a4a46'; c.lineWidth = 0.6; for (const wx of [150, 208]) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; line(x + wx, fy - 14, x + wx + Math.cos(a) * 11, fy - 14 + Math.sin(a) * 11, '#4a4a46', 0.5); }
    c.strokeStyle = '#2a2a28'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 150, fy - 14); c.lineTo(x + 172, fy - 36); c.lineTo(x + 198, fy - 34); c.lineTo(x + 208, fy - 14); c.moveTo(x + 172, fy - 36); c.lineTo(x + 166, fy - 48); c.stroke();
    line(x + 160, fy - 50, x + 172, fy - 48, '#1a1a18', 2.5);
    c.fillStyle = '#7a3424'; c.beginPath(); c.moveTo(x + 176, fy - 34); c.quadraticCurveTo(x + 186, fy - 42, x + 198, fy - 34); c.lineTo(x + 196, fy - 24); c.lineTo(x + 178, fy - 24); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.9; c.stroke();
    c.fillStyle = 'rgba(255,230,200,.18)'; c.fillRect(x + 180, fy - 36, 10, 1.4);
    vbox(x + 170, fy - 28, 12, 10, '#2e2e2c'); for (let k = 0; k < 3; k++) R(x + 171, fy - 26 + k * 3, 10, 1, '#4a4a46');
    // banco de trabajo con tornillo
    table(x + 20, fy - 28, 90, 24, '#4a3a26');
    vbox(x + 30, fy - 38, 16, 10, '#55524a', { screws: true }); vbox(x + 26, fy - 34, 4, 4, '#3a3a36');
    vbox(x + 60, fy - 32, 18, 4, '#3a3a36'); vbox(x + 84, fy - 36, 10, 8, '#a02a20');
    drum(x + 116, fy - 26, 14, 26, '#3a5a3a');
    vbox(x + 226, y + 20, 18, 14, '#2a2620'); cable(x + 235, y + 20, x + 235, y + 11, 0);
  },
  storage(r) {
    const { x, y, w, fy } = r, g = rng(hash(r.id + 's'));
    for (let s = 0; s < Math.floor(w / 80); s++) {
      const sx = x + 14 + s * 80;
      vbox(sx, y + 30, 3, fy - y - 30, '#5a564a'); vbox(sx + 66, y + 30, 3, fy - y - 30, '#5a564a');
      for (let lv = 0; lv < 3; lv++) {
        const yy = y + 56 + lv * 30; vbox(sx, yy, 69, 3, '#5a564a');
        let bx = sx + 4;
        while (bx < sx + 60) {
          const bw = 10 + g() * 14, bh = 10 + g() * 14, kind = g();
          if (kind < 0.35) crateW(bx, yy - bh, bw, bh, ['#6a5a40', '#5a4a34', '#7a6a4a'][Math.floor(g() * 3)]);
          else if (kind < 0.6) { vbox(bx, yy - bh, bw, bh, ['#3c4630', '#3a4a52'][Math.floor(g() * 2)], { screws: true }); }
          else if (kind < 0.8) { for (let k = 0; k < Math.floor(bw / 5); k++) cyl(bx + k * 5, yy - bh * 0.8, 4.4, bh * 0.8, ['#8a3a2a', '#a8884a', '#5a6a4a'][Math.floor(g() * 3)], { r: 1.2 }); }
          else { blanket(bx, yy - bh * 0.7, bw, bh * 0.7, ['#5a5040', '#4a4a3a'][Math.floor(g() * 2)]); }
          bx += bw + 2;
        }
      }
      paper(sx + 24, y + 32, 16, 10, '#d8cfb0');
    }
    for (let i = 0; i < 2; i++) drum(x + w - 40 - i * 22, fy - 28, 18, 28, i ? '#3a4246' : '#5a3a2a');
    crateW(x + w - 86, fy - 18, 22, 18);
  },
  dorm(r, t) {
    const { x, y, w, fy } = r;
    const cols = ['#6a3a32', '#3a4a5a', '#4a5a3a', '#6a5a3a', '#5a4a6a'];
    let i = 0;
    for (let bx = 14; bx + 80 <= w - (r.tier >= 2 ? 34 : 6); bx += 96, i++) {
      const X = x + bx;
      // litera de tubo
      cyl(X, fy - 80, 4, 80, '#5a564a', { r: 1.5 }); cyl(X + 76, fy - 80, 4, 80, '#5a564a', { r: 1.5 });
      for (const ly of [fy - 26, fy - 68]) {
        vbox(X, ly, 80, 7, '#4a473e', { screws: true });
        vbox(X + 2, ly - 6, 76, 7, '#cfc6ae', { wear: true });         // colchón
        blanket(X + 26, ly - 8, 52, 8, cols[(i + (ly < fy - 40 ? 2 : 0)) % 5]);
        c.fillStyle = '#e8dfca'; c.beginPath(); c.roundRect(X + 4, ly - 9, 16, 6, 3); c.fill(); c.strokeStyle = 'rgba(12,9,6,.6)'; c.lineWidth = 0.7; c.stroke(); // almohada
      }
      for (let k = 0; k < 4; k++) vbox(X + 72, fy - 60 + k * 9, 8, 1.6, '#6a665a'); // escalerilla
      // efectos personales bajo la cama
      if (i % 2 === 0) vbox(X + 8, fy - 12, 22, 12, '#5a4a30', { screws: true }); else blanket(X + 10, fy - 8, 20, 8, '#4a5a4a');
      if (i % 3 === 1) paper(X + 30, fy - 64 - 20, 10, 12, '#e0d6bc'); // foto pegada
    }
    if (r.tier >= 2) {
      c.fillStyle = 'rgba(120,90,70,.78)';
      for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + w - 30 + k * 5, y + 22); c.quadraticCurveTo(x + w - 28 + k * 5 + Math.sin(t + k) * 2, y + 80, x + w - 30 + k * 5, fy); c.lineTo(x + w - 26 + k * 5, fy); c.lineTo(x + w - 26 + k * 5, y + 22); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.22)'; for (let k = 0; k < 5; k++) c.fillRect(x + w - 27 + k * 5, y + 22, 1.2, fy - y - 22);
      pipe(x + 10, y + 22, x + w - 6, y + 22, 2, '#6a665a', false);
    }
  },
  meeting(r, t) {
    const { x, y, w, fy } = r;
    table(x + 20, fy - 26, 150, 22, '#4a3a2a');
    for (let i = 0; i < 5; i++) chair(x + 30 + i * 30, fy, 1, '#2e2a24');
    // Muro de los Ausentes
    vbox(x + 18, y + 30, 150, 64, '#2a2520', { wear: true });
    c.fillStyle = '#c8bb98'; c.font = '600 8px "Barlow Condensed"'; c.fillText('LOS AUSENTES', x + 66, y + 40);
    const g = rng(99);
    for (let i = 0; i < 14; i++) { const px = x + 24 + (i % 7) * 20, py = y + 46 + Math.floor(i / 7) * 22; c.save(); c.translate(px + 7, py + 9); c.rotate((g() - 0.5) * 0.12); vbox(-7, -9, 14, 18, '#cfc4a8'); R(-5, -7, 10, 10, ['#5a5048', '#6a5a4a', '#4a4a4a'][Math.floor(g() * 3)]); c.fillStyle = 'rgba(40,30,20,.5)'; c.fillRect(-5, 5, 9, 0.8); c.restore(); }
    for (let i = 0; i < 5; i++) { const cx = x + 30 + i * 30; vbox(cx, y + 96, 3, 6, '#e8dcc0'); c.fillStyle = '#ffd890'; ell(cx + 1.5, y + 94.5, 1, 1.8); c.fill(); glow(cx + 1.5, y + 94, 12, 'rgba(255,190,100,.6)', 0.6 + Math.sin(t * 9 + i) * 0.3); c.fillStyle = 'rgba(230,220,200,.5)'; c.fillRect(cx - 1, y + 102, 5, 1); }
    vbox(x + 186, y + 30, 40, 54, '#c9c2b0', { wear: true }); c.fillStyle = '#3a3a3a'; c.font = '600 6px Barlow'; c.fillText('ACTA 41', x + 192, y + 40); for (let i = 0; i < 5; i++) R(x + 191, y + 45 + i * 6, 28 - i * 3, 1.5, '#666');
    c.fillStyle = '#8a2a20'; c.fillRect(x + 205, y + 28, 2, 3);
  },
  kitchen(r, t) {
    const { x, y, w, fy } = r;
    // encimera con fogones
    vbox(x + 14, fy - 32, 110, 32, '#3e3a32', { wear: true }); vbox(x + 12, fy - 35, 114, 4, '#8a8a80');
    for (let i = 0; i < 3; i++) { vbox(x + 20 + i * 34, fy - 26, 28, 20, '#2e2b26', { screws: true }); R(x + 30 + i * 34, fy - 17, 8, 2, '#1a1814'); }
    for (let i = 0; i < 3; i++) {
      const px = x + 24 + i * 34;
      glow(px + 11, fy - 36, 12, 'rgba(255,120,40,.5)', 0.6 + Math.sin(t * 8 + i) * 0.3);
      cyl(px, fy - 46, 22, 11, i === 1 ? '#6a4a3a' : '#7a7a74', { r: 1.5 }); vbox(px - 2, fy - 48, 26, 3, '#8a8a84'); vbox(px + 22, fy - 44, 5, 2, '#2a2a28');
    }
    // campana de extracción con conducto
    c.fillStyle = '#3a3832'; c.beginPath(); c.moveTo(x + 10, y + 40); c.lineTo(x + 128, y + 40); c.lineTo(x + 112, y + 24); c.lineTo(x + 26, y + 24); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.9; c.stroke();
    c.fillStyle = 'rgba(255,240,210,.08)'; c.fillRect(x + 26, y + 25, 86, 1.4);
    vbox(x + 58, y + 11, 22, 14, '#3a3832');
    c.fillStyle = 'rgba(30,20,10,.35)'; c.fillRect(x + 14, y + 38, 110, 2); // grasa
    c.fillStyle = 'rgba(220,220,210,.12)'; for (let i = 0; i < 8; i++) { const ph = (t * 0.6 + i * 0.13) % 1; ell(x + 35 + (i % 3) * 34 + Math.sin(ph * 6 + i) * 4, fy - 52 - ph * 40, 3 + ph * 8, 3 + ph * 6); c.fill(); }
    // fregadero y armario
    vbox(x + 140, fy - 32, 84, 32, '#3e3a32', { wear: true }); vbox(x + 138, fy - 35, 88, 4, '#8a8a80');
    R(x + 170, fy - 35, 26, 3, '#1e1e1c'); pipe(x + 192, fy - 46, x + 192, fy - 35, 2, '#9a9a94', false); line(x + 192, fy - 46, x + 186, fy - 46, '#9a9a94', 2);
    for (let k = 0; k < 2; k++) { R(x + 146 + k * 40, fy - 26, 34, 22, 'rgba(0,0,0,.12)'); R(x + 160 + k * 40, fy - 18, 6, 1.6, '#8a8a80'); }
    // estante con tarros
    vbox(x + 140, y + 58, 84, 3, '#5a564a');
    for (let i = 0; i < 7; i++) { const jc = ['#8a6a3a', '#6a3a2a', '#9a8a5a', '#4a5a3a'][i % 4]; cyl(x + 144 + i * 11, y + 46, 8, 12, jc, { r: 2 }); vbox(x + 144 + i * 11, y + 44, 8, 3, '#6a6a62'); }
    // utensilios colgados
    for (let i = 0; i < 4; i++) { line(x + 150 + i * 18, y + 18, x + 150 + i * 18, y + 30, '#555', 1); c.fillStyle = '#262624'; ell(x + 150 + i * 18, y + 34, 6, 4); c.fill(); c.fillStyle = 'rgba(255,240,220,.15)'; ell(x + 148 + i * 18, y + 32.5, 3, 1.2); c.fill(); }
    // sacos y cubo
    blanket(x + 128, fy - 14, 12, 14, '#8a7a5a'); cyl(x + w - 30, fy - 16, 14, 16, '#5a6064', { r: 2 });
  },
  mess(r, t) {
    const { x, y, w, fy } = r;
    for (let k = 0; k < Math.max(1, Math.round((w - 30) / 120)); k++) {
      const X = x + 26 + k * 120;
      table(X, fy - 24, 96, 20, '#4a3a2a');
      plank(X - 6, fy - 12, 108, 4, '#3a2e22'); vbox(X + 4, fy - 8, 3, 8, '#2a2218'); vbox(X + 92, fy - 8, 3, 8, '#2a2218');
      for (let i = 0; i < 3; i++) { cyl(X + 12 + i * 28, fy - 28, 12, 4, '#9a9a90', { r: 2 }); c.fillStyle = '#6a4a2a'; ell(X + 18 + i * 28, fy - 27.5, 4, 1); c.fill(); vbox(X + 26 + i * 28, fy - 30, 3, 6, '#7a7a74'); }
    }
    // tablón de avisos y dibujos
    vbox(x + 20, y + 30, 60, 42, '#5a4630', { wear: true });
    for (let i = 0; i < 5; i++) paper(x + 24 + (i % 3) * 18, y + 34 + Math.floor(i / 3) * 18, 14, 14, ['#d8cfb0', '#c9b88a', '#e0d8c0'][i % 3]);
    // pizarra del menú
    vbox(x + 178, y + 32, 54, 30, '#4a3a2a'); R(x + 181, y + 35, 48, 24, '#1e2420');
    c.fillStyle = '#e8dcc0'; c.font = '600 9px "Barlow Condensed"'; c.fillText('MENÚ DÍA 412', x + 183, y + 44); c.fillText('Guiso de lentejas', x + 183, y + 55);
    c.fillStyle = 'rgba(232,220,192,.12)'; c.fillRect(x + 182, y + 47, 40, 1);
  },
  library(r, t) {
    const { x, y, w, fy } = r, g = rng(5);
    for (const sx of [x + 10, x + w - 66]) {
      plank(sx, y + 24, 58, fy - y - 24, '#3a2a1c');
      R(sx + 3, y + 26, 52, fy - y - 28, 'rgba(0,0,0,.35)');
      for (let lv = 0; lv < 4; lv++) {
        const yy = y + 50 + lv * 26; plank(sx, yy, 58, 3, '#4a3424');
        let bx = sx + 3;
        while (bx < sx + 54) {
          const bw = 3 + g() * 4, bh = 14 + g() * 8, lean = g() < 0.08;
          const col = ['#6a2a22', '#2a4a3a', '#8a6a3a', '#3a3a5a', '#7a6a5a', '#4a3a2a'][Math.floor(g() * 6)];
          if (lean) { c.save(); c.translate(bx, yy); c.rotate(0.25); vbox(0, -bh, bw, bh, col); c.restore(); bx += bw + 3; continue; }
          vbox(bx, yy - bh, bw, bh, col); c.fillStyle = 'rgba(230,200,140,.3)'; c.fillRect(bx + 0.6, yy - bh + 3, bw - 1.2, 0.7); c.fillRect(bx + 0.6, yy - 4, bw - 1.2, 0.7);
          bx += bw + 0.6;
        }
      }
    }
    // tablón de investigación
    plank(x + 82, y + 28, 74, 46, '#6a4a2e');
    const pts = [[90, 34], [120, 38], [140, 52], [100, 60], [130, 64]];
    pts.forEach(([a, b]) => paper(x + a, y + b, 11, 8));
    c.strokeStyle = '#b03020'; c.lineWidth = 0.8; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(x + a + 5, y + b + 4) : c.moveTo(x + a + 5, y + b + 4)); c.stroke();
    // escritorio con lámpara de banquero
    table(x + 86, fy - 26, 70, 22, '#4a3a2a');
    vbox(x + 140, fy - 36, 4, 10, '#2a3a2a'); c.fillStyle = '#2a5a3a'; c.beginPath(); c.moveTo(x + 133, fy - 36); c.lineTo(x + 151, fy - 36); c.lineTo(x + 147, fy - 43); c.lineTo(x + 137, fy - 43); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.8; c.stroke();
    c.fillStyle = 'rgba(255,250,220,.25)'; c.fillRect(x + 138, fy - 42, 8, 1.2);
    glow(x + 142, fy - 30, 30, 'rgba(255,210,140,.45)');
    vbox(x + 102, fy - 30, 20, 4, '#e8e0cc'); R(x + 104, fy - 31, 10, 1, '#333'); vbox(x + 98, fy - 34, 8, 4, '#6a2a22');
    chair(x + 118, fy, -1, '#2a2620');
  },
  infirmary(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < Math.max(1, Math.floor((w - 56) / 89)); i++) {
      const bx = x + 16 + i * 92;
      // cama hospitalaria con barandilla
      cyl(bx + 2, fy - 18, 3, 18, '#8a8e88', { r: 1 }); cyl(bx + 64, fy - 18, 3, 18, '#8a8e88', { r: 1 });
      c.fillStyle = '#2a2a28'; ell(bx + 3.5, fy - 1.5, 2, 2); c.fill(); ell(bx + 65.5, fy - 1.5, 2, 2); c.fill();
      vbox(bx, fy - 22, 70, 5, '#9a9e98', { screws: true });
      vbox(bx, fy - 28, 70, 6, '#e2e6e2'); blanket(bx + 22, fy - 30, 48, 6, '#8aa6a8');
      c.fillStyle = '#f2f2ee'; c.beginPath(); c.roundRect(bx + 3, fy - 32, 16, 5, 2.5); c.fill(); c.strokeStyle = 'rgba(12,9,6,.5)'; c.lineWidth = 0.6; c.stroke();
      cyl(bx, fy - 36, 4, 14, '#9a9e98', { r: 1.5 });
      line(bx + 30, fy - 34, bx + 60, fy - 34, '#9a9e98', 1.2); line(bx + 30, fy - 34, bx + 30, fy - 28, '#9a9e98', 1); line(bx + 60, fy - 34, bx + 60, fy - 28, '#9a9e98', 1);
      // gotero
      cyl(bx + 66, fy - 66, 2, 66, '#9a9e98', { r: 1 }); line(bx + 60, fy - 66, bx + 74, fy - 66, '#9a9e98', 1.5);
      c.fillStyle = 'rgba(205,225,235,.65)'; c.beginPath(); c.roundRect(bx + 62, fy - 64, 8, 13, 2); c.fill(); c.strokeStyle = 'rgba(12,9,6,.5)'; c.lineWidth = 0.6; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(bx + 63, fy - 62, 1.2, 9);
      line(bx + 66, fy - 51, bx + 50, fy - 28, 'rgba(210,225,235,.45)', 0.7);
    }
    // monitor de constantes
    vbox(x + 12, y + 32, 58, 36, '#2a2e2c', { screws: true });
    R(x + 14, y + 34, 54, 32, '#08100c'); c.strokeStyle = '#6ff09a'; c.lineWidth = 1.2; c.beginPath();
    for (let i = 0; i <= 50; i++) { const ph = ((i + t * 40) % 50); const yy = y + 52 + (ph > 30 && ph < 34 ? (ph - 30 < 1 ? 6 : ph - 30 < 2 ? -12 : 4) : 0); i ? c.lineTo(x + 16 + i, yy) : c.moveTo(x + 16, yy); }
    c.stroke(); c.fillStyle = '#e06050'; c.font = '600 8px Barlow'; c.fillText('39.2°', x + 46, y + 42);
    screenFrame(x + 14, y + 34, 54, 32, t, 'rgba(110,240,150,.06)');
    glow(x + 40, y + 50, 30, 'rgba(110,240,150,.2)');
    // botiquín de pared
    vbox(x + w - 54, y + 30, 42, 60, '#c8ccc4', { screws: true, wear: true });
    R(x + w - 52, y + 32, 38, 56, 'rgba(180,210,220,.12)'); line(x + w - 33, y + 32, x + w - 33, y + 88, 'rgba(12,9,6,.5)', 0.8);
    vbox(x + w - 40, y + 40, 14, 4, '#c0392b'); vbox(x + w - 35, y + 35, 4, 14, '#c0392b');
    for (let i = 0; i < 3; i++) { vbox(x + w - 50, y + 60 + i * 9, 34, 2, '#8a8e86'); for (let k = 0; k < 4; k++) cyl(x + w - 48 + k * 8, y + 54 + i * 9, 4, 6, ['#e8e4d8', '#c89a5a', '#8ab0c8'][(i + k) % 3], { r: 1 }); }
    c.fillStyle = '#c0392b'; c.font = '600 8px Barlow'; c.fillText('18 dosis', x + w - 50, y + 88);
    drum(x + w - 76, fy - 16, 12, 16, '#c8ccc4');
  },
  lab(r, t) {
    const { x, y, w, fy } = r;
    // celda de contención con K-7
    const cx = x + w - 104;
    c.fillStyle = 'rgba(40,70,46,.45)'; c.fillRect(cx, y + 24, 92, fy - y - 24);
    const lunge = Math.max(0, Math.sin(t * 0.7)) ** 12;
    const kx = cx + 58 - lunge * 26;
    line(cx + 90, fy - 30, kx + 4, fy - 26, '#555', 1.5);
    if (BK.S.flags.k7) BK.drawPerson(c, kx, fy, { skin: '#8fa07e', hair: '#1e1c18', hs: 'long', shirt: '#5a4a4a', pants: '#2a2622', acc: [] }, { dir: -1, ph: t * 0.8, pose: lunge > 0.3 ? 'walk' : 'stand' });
    vbox(kx - 1, fy - 22, 3, 2, '#d7b54a');
    c.fillStyle = 'rgba(180,255,190,.07)'; c.fillRect(cx, y + 24, 92, fy - y - 24);
    vbox(cx - 3, y + 20, 98, 5, '#4a504a', { screws: true }); vbox(cx - 3, fy - 4, 98, 4, '#4a504a');
    for (const px of [cx - 3, cx + 46, cx + 92]) vbox(px, y + 24, 3, fy - y - 28, '#5a605a');
    c.strokeStyle = 'rgba(200,255,210,.3)'; c.lineWidth = 1; c.strokeRect(cx, y + 24, 92, fy - y - 24);
    line(cx + 10, y + 34, cx + 26, y + 80, 'rgba(255,255,255,.18)', 2); line(cx + 54, y + 30, cx + 64, y + 56, 'rgba(255,255,255,.12)', 1.4);
    if (lunge > 0.5) { c.strokeStyle = `rgba(255,255,255,${lunge * 0.4})`; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 4, fy - 40); c.lineTo(cx + 14, fy - 46); c.lineTo(cx + 8, fy - 54); c.stroke(); }
    c.fillStyle = '#c9a43a'; c.font = '700 9px "Barlow Condensed"'; c.fillText('K-7', cx + 4, y + 34);
    glow(cx + 46, y + 70, 70, 'rgba(140,255,150,.18)');
    // poyata con campana extractora
    vbox(x + 14, fy - 28, 120, 28, '#3a403a', { screws: true }); vbox(x + 12, fy - 31, 124, 4, '#1a1e1a');
    for (let k = 0; k < 3; k++) { R(x + 20 + k * 38, fy - 22, 32, 18, 'rgba(0,0,0,.14)'); R(x + 32 + k * 38, fy - 14, 8, 1.4, '#8a8e86'); }
    vbox(x + 20, y + 22, 70, 6, '#4a504a'); vbox(x + 18, y + 26, 74, 40, '#2a302a', { screws: true });
    R(x + 22, y + 30, 66, 32, 'rgba(160,220,180,.14)'); line(x + 26, y + 32, x + 40, y + 60, 'rgba(255,255,255,.14)', 1.5);
    for (let i = 0; i < 4; i++) {
      const fx = x + 30 + i * 24; c.fillStyle = ['#7ef0a0', '#e2a654', '#9b88c9', '#d0503f'][i]; c.globalAlpha = 0.65;
      c.beginPath(); c.moveTo(fx, fy - 31); c.lineTo(fx + 10, fy - 31); c.lineTo(fx + 7, fy - 40); c.lineTo(fx + 7, fy - 46); c.lineTo(fx + 3, fy - 46); c.lineTo(fx + 3, fy - 40); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(220,240,230,.6)'; c.lineWidth = 0.7; c.stroke();
      if (i === 0) { const b = (t * 2) % 1; c.fillStyle = 'rgba(200,255,210,.7)'; ell(fx + 5, fy - 33 - b * 14, 1.2, 1.2); c.fill(); }
    }
    vbox(x + 104, fy - 46, 8, 15, '#22251f'); vbox(x + 100, fy - 50, 16, 4, '#2e322a'); cyl(x + 116, fy - 42, 10, 11, '#d8dcd4', { r: 2 });
    c.fillStyle = '#c9a43a'; c.beginPath(); c.moveTo(x + 112, y + 68); c.lineTo(x + 124, y + 88); c.lineTo(x + 100, y + 88); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.8; c.stroke(); c.fillStyle = '#111'; c.font = '700 11px Barlow'; c.fillText('!', x + 110, y + 86);
    pipe(x + 54, y + 11, x + 54, y + 22, 6, '#4a504a', false);
  },
  research(r, t) {
    const { x, y, w, fy } = r;
    vbox(x + 12, y + 26, 104, 58, '#8a8a84', { screws: true }); R(x + 14, y + 28, 100, 54, '#dcdcd4');
    c.strokeStyle = '#2a3a6a'; c.lineWidth = 0.9;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + 20, y + 36 + i * 8); for (let k = 0; k < 8; k++) c.lineTo(x + 22 + k * 11, y + 36 + i * 8 + Math.sin(k * 3 + i) * 2); c.stroke(); }
    c.strokeStyle = '#b03020'; c.beginPath(); c.arc(x + 88, y + 52, 10, 0, 7); c.stroke();
    c.fillStyle = 'rgba(80,90,110,.12)'; c.fillRect(x + 30, y + 30, 50, 20); // borrado
    table(x + 130, fy - 28, 96, 24, '#3a3830');
    for (let i = 0; i < 2; i++) { vbox(x + 140 + i * 40, fy - 52, 30, 22, '#1e211e', { screws: true }); R(x + 142 + i * 40, fy - 50, 26, 17, '#1e3448'); for (let k = 0; k < 4; k++) R(x + 144 + i * 40, fy - 47 + k * 4, 8 + ((k * 5 + i * 3) % 12), 1.2, 'rgba(160,210,255,.5)'); screenFrame(x + 142 + i * 40, fy - 50, 26, 17, t + i, 'rgba(140,190,255,.08)'); glow(x + 155 + i * 40, fy - 41, 24, 'rgba(140,190,255,.2)'); vbox(x + 152 + i * 40, fy - 30, 6, 2, '#2a2620'); }
    vbox(x + w - 30, y + 26, 20, fy - y - 26, '#1a1c1a', { screws: true }); for (let i = 0; i < 10; i++) { const on = Math.sin(t * 5 + i * 2) > 0; R(x + w - 26, y + 32 + i * 9, 3, 2, on ? '#6ff09a' : '#2a3a2a'); R(x + w - 20, y + 31 + i * 9, 8, 4, '#111311'); if (on && i % 3 === 0) glow(x + w - 24.5, y + 33 + i * 9, 5, 'rgba(110,240,150,.7)'); }
    cable(x + w - 30, y + 60, x + 200, fy - 30, 16);
    paper(x + 120, y + 30, 24, 18, '#c9c0a8');
  },
  gym(r, t) {
    const { x, y, w, fy } = r;
    plank(x + 10, fy - 4, w - 20, 4, '#2a3a2a');
    // saco de boxeo
    line(x + 120, y + 11, x + 120, y + 26, '#555', 1.5); line(x + 116, y + 26, x + 124, y + 26, '#555', 1.5);
    c.save(); c.translate(x + 120, y + 26); c.rotate(Math.sin(t * 2.4) * 0.12);
    const sg = gcache('saco', () => { const g = c.createLinearGradient(-9, 0, 9, 0); g.addColorStop(0, '#3a160f'); g.addColorStop(0.35, '#7a3428'); g.addColorStop(1, '#2a0e08'); return g; });
    c.fillStyle = sg; c.beginPath(); c.roundRect(-9, 0, 18, 46, 7); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.9; c.stroke();
    R(-9, 8, 18, 2.5, '#3a1610'); R(-9, 36, 18, 2.5, '#3a1610'); c.fillStyle = 'rgba(160,160,150,.5)'; c.fillRect(-3, 20, 6, 4); // cinta
    c.restore();
    // rack de pesas
    vbox(x + 20, y + 40, 4, fy - y - 40, '#4a463c'); vbox(x + 60, y + 40, 4, fy - y - 40, '#4a463c'); vbox(x + 20, y + 40, 44, 3, '#6a665a');
    for (let i = 0; i < 3; i++) { cyl(x + 22, fy - 30 - i * 18, 40, 3, '#8a8a84', { r: 1 }); for (const px of [24, 56]) { c.fillStyle = '#161616'; ell(x + px, fy - 28.5 - i * 18, 3, 6.5); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; ell(x + px - 1, fy - 31 - i * 18, 1, 2.5); c.fill(); } }
    // banco
    vbox(x + 80, fy - 16, 36, 5, '#3a2a24'); vbox(x + 84, fy - 11, 3, 11, '#3a3a34'); vbox(x + 108, fy - 11, 3, 11, '#3a3a34');
    if (w < 200) return;
    // maniquí de entrenamiento
    vbox(x + 170, fy - 60, 6, 60, '#5a4a36'); c.fillStyle = '#8a7a5a'; c.beginPath(); c.roundRect(x + 160, fy - 76, 26, 30, 8); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.9; c.stroke(); ell(x + 173, fy - 84, 7, 8); c.fill(); c.stroke();
    for (let i = 0; i < 5; i++) line(x + 164 + i * 4, fy - 70 + i * 3, x + 170 + i * 4, fy - 66 + i * 3, '#3a2a1a', 1);
    vbox(x + 164, fy - 4, 18, 4, '#3a3a34');
  },
  greenhouse(r, t) {
    const { x, y, w, fy } = r, g = rng(11);
    for (let i = 0; i < 5; i++) { const lx = x + 40 + i * ((w - 80) / 4); line(lx - 14, y + 11, lx - 14, y + 16, '#2a2a28', 1); line(lx + 14, y + 11, lx + 14, y + 16, '#2a2a28', 1); vbox(lx - 20, y + 16, 40, 4, '#2a2a28'); R(lx - 18, y + 20, 36, 2, '#ff9ad8'); glow(lx, y + 24, 60, 'rgba(255,90,200,.22)', 0.9 + Math.sin(t * 2 + i) * 0.05); }
    for (let tier = 0; tier < 2; tier++) {
      const yy = tier ? fy - 20 : y + 74;
      vbox(x + 14, yy, w - 28, 6, '#d8d8d4'); pipe(x + 14, yy + 7.5, x + w - 14, yy + 7.5, 3, '#2a5a7a', false);
      for (let px = x + 22; px < x + w - 22; px += 14) {
        const h2 = 12 + g() * 14, sway = Math.sin(t * 1.2 + px) * 1.2;
        const leaf = ['#4a7a3a', '#5a8a3a', '#3a6a3a'][Math.floor(g() * 3)];
        line(px, yy, px + sway * 0.5, yy - h2 * 0.8, T2(leaf, -0.3), 1);
        c.fillStyle = T2(leaf, -0.25); ell(px + 1 + sway, yy - h2 * 0.55, 6, h2 * 0.6); c.fill();
        c.fillStyle = leaf; ell(px - 0.5 + sway, yy - h2 * 0.62, 5, h2 * 0.5); c.fill();
        c.fillStyle = T2(leaf, 0.25); ell(px - 2 + sway, yy - h2 * 0.8, 2.2, h2 * 0.22); c.fill();
        c.fillStyle = T2(leaf, -0.1); ell(px - 4 + sway, yy - h2 * 0.3, 4, 5); c.fill();
        if (g() < 0.4) { c.fillStyle = '#c0392b'; ell(px + 3 + sway, yy - h2 * 0.4, 2.2, 2.2); c.fill(); c.fillStyle = 'rgba(255,220,220,.6)'; c.fillRect(px + 2.2 + sway, yy - h2 * 0.4 - 1.2, 0.9, 0.9); }
      }
      if (!tier) { vbox(x + 14, yy + 9, 3, fy - yy - 9, '#5a564a'); vbox(x + w - 17, yy + 9, 3, fy - yy - 9, '#5a564a'); }
    }
    c.fillStyle = 'rgba(220,240,255,.06)'; for (let i = 0; i < 20; i++) { const ph = (t * 0.2 + i * 0.05) % 1; ell(x + (i * 37) % w, fy - ph * 100, 6, 4); c.fill(); }
    puddle(x + 30, fy, 40, 'rgba(60,90,110,.35)');
  },
  power(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < Math.max(1, Math.floor(w / 150)); i++) {
      const gx = x + 20 + i * 150;
      genset(gx, fy, t, i);
      pipe(gx + 35, y + 14, gx + 35, fy - 62, 9, '#3a362e'); vbox(gx + 28, fy - 66, 14, 5, '#3a362e');
      c.fillStyle = 'rgba(120,120,110,.12)'; for (let k = 0; k < 4; k++) { const ph = (t * 0.4 + k * 0.25 + i * 0.1) % 1; ell(gx + 35, y + 30 - ph * 10, 6 + ph * 10, 4); c.fill(); }
      glow(gx + 60, fy - 40, 50, 'rgba(255,200,100,.1)', 0.8 + Math.sin(t * 20) * 0.2);
    }
    if (w < 480) return;
    // baterías
    const bx = x + 330;
    vbox(bx, fy - 74, 150, 74, '#262620', { screws: true });
    for (let i = 0; i < 6; i++) { vbox(bx + 6 + i * 24, fy - 66, 18, 58, '#1a1a16'); const lvl = [0.9, 0.85, 0.8, 0.7, 0.62, 0.4][i]; R(bx + 9 + i * 24, fy - 12 - 50 * lvl, 12, 50 * lvl, lvl < 0.5 ? '#e2a654' : '#6fb3a6'); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(bx + 10 + i * 24, fy - 62, 2, 50); }
    vbox(bx + 20, y + 28, 120, 34, '#1a1a16', { screws: true });
    for (let i = 0; i < 3; i++) { c.fillStyle = '#d8d0b0'; c.beginPath(); c.arc(bx + 40 + i * 40, y + 52, 13, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.8; c.stroke(); const a = Math.PI + 0.6 + i * 0.5 + Math.sin(t * 1.5 + i) * 0.15; line(bx + 40 + i * 40, y + 52, bx + 40 + i * 40 + Math.cos(a) * 11, y + 52 + Math.sin(a) * 11, i === 2 ? '#c0402f' : '#2a2620', 1.2); }
    if (Math.random() < 0.05 * BK.S.speed) glow(x + 300 + Math.random() * 20, fy - 50, 20, 'rgba(180,220,255,.9)');
  },
  vent(r, t) {
    const { x, y, w, fy } = r;
    c.fillStyle = '#1a1b18'; ell(x + 80, y + 76, 52, 52); c.fill();
    c.save(); c.translate(x + 80, y + 76); c.rotate(t * 7);
    for (let i = 0; i < 5; i++) { c.rotate(Math.PI * 2 / 5); const bg = gcache('blade', () => { const g = c.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, '#3a3a34'); g.addColorStop(0.5, '#8a8a7e'); g.addColorStop(1, '#3a3a34'); return g; }); c.fillStyle = bg; c.beginPath(); c.ellipse(0, -22, 8, 20, 0.4, 0, 7); c.fill(); }
    c.fillStyle = '#2a2a26'; ell(0, 0, 8, 8); c.fill(); c.fillStyle = '#6a6a60'; ell(-2, -2, 2.4, 2.4); c.fill(); c.restore();
    c.strokeStyle = '#5a5a50'; c.lineWidth = 5; ell(x + 80, y + 76, 49, 49); c.stroke(); c.strokeStyle = 'rgba(255,240,210,.12)'; c.lineWidth = 1; c.beginPath(); c.arc(x + 80, y + 76, 51, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
    for (let i = -40; i <= 40; i += 8) line(x + 80 + i, y + 32, x + 80 + i, y + 120, 'rgba(0,0,0,.4)', 1.2);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.fillStyle = '#8a8470'; c.fillRect(x + 80 + Math.cos(a) * 49 - 1, y + 76 + Math.sin(a) * 49 - 1, 2, 2); }
    if (w < 200) return;
    vbox(x + 150, y + 14, 34, fy - y - 14, '#4a4a42', { screws: true }); for (let i = 0; i < 5; i++) { vbox(x + 152, y + 30 + i * 18, 30, 10, '#3a3a32'); for (let k = 0; k < 4; k++) R(x + 154, y + 32 + i * 18 + k * 2, 26, 0.8, 'rgba(0,0,0,.5)'); }
    vbox(x + 196, y + 30, 28, 70, '#5a564a', { screws: true }); for (let i = 0; i < 7; i++) vbox(x + 198, y + 34 + i * 9, 24, 4, '#3a382f');
    c.fillStyle = 'rgba(200,200,190,.18)'; for (let i = 0; i < 14; i++) { const ph = (t * 0.8 + i * 0.07) % 1; c.fillRect(x + 130 + ph * 90, y + 40 + (i * 13) % 70, 2, 1); }
  },
  water(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < 2; i++) {
      const tx = x + 16 + i * 70;
      cyl(tx, y + 28, 56, fy - y - 28, '#4e5a5e', { r: 10, bands: [0.15, 0.85] });
      for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(200,200,190,.4)'; c.fillRect(tx + 4 + k * 9.5, y + 28 + (fy - y - 28) * 0.15 - 2, 1.2, 1.2); }
      vbox(tx + 21, y + 38, 12, fy - y - 50, '#2a3236');
      R(tx + 22, y + 40, 10, fy - y - 54, '#0e1618'); const lvl = i ? 0.42 : 0.74; const lh = (fy - y - 54) * lvl; R(tx + 23, fy - 14 - lh + Math.sin(t * 2 + i) * 0.8, 8, lh, '#4aa0d8');
      c.fillStyle = 'rgba(220,240,255,.35)'; c.fillRect(tx + 24, y + 41, 1.4, fy - y - 56);
      for (let k = 1; k < 4; k++) R(tx + 32, y + 40 + k * (fy - y - 54) / 4, 3, 0.8, 'rgba(255,255,255,.5)');
      glow(tx + 27, fy - 30, 30, 'rgba(90,170,255,.18)');
      c.fillStyle = 'rgba(120,70,30,.3)'; c.fillRect(tx + 8 + i * 20, y + 28 + (fy - y - 28) * 0.86, 10, 6); // óxido en la base
    }
    pipe(x + 160, y + 40, x + 160, fy, 6, '#3a5a6a'); pipe(x + 72, y + 50, x + 160, y + 50, 6, '#3a5a6a'); pipe(x + 160, y + 80, x + w - 10, y + 80, 6, '#3a5a6a');
    valve(x + 160, y + 64, 5); valve(x + 112, y + 44, 4, '#2a5a8a');
    // bomba de émbolo
    vbox(x + 176, fy - 40, 46, 40, '#3a4044', { screws: true, rust: true }); const pist = Math.sin(t * 4) * 6;
    cyl(x + 192, fy - 62 + pist, 14, 24, '#8a9094', { r: 2 }); vbox(x + 188, fy - 42, 22, 3, '#2a3034');
    c.fillStyle = '#e2a654'; c.font = '600 8px Barlow'; c.fillText('FILTROS 41%', x + 172, fy - 46);
    const d = (t * 1.4) % 1; c.fillStyle = 'rgba(140,200,255,.8)'; ell(x + 160, y + 92 + d * 30, 1.5, 2.5); c.fill();
    puddle(x + 150, fy, 24, 'rgba(70,110,140,.35)');
  },
};

Object.assign(PROPS, {
  stairs(r, t) {
    const { x, y, w, h, fy } = r, l = r.room.lvl, col = r.room.col;
    const entry = r.room.type === 'entrada';
    const up = entry || BK.grid.isConn(l - 1, col), down = BK.grid.isConn(l + 1, col);
    const lx = x + w / 2;
    if (up) { R(lx - 20, y, 40, 11, '#0b0a08'); R(lx - 22, y + 10, 44, 3, '#4a463c'); }
    if (down) {
      R(lx - 20, fy, 40, 9, '#0b0a08');
      // trampilla abierta apoyada en la pared
      c.fillStyle = '#3a3a34'; c.beginPath(); c.moveTo(lx + 20, fy); c.lineTo(lx + 26, fy - 38); c.lineTo(lx + 31, fy - 37); c.lineTo(lx + 25, fy); c.fill(); c.lineWidth = 0.9; c.strokeStyle = 'rgba(14,10,7,.85)'; c.stroke();
    }
    ladder(lx, up ? y : y + 14, down ? r.y + r.h : fy, t);
    // soportes a la pared
    for (let yy = y + 30; yy < fy - 6; yy += 40) { R(lx - 15, yy, 5, 3, '#2a2722'); R(lx + 10, yy, 5, 3, '#2a2722'); }
    if (entry) { c.fillStyle = '#c9a43a'; c.font = '700 10px "Barlow Condensed"'; c.fillText('SALIDA ↑', x + 5, y + 48); }
    else if (!up && !down) { c.fillStyle = 'rgba(230,220,190,.4)'; c.font = '600 9px "Barlow Condensed"'; c.fillText('TRAMO', x + 6, y + 48); }
  },
  elevator(r) {
    const { x, y, w, h } = r;
    R(x, y, w, h, '#141412');
    R(x + 8, y, 3, h, '#3a3830'); R(x + w - 11, y, 3, h, '#3a3830');
    for (let yy = y; yy < y + h; yy += 24) { line(x + 11, yy, x + w - 11, yy + 24, 'rgba(70,66,56,.35)', 1); line(x + w - 11, yy, x + 11, yy + 24, 'rgba(70,66,56,.35)', 1); }
  },
  well(r, t) {
    const { x, y, w, fy } = r;
    cyl(x + 16, y + 34, 56, fy - y - 34, '#4e5a5e', { r: 10, bands: [0.18, 0.84] });
    vbox(x + 37, y + 44, 12, fy - y - 56, '#2a3236');
    R(x + 38, y + 46, 10, fy - y - 60, '#0e1618'); const lv = Math.min(1, (BK.S.res.water || 0) / 200); const lh = (fy - y - 60) * lv; R(x + 39, fy - 14 - lh, 8, lh, '#4aa0d8');
    c.fillStyle = 'rgba(220,240,255,.35)'; c.fillRect(x + 40, y + 47, 1.4, fy - y - 62);
    glow(x + 44, fy - 30, 30, 'rgba(90,170,255,.18)');
    pipe(x + 72, y + 50, x + w - 20, y + 50, 6, '#3a5a6a'); pipe(x + w - 20, y + 50, x + w - 20, fy, 6, '#3a5a6a'); valve(x + w - 20, y + 74, 5);
    vbox(x + 96, fy - 40, 36, 40, '#3a4044', { screws: true, rust: true }); const pist = Math.sin(t * 4) * 6; cyl(x + 106, fy - 60 + pist, 14, 22, '#8a9094', { r: 2 });
    const d = (t * 1.4) % 1; c.fillStyle = 'rgba(140,200,255,.8)'; ell(x + w - 20, y + 60 + d * 30, 1.5, 2.5); c.fill();
    for (let i = 0; i < 2; i++) cyl(x + 76 + i * 9, fy - 18, 8, 18, '#96b4c8', { r: 2 });
    puddle(x + w - 34, fy, 28, 'rgba(70,110,140,.4)');
  },
  generator(r, t) { PROPS.power(r, t); },
  battery(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < Math.floor((w - 20) / 24); i++) {
      vbox(x + 12 + i * 24, fy - 66, 18, 58, '#1c1d1a', { screws: true });
      const lvl = 0.55 + 0.4 * Math.sin(i * 1.7 + t * 0.2); R(x + 15 + i * 24, fy - 12 - 50 * lvl, 12, 50 * lvl, lvl < 0.5 ? '#e2a654' : '#6fb3a6');
      c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 16 + i * 24, fy - 62, 2, 50);
      vbox(x + 14 + i * 24, fy - 70, 5, 4, '#a02a20'); vbox(x + 23 + i * 24, fy - 70, 5, 4, '#2a2a28');
      if (i) cable(x + 6 + i * 24, fy - 68, x + 16 + i * 24, fy - 68, 4, '#1a1814', 1.4);
    }
    vbox(x + 20, y + 26, w - 40, 20, '#1a1a16', { screws: true }); c.fillStyle = '#9fe0d3'; c.font = '600 10px "Barlow Condensed"'; c.fillText('LITIO · 20 kW', x + 28, y + 40);
    glow(x + 50, y + 36, 22, 'rgba(120,220,200,.25)');
    pipe(x + 10, y + 50, x + w - 10, y + 50, 4, '#5a4a2a', false);
  },
  defense(r, t) {
    const { x, y, w, fy } = r;
    for (let i = 0; i < 2; i++) { vbox(x + 12 + i * 60, y + 30, 56, 38, '#1e1f1c', { screws: true }); R(x + 16 + i * 60, y + 34, 48, 30, '#2a1a16'); c.fillStyle = 'rgba(255,120,80,.5)'; for (let k = 0; k < 3; k++) { ell(x + 30 + i * 60 + k * 9, y + 54 - k * 3, 3, 5); c.fill(); } screenFrame(x + 16 + i * 60, y + 34, 48, 30, t + i, 'rgba(255,120,80,.06)'); glow(x + 40 + i * 60, y + 49, 26, 'rgba(255,110,70,.18)'); }
    for (let i = 0; i < 4; i++) { const sx = x + 14 + i * 32; blanket(sx, fy - 12, 30, 12, i % 2 ? '#6a6248' : '#5a5240'); }
    if (Math.sin(t * 3) > 0) glow(x + w - 20, y + 24, 14, 'rgba(255,60,40,.8)');
    vbox(x + w - 24, y + 20, 8, 8, '#a02a20');
  }
});

/* escalera de mano vertical de acero, fijada a la pared, con aro de seguridad */
function ladder(lx, y0, y1, t) {
  const wasInk = INK; INK = false;
  for (const sx of [-11, 9]) {
    const gr = c.createLinearGradient(lx + sx, 0, lx + sx + 3, 0); gr.addColorStop(0, '#8a8a80'); gr.addColorStop(1, '#3a3a34');
    c.fillStyle = gr; c.fillRect(lx + sx, y0, 3, y1 - y0);
    c.strokeStyle = 'rgba(14,10,7,.9)'; c.lineWidth = 0.8; c.strokeRect(lx + sx - 0.2, y0, 3.4, y1 - y0);
  }
  for (let yy = y1 - 7; yy > y0 + 2; yy -= 9) { R(lx - 8, yy, 17, 2, '#7a7a70'); R(lx - 8, yy + 2, 17, 0.8, 'rgba(0,0,0,.6)'); }
  // aros de la jaula de seguridad (por delante, finos)
  c.strokeStyle = 'rgba(150,150,140,.5)'; c.lineWidth = 1.2;
  for (let yy = y0 + 22; yy < y1 - 20; yy += 26) { c.beginPath(); c.ellipse(lx, yy, 17, 4, 0, 0, Math.PI); c.stroke(); }
  INK = wasInk;
}
function drawLadderGaps(vis) {
  for (const r of vis) {
    if (r.type !== 'stairs') continue;
    const rm = r.room, lx = r.x + r.w / 2;
    if (BK.grid.isConn(rm.lvl + 1, rm.col)) { R(lx - 20, r.y + r.h, 40, G.PITCH - G.RH, '#0b0a08'); ladder(lx, r.y + r.h - 2, r.y + G.PITCH + 2); }
    if (rm.type === 'entrada') { R(lx - 18, GROUND - 4, 36, r.y - GROUND + 4, '#0b0a08'); ladder(lx, GROUND - 22, r.y + 2); }
  }
}
/* ---------- aspecto según el nivel de la sala ----------
   Nivel I: improvisado (catres, cajas, herramientas sueltas). Nivel II: el aspecto base.
   Nivel III: terminado y equipado. Las salas sin variante propia cambian solo por la carcasa y la luz. */
const BASEP = { ...PROPS };
/* grupo electrógeno diésel (120×62): bancada, motor con aletas, radiador, volante con cubierta y cuadro de mando */
function genset(gx, fy, t, i) {
  const vib = Math.sin(t * 46 + i) * 0.35, top = fy - 62;
  c.fillStyle = 'rgba(8,6,4,.55)'; ell(gx + 60, fy - 1, 64, 3.5); c.fill();                          // mancha de aceite
  R(gx - 4, fy - 8, 128, 8, '#2c2b25'); R(gx - 4, fy - 8, 128, 1.5, '#5a574a');                         // bancada
  for (const bx of [4, 112]) R(gx + bx, fy - 11, 6, 4, '#1c1b17');
  c.save(); c.translate(0, vib);
  // carcasa del motor con volumen
  const hg = c.createLinearGradient(0, top, 0, fy - 8); hg.addColorStop(0, '#6e6a50'); hg.addColorStop(0.18, '#56533e'); hg.addColorStop(1, '#2e2d22');
  c.fillStyle = hg; c.beginPath(); c.moveTo(gx + 4, fy - 8); c.lineTo(gx + 4, top + 8); c.quadraticCurveTo(gx + 4, top, gx + 12, top); c.lineTo(gx + 74, top); c.quadraticCurveTo(gx + 80, top, gx + 80, top + 8); c.lineTo(gx + 80, fy - 8); c.fill();
  c.strokeStyle = 'rgba(14,10,7,.75)'; c.lineWidth = 0.9; c.stroke();
  for (let k = 0; k < 7; k++) { R(gx + 10 + k * 9, top + 10, 3, 38, 'rgba(0,0,0,.38)'); R(gx + 13 + k * 9, top + 10, 1, 38, 'rgba(255,240,200,.1)'); } // aletas
  R(gx + 4, top + 4, 76, 2, 'rgba(255,240,200,.12)');
  // tapa de balancines y colector
  R(gx + 14, top - 6, 52, 7, '#3e3b2e'); R(gx + 14, top - 6, 52, 1.5, '#7a755c');
  for (let k = 0; k < 4; k++) { c.fillStyle = '#8a8470'; ell(gx + 20 + k * 13, top - 2.5, 1.6, 1.6); c.fill(); }
  // radiador
  R(gx - 2, top + 6, 10, 46, '#24231d'); for (let k = 0; k < 10; k++) R(gx, top + 9 + k * 4.2, 6, 1.2, '#4a4838');
  // volante y su cubierta
  c.fillStyle = '#34332a'; c.beginPath(); c.arc(gx + 98, fy - 30, 21, 0, 7); c.fill(); c.strokeStyle = 'rgba(14,10,7,.8)'; c.lineWidth = 1; c.stroke();
  c.save(); c.translate(gx + 98, fy - 30); c.rotate(t * 12 * (i ? 1 : 0.9));
  c.strokeStyle = '#7d7964'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.stroke();
  for (let k = 0; k < 3; k++) { c.rotate(Math.PI * 2 / 3); line(0, 0, 0, 14, '#6a6754', 2.5); }
  c.fillStyle = '#9a947a'; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,240,200,.14)'; c.lineWidth = 1; c.beginPath(); c.arc(gx + 98, fy - 30, 20, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
  R(gx + 80, fy - 36, 4, 12, '#22211b');                                                              // acoplamiento
  c.restore();
  // cuadro de mando con manómetros (fijo, no vibra)
  R(gx + 88, top - 18, 28, 20, '#2a2c27'); R(gx + 88, top - 18, 28, 1.5, '#5a5c52');
  for (let k = 0; k < 2; k++) { const mx = gx + 95 + k * 13, my = top - 9; c.fillStyle = '#d8d0b4'; c.beginPath(); c.arc(mx, my, 4.2, 0, 7); c.fill(); const a = -2.4 + k * 0.8 + Math.sin(t * 2 + k + i) * 0.12; line(mx, my, mx + Math.cos(a) * 3.6, my + Math.sin(a) * 3.6, '#a8302a', 1); }
  R(gx + 100, top - 1, 2, 8, '#1a1a16');
  glow(gx + 107, top - 15, 5, 'rgba(120,230,140,.8)', 0.7 + Math.sin(t * 4 + i) * 0.3);
  // placa y avisos
  R(gx + 46, fy - 22, 22, 9, '#c9a43a'); R(gx + 48, fy - 20, 18, 1.2, 'rgba(0,0,0,.5)'); R(gx + 48, fy - 17, 12, 1.2, 'rgba(0,0,0,.5)');
}
const crate = crateW;
const lampGlow = (x, y, rad, a, t, k = 0) => glow(x, y, rad, `rgba(255,200,120,${a})`, 0.85 + Math.sin(t * 3 + k) * 0.08);
Object.assign(PROPS, {
  infirmary(r, t) {
    const { x, y, w, fy } = r, tr = r.room.tier;
    if (tr === 1) {
      // catres de campaña, suero colgado de un clavo y una caja de primeros auxilios
      for (let i = 0; i < Math.max(1, Math.floor((w - 70) / 78)); i++) {
        const bx = x + 16 + i * 80;
        line(bx + 4, fy, bx + 60, fy - 16, '#5a5040', 2); line(bx + 60, fy, bx + 4, fy - 16, '#5a5040', 2);
        R(bx, fy - 19, 66, 5, '#6a6a4a'); R(bx + 2, fy - 23, 22, 4, '#a8a48a');
        line(bx + 70, y + 40, bx + 70, y + 46, '#2a2620', 1.5); R(bx + 66, y + 46, 9, 13, 'rgba(200,220,230,.55)'); line(bx + 70, y + 59, bx + 40, fy - 22, 'rgba(200,220,230,.4)', 0.8);
      }
      R(x + 12, y + 38, 50, 30, '#cfc6b0'); c.fillStyle = '#b0302a'; c.font = '700 22px "Barlow Condensed"'; c.fillText('+', x + 28, y + 62); // cruz pintada a mano
      crate(x + w - 52, fy - 26, 40, 26); R(x + w - 46, fy - 40, 28, 14, '#8a8a80'); R(x + w - 35, fy - 37, 6, 8, '#b0302a');
      R(x + w - 70, fy - 14, 10, 14, '#3a3a34'); lampGlow(x + w - 65, fy - 16, 22, 0.45, t);
      return;
    }
    BASEP.infirmary(r, t);
    if (tr >= 3) {
      // lámpara quirúrgica, cortinas entre camas, oxígeno y vitrina de medicamentos
      const lx = x + w * 0.62;
      line(lx, y + 11, lx, y + 30, '#6a6e6a', 2); c.fillStyle = '#c8ccc4'; c.beginPath(); c.ellipse(lx, y + 34, 18, 6, 0, Math.PI, 0); c.fill();
      glow(lx, y + 40, 46, 'rgba(230,245,255,.35)');
      for (let i = 1; i < Math.max(1, Math.floor((w - 56) / 89)); i++) { const cx = x + 4 + i * 92; for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? 'rgba(110,160,150,.7)' : 'rgba(150,200,190,.7)'; c.beginPath(); c.moveTo(cx + k * 3.4, y + 30); c.quadraticCurveTo(cx + k * 3.4 + Math.sin(t * 0.7 + k) * 1.5, y + 70, cx + k * 3.4 - 1, fy - 8); c.lineTo(cx + k * 3.4 + 3.4, fy - 8); c.lineTo(cx + k * 3.4 + 3.4, y + 30); c.fill(); } }
      line(x + 10, y + 29, x + w - 60, y + 29, '#8a8e86', 1.5);
      for (let i = 0; i < 2; i++) { R(x + w - 74 + i * 9, fy - 42, 7, 42, '#2f6a4a'); R(x + w - 73 + i * 9, fy - 46, 5, 4, '#8a8e86'); }
      R(x + 72, y + 34, 36, 32, '#101412'); c.strokeStyle = '#6fd0f0'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= 32; i++) { const yy = y + 50 + Math.sin(i * 0.5 + t * 4) * 5; i ? c.lineTo(x + 74 + i, yy) : c.moveTo(x + 74, yy); } c.stroke();
    }
  },
  dorm(r, t) {
    const { x, y, w, fy } = r, tr = r.room.tier;
    BASEP.dorm(r, t);
    if (tr === 1) {
      // colchones gastados, tendedero con ropa y un cubo
      line(x + 12, y + 30, x + w - 12, y + 34, '#6a6450', 1);
      const cl = ['#7a6a5a', '#5a6a7a', '#8a5a4a', '#6a7a5a'];
      for (let i = 0; i < Math.floor((w - 30) / 36); i++) { const cx = x + 20 + i * 36; R(cx, y + 31 + i * 0.4, 14, 16 + (i % 2) * 6, cl[i % 4]); }
      R(x + w - 30, fy - 16, 16, 16, '#4a5052'); R(x + w - 31, fy - 17, 18, 3, '#5a6062');
      c.fillStyle = 'rgba(70,50,30,.35)'; for (let bx = 14; bx + 80 <= w - 6; bx += 96) { ell(x + bx + 50, fy - 29, 9, 2.5); c.fill(); }
    }
    if (tr >= 3) {
      // lámparas de lectura, fotos en la pared y una alfombra
      let i = 0;
      for (let bx = 14; bx + 80 <= w - 34; bx += 96, i++) {
        R(x + bx + 64, fy - 64, 6, 4, '#d8c890'); lampGlow(x + bx + 67, fy - 60, 18, 0.5, t, i);
        R(x + bx + 64, fy - 22, 6, 4, '#d8c890'); lampGlow(x + bx + 67, fy - 18, 18, 0.45, t, i + 3);
        R(x + bx + 24, y + 26, 10, 12, '#e8e0cc'); R(x + bx + 26, y + 28, 6, 6, ['#5a6a7a', '#7a5a4a', '#6a7a5a'][i % 3]);
      }
      c.fillStyle = 'rgba(140,60,50,.45)'; c.beginPath(); c.ellipse(x + w / 2, fy + 1, Math.min(90, w * 0.3), 4, 0, 0, 7); c.fill();
    }
  },
  workshop(r, t) {
    const { x, y, w, fy } = r, tr = r.room.tier;
    if (tr === 1) {
      // puerta sobre caballetes, herramientas colgadas de clavos y un montón de chatarra
      R(x + 20, fy - 30, 96, 5, '#6a5236'); for (const lx of [26, 100]) { line(x + lx, fy - 25, x + lx - 6, fy, '#3a2e22', 3); line(x + lx + 6, fy - 25, x + lx + 12, fy, '#3a2e22', 3); }
      R(x + 40, fy - 38, 12, 8, '#55524a'); R(x + 70, fy - 34, 18, 4, '#3a3a36');
      [[24, 44], [44, 40], [64, 46], [84, 42]].forEach(([a, b], i) => { R(x + a, y + b - 4, 2, 2, '#1d1a15'); R(x + a - 1, y + b, i % 2 ? 4 : 3, 14 + i * 2, '#2a2824'); });
      c.fillStyle = '#4a443a'; c.beginPath(); c.moveTo(x + 136, fy); c.lineTo(x + 146, fy - 22); c.lineTo(x + 160, fy - 16); c.lineTo(x + 172, fy - 34); c.lineTo(x + 190, fy - 20); c.lineTo(x + 206, fy - 26); c.lineTo(x + 220, fy); c.fill();
      R(x + 150, fy - 14, 22, 6, '#6a3a2a'); R(x + 182, fy - 18, 8, 18, '#5a5a56'); c.strokeStyle = '#2a2824'; c.lineWidth = 3; ell(x + 200, fy - 10, 8, 8); c.stroke();
      return;
    }
    if (tr < 3) return BASEP.workshop(r, t);
    // nivel III: tablero de herramientas completo, banco, torno con el plato girando, barras de acero y polipasto
    R(x + 14, y + 30, 100, 56, '#4a3f30');
    for (let i = 0; i < 18; i++) R(x + 20 + (i % 6) * 16, y + 36 + Math.floor(i / 6) * 17, 2, 2, '#1d1a15');
    [[22, 40, 4, 18], [40, 38, 14, 4], [62, 42, 3, 22], [78, 38, 10, 10], [96, 42, 4, 16], [30, 60, 22, 3], [70, 62, 18, 5]].forEach(([a, b, cc, d]) => R(x + a, y + b, cc, d, '#1b1915'));
    R(x + 20, fy - 28, 90, 6, '#3a3428'); R(x + 24, fy - 22, 4, 22, '#2a2620'); R(x + 102, fy - 22, 4, 22, '#2a2620'); R(x + 30, fy - 38, 16, 10, '#55524a');
    const lx = x + 128, lw = Math.min(96, w - 144);
    R(lx, fy - 20, lw, 20, '#3a4848'); R(lx + 4, fy - 44, lw - 8, 18, '#4a5a5a'); R(lx, fy - 26, lw, 6, '#2a3434');
    c.save(); c.translate(lx + 18, fy - 35); c.rotate(t * 14); R(-8, -8, 16, 16, '#7a7e7a'); line(-8, 0, 8, 0, '#2a2c2a', 2); c.restore();
    R(lx + 26, fy - 37, lw - 40, 4, '#a0a4a0'); R(lx + lw - 18, fy - 42, 10, 12, '#5a6a6a');
    if (Math.sin(t * 3) > 0) { for (let i = 0; i < 4; i++) R(lx + 30 + Math.random() * 10, fy - 30 + Math.random() * 6, 1.5, 1.5, '#d8c890'); }
    for (let i = 0; i < 5; i++) R(x + 122, y + 30 + i * 5, Math.min(100, w - 136), 2, ['#8a8e8a', '#6a6e6a', '#9a8a6a'][i % 3]);
    line(x + 180, y + 11, x + 180, y + 58 + Math.sin(t * 0.6) * 3, '#3a3a36', 1.5); R(x + 176, y + 58 + Math.sin(t * 0.6) * 3, 8, 6, '#c9a43a');
    if (Math.sin(t * 13) > 0.6) { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6; line(x + 64, fy - 30, x + 64 + Math.cos(a) * 10, fy - 30 + Math.sin(a) * 10, '#ffd890', 1); } glow(x + 64, fy - 30, 22, 'rgba(180,220,255,.8)'); }
  },
  power(r, t) {
    const { x, y, w, fy } = r, tr = r.room.tier;
    if (tr === 1 && r.room.type === 'generador') {
      // grupo electrógeno portátil: chasis de tubo, motor de gasolina, depósito, escape al techo, bidones y cables por el suelo
      const gx = x + 24, sh = Math.sin(t * 40) * 0.5;
      puddle(gx - 4, fy, 84, 'rgba(8,6,4,.55)');
      c.save(); c.translate(0, sh);
      vbox(gx + 2, fy - 38, 66, 34, '#8a7426', { wear: true });                         // carcasa amarilla
      vbox(gx + 8, fy - 32, 30, 22, '#2a2a24', { screws: true });                       // motor
      for (let k = 0; k < 5; k++) R(gx + 11 + k * 5, fy - 30, 2, 18, 'rgba(0,0,0,.45)');
      cyl(gx + 42, fy - 30, 20, 14, '#3a3a34', { r: 4 });                               // alternador
      c.fillStyle = '#2a2a24'; ell(gx + 52, fy - 23, 4, 4); c.fill(); c.fillStyle = '#7a7a70'; ell(gx + 51, fy - 24, 1.4, 1.4); c.fill();
      vbox(gx + 16, fy - 46, 34, 9, '#a08a2c', { screws: true }); vbox(gx + 40, fy - 49, 6, 3, '#2a2a24'); // depósito y tapón
      c.restore();
      c.strokeStyle = '#2a2a24'; c.lineWidth = 2.5; c.strokeRect(gx - 3, fy - 44, 76, 44);  // chasis de tubo
      c.strokeStyle = 'rgba(255,240,210,.15)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(gx - 3, fy - 45); c.lineTo(gx + 73, fy - 45); c.stroke();
      vbox(gx - 6, fy - 4, 6, 4, '#1a1a16'); vbox(gx + 70, fy - 4, 6, 4, '#1a1a16');
      // escape flexible hasta una rejilla del techo
      c.strokeStyle = '#1e1d19'; c.lineWidth = 6; c.beginPath(); c.moveTo(gx + 60, fy - 40); c.quadraticCurveTo(gx + 82, y + 40, gx + 66, y + 13); c.stroke();
      c.strokeStyle = 'rgba(255,240,210,.12)'; c.lineWidth = 1; c.setLineDash([2, 2]); c.beginPath(); c.moveTo(gx + 58, fy - 40); c.quadraticCurveTo(gx + 80, y + 40, gx + 64, y + 13); c.stroke(); c.setLineDash([]);
      vbox(gx + 56, y + 8, 22, 6, '#3a3830', { screws: true });
      c.fillStyle = 'rgba(120,120,110,.16)'; for (let k = 0; k < 4; k++) { const ph = (t * 0.5 + k * 0.25) % 1; ell(gx + 66 + ph * 20, y + 18 + ph * 6, 6 + ph * 12, 4); c.fill(); }
      // bidones rojos de gasolina
      for (let i = 0; i < 2; i++) { const jx = x + w - 46 + i * 17; vbox(jx, fy - 22, 14, 22, '#9a2a1e', { wear: true }); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(jx + 2, fy - 18); c.lineTo(jx + 12, fy - 4); c.moveTo(jx + 12, fy - 18); c.lineTo(jx + 2, fy - 4); c.stroke(); vbox(jx + 3, fy - 25, 6, 3, '#2a2a24'); vbox(jx + 9, fy - 26, 3, 4, '#5a5a52'); }
      cable(gx + 70, fy - 6, x + w - 10, fy - 6, 6, '#121110', 1.6);
      cable(gx + 64, fy - 34, gx + 120, y + 30, 18, '#121110', 1.2);
      vbox(gx + 104, fy - 16, 22, 16, '#3a3a34', { screws: true }); glow(gx + 110, fy - 11, 4, 'rgba(255,120,60,.8)', 0.6 + Math.sin(t * 3) * 0.3); // regleta
      glow(gx + 30, fy - 20, 40, 'rgba(255,200,100,.08)', 0.7 + Math.random() * 0.3);
      return;
    }
    BASEP.power(r, t);
    if (tr >= 3) {
      // armario de protecciones con pilotos, bandeja de cable apantallado y aviso de alta tensión
      // (en salas estrechas va más alto y compacto para no tapar el volante del grupo)
      const narrow = w < 300, bx = narrow ? x + w - 38 : x + w - 46, bw = narrow ? 30 : 36, bh = narrow ? 30 : 62, rows = narrow ? 2 : 4, by = narrow ? y + 13 : y + 24;
      vbox(bx, by, bw, bh, '#3a4440', { screws: true }); R(bx + 2, by + 2, bw - 4, bh - 4, '#2a3230');
      for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) { R(bx + 5 + j * (narrow ? 7.5 : 9), by + 6 + i * 12, 6, 8, '#1a1e1c'); const on = (Math.floor(t * 1.5) + i + j) % 5 !== 0; R(bx + 6 + j * (narrow ? 7.5 : 9), by + 7 + i * 12, 4, 2, on ? '#6fd08a' : '#d0503f'); }
      R(x + 8, y + 22, (narrow ? bx - x - 12 : w - 60), 4, '#c96a2a'); for (let k = x + 20; k < (narrow ? bx - 4 : x + w - 60); k += 30) line(k, y + 11, k, y + 22, '#4a4a40', 1);
      const tx = narrow ? bx - 24 : bx + 8, ty = narrow ? by + 8 : y + 90;
      c.fillStyle = '#e8c23a'; c.beginPath(); c.moveTo(tx + 10, ty); c.lineTo(tx + 20, ty + 16); c.lineTo(tx, ty + 16); c.fill(); c.strokeStyle = 'rgba(12,9,6,.8)'; c.lineWidth = 0.8; c.stroke(); c.fillStyle = '#1a1a16'; c.font = '700 9px "Barlow Condensed"'; c.fillText('!', tx + 8.5, ty + 14);
    }
  },
  generator(r, t) { PROPS.power(r, t); },
  kitchen(r, t) {
    const { x, y, w, fy } = r, tr = r.room.tier;
    if (tr === 1) {
      // hornillos de camping sobre cajas, una olla y garrafas de agua
      crate(x + 18, fy - 28, 40, 28); crate(x + 62, fy - 28, 40, 28, '#5a4a34');
      for (let i = 0; i < 2; i++) { vbox(x + 26 + i * 44, fy - 34, 24, 6, '#3a3a36', { screws: true }); c.fillStyle = '#5a8aff'; ell(x + 38 + i * 44, fy - 34.5, 5, 1); c.fill(); glow(x + 38 + i * 44, fy - 34, 10, 'rgba(90,140,255,.6)', 0.7 + Math.sin(t * 10 + i) * 0.3); }
      cyl(x + 28, fy - 50, 22, 16, '#6a6a64', { r: 2 }); vbox(x + 26, fy - 52, 26, 3, '#7a7a74'); vbox(x + 50, fy - 47, 5, 2, '#2a2a28');
      c.fillStyle = 'rgba(220,220,210,.12)'; for (let i = 0; i < 5; i++) { const ph = (t * 0.6 + i * 0.2) % 1; ell(x + 39 + Math.sin(ph * 6 + i) * 3, fy - 56 - ph * 34, 3 + ph * 7, 3 + ph * 5); c.fill(); }
      for (let i = 0; i < 3; i++) { cyl(x + 130 + i * 20, fy - 26, 16, 26, '#8aa8bc', { r: 3, bands: [0.35] }); c.fillStyle = 'rgba(70,130,190,.45)'; c.fillRect(x + 131 + i * 20, fy - 26 + 26 * (0.2 + i * 0.25), 14, 26 * (0.8 - i * 0.25) - 1); vbox(x + 135 + i * 20, fy - 30, 6, 4, '#3a5aa0'); }
      for (let i = 0; i < 4; i++) crate(x + 200 + (i % 2) * 18, fy - 16 - Math.floor(i / 2) * 16, 16, 16, '#7a6a4a');
      return;
    }
    BASEP.kitchen(r, t);
    if (tr >= 3) {
      // campana extractora de acero, nevera y utensilios colgados
      R(x + 16, y + 14, 112, 10, '#8a8e8a'); R(x + 30, y + 24, 84, 4, '#6a6e6a');
      c.save(); c.translate(x + 72, y + 19); c.rotate(t * 10); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); line(0, 0, 0, 4, '#3a3a36', 1.5); } c.restore();
      if (w > 250) { R(x + w - 30, fy - 70, 24, 70, '#c8ccc4'); R(x + w - 30, fy - 46, 24, 2, '#8a8e86'); R(x + w - 10, fy - 62, 2, 10, '#6a6e6a'); }
      for (let i = 0; i < 5; i++) { line(x + 144 + i * 15, y + 64, x + 144 + i * 15, y + 74, '#6a6e6a', 1); R(x + 141 + i * 15, y + 74, 6, 3 + (i % 2) * 3, '#9a9e9a'); }
    }
  },
  mess(r, t) {
    const { x, y, w, fy } = r, tr = r.room.tier;
    if (tr === 1) {
      // mesas de tablones sobre cajas, cubos como taburetes, velas y un papel escrito a mano
      for (let k = 0; k < Math.max(1, Math.round((w - 30) / 120)); k++) {
        const X = x + 26 + k * 120;
        crate(X, fy - 20, 18, 20); crate(X + 74, fy - 20, 18, 20); R(X - 4, fy - 24, 100, 4, '#7a6040');
        for (let i = 0; i < 3; i++) { R(X + 4 + i * 34, fy - 10, 12, 10, '#4a5052'); }
        R(X + 44, fy - 32, 3, 8, '#e8dcc0'); glow(X + 45.5, fy - 34, 14, 'rgba(255,190,100,.6)', 0.6 + Math.sin(t * 9 + k) * 0.3);
      }
      R(x + w - 60, y + 36, 34, 24, '#d8d0b8'); for (let i = 0; i < 4; i++) R(x + w - 56, y + 41 + i * 5, 22 - i * 4, 1.5, '#555');
      return;
    }
    BASEP.mess(r, t);
    if (tr >= 3) communal(r, t);
  },
  meeting(r, t) {
    BASEP.meeting(r, t);
    if (r.room.tier >= 3) communal(r, t);
  }
});
// espacios comunes terminados: guirnalda de bombillas, plantas en latas y dibujos de los niños
function communal(r, t) {
  const { x, y, w, fy } = r;
  c.strokeStyle = '#2a2620'; c.lineWidth = 1; c.beginPath();
  for (let xx = x + 10; xx < x + w - 10; xx += 40) { c.moveTo(xx, y + 18); c.quadraticCurveTo(xx + 20, y + 30, xx + 40, y + 18); }
  c.stroke();
  let k = 0;
  for (let xx = x + 20; xx < x + w - 10; xx += 20, k++) { const yy = y + 18 + Math.sin(((xx - x - 10) % 40) / 40 * Math.PI) * 8; R(xx - 1.5, yy, 3, 4, '#f0d890'); glow(xx, yy + 3, 10, 'rgba(255,210,130,.55)', 0.75 + Math.sin(t * 2 + k) * 0.2); }
  for (let i = 0; i < 2; i++) { const px = i ? x + w - 26 : x + 12; R(px, fy - 12, 12, 12, '#8a6a4a'); c.fillStyle = '#3a6a3a'; for (let j = 0; j < 4; j++) { c.beginPath(); c.ellipse(px + 6 + (j - 1.5) * 3, fy - 18 - j * 2, 3, 7, (j - 1.5) * 0.4, 0, 7); c.fill(); } }
  const dc = ['#e8dcc0', '#f0e0d0', '#e0e8d0'];
  for (let i = 0; i < 4; i++) { const dx = x + w * 0.55 + i * 15, dy = y + 64 + (i % 2) * 4; R(dx, dy, 12, 10, dc[i % 3]); c.strokeStyle = ['#c0392b', '#2a6ab0', '#3a8a3a', '#d0a030'][i]; c.lineWidth = 1; c.beginPath(); c.arc(dx + 6, dy + 5, 2.5, 0, 7); c.stroke(); }
}

const rcache = new Map();
function rect(rm) {
  const k = `${rm.id}:${rm.lvl}:${rm.col}:${rm.w}:${rm.tier}:${(rm.decor || []).join(',')}`;
  let r = rcache.get(rm.id);
  if (!r || r.k !== k) {
    const b = BK.roomRect(rm), g = rng(rm.id * 7919);
    r = { k, room: rm, id: rm.id, type: CAT[rm.type].vis, x: b.x, y: b.y, w: b.w, h: b.h, fy: b.y + b.h - 9, tier: rm.tier,
      stains: Array.from({ length: 9 }, () => [g() * b.w, g() * b.h * 0.8, 6 + g() * 26, g()]), rust: Array.from({ length: 4 }, () => [g() * b.w, 8 + g() * 40, 20 + g() * 50]) };
    rcache.set(rm.id, r);
  }
  return r;
}
/* ---------- carcasa de cada sala: material, estructura, instalaciones y desgaste (precalculada) ---------- */
const MAT = { tile: ['infirmary', 'kitchen', 'lab', 'water', 'well'], steel: ['airlock', 'armory', 'power', 'generator', 'battery', 'vent', 'stairs', 'elevator', 'defense'] };
const matOf = (t) => MAT.tile.includes(t) ? 'tile' : MAT.steel.includes(t) ? 'steel' : 'concrete';
const STRIPE = { airlock: '#c9a43a', command: '#4fd1b5', radio: '#e2a654', armory: '#b0412f', workshop: '#d88a3a', storage: '#8a8a6a', dorm: '#5a7ab0', meeting: '#9a6a4a',
  kitchen: '#c9a43a', mess: '#a8763a', library: '#7a5a3a', infirmary: '#3aa58a', lab: '#7ec850', research: '#5a8ad0', gym: '#c05a3a', greenhouse: '#6aa84a',
  power: '#e8c23a', generator: '#e8c23a', battery: '#4fd1b5', vent: '#8aa0a8', water: '#3a8ad0', well: '#3a8ad0', defense: '#c03a2a', stairs: '#c9a43a', elevator: '#c9a43a' };
function bakeShell(r) {
  const k = Math.min(3, Math.max(2, Math.round((window.devicePixelRatio || 1) * 1.2))), w = r.w, h = r.h, t = r.type, sp = SPEC[t], mat = matOf(t), g0 = rng(hash(r.id + t));
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
  const g = cv.getContext('2d'); g.scale(k, k);
  const F = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
  const L = (x1, y1, x2, y2, col, lw = 1) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const fy = h - 9, wall = sp.wall;
  F(0, 0, w, h, wall);
  // textura de suciedad compartida
  g.save(); g.globalAlpha = 0.85; g.fillStyle = g.createPattern(BK.grungeTexture(), 'repeat'); g.fillRect(0, 0, w, h); g.restore();
  if (mat === 'concrete') {
    for (let x = 0; x < w; x += 40) { L(x + 0.5, 10, x + 0.5, fy, 'rgba(0,0,0,.35)', 1); L(x + 1.5, 10, x + 1.5, fy, 'rgba(255,255,255,.05)', 1); }
    L(0, h * 0.36, w, h * 0.36, 'rgba(0,0,0,.25)', 1);
    g.fillStyle = 'rgba(0,0,0,.4)'; for (let x = 20; x < w; x += 40) for (let y = 26; y < fy - 20; y += 34) { g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill(); }
  } else if (mat === 'tile') {
    const tc = BK.tone(wall, 0.12);
    F(0, 10, w, h * 0.62 - 10, tc);
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 0.8; g.beginPath();
    for (let x = 0; x < w; x += 11) { g.moveTo(x + 0.5, 10); g.lineTo(x + 0.5, h * 0.62); }
    for (let y = 10; y < h * 0.62; y += 11) { g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); }
    g.stroke();
    for (let i = 0; i < w / 40; i++) { const x = Math.floor(g0() * w / 11) * 11, y = 10 + Math.floor(g0() * 6) * 11; F(x + 1, y + 1, 10, 10, g0() < 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(40,30,20,.5)'); }
  } else {
    for (let x = 0; x < w; x += 58) for (let y = 10; y < fy; y += 44) {
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 58, 44);
      L(x + 1.5, y + 1.5, x + 57, y + 1.5, 'rgba(255,255,255,.07)', 1);
      g.fillStyle = 'rgba(20,16,12,.7)'; for (const [a, b] of [[4, 4], [54, 4], [4, 40], [54, 40]]) { g.beginPath(); g.arc(x + a, y + b, 1.3, 0, 7); g.fill(); }
      if (g0() < 0.5) { const gr = g.createLinearGradient(0, y + 4, 0, y + 44); gr.addColorStop(0, 'rgba(120,60,25,.35)'); gr.addColorStop(1, 'rgba(120,60,25,0)'); F(x + 4 + g0() * 50, y + 5, 2, 36, gr); }
    }
  }
  // zócalo inferior con franja de color propia de la sala
  const zy = h * 0.62;
  F(0, zy, w, fy - zy, 'rgba(0,0,0,.22)');
  F(0, zy, w, 3, STRIPE[t] || '#888'); F(0, zy + 3, w, 1, 'rgba(0,0,0,.5)');
  g.globalAlpha = 0.5; F(0, zy - 1, w, 1, 'rgba(255,255,255,.25)'); g.globalAlpha = 1;
  // manchas, óxido y grietas
  const TR = r.tier || 1;
  for (const [x, y, sz, a] of (TR === 1 ? r.stains : TR === 2 ? r.stains.slice(0, 4) : [])) { g.fillStyle = `rgba(0,0,0,${0.08 + a * 0.12})`; g.beginPath(); g.ellipse(x, y, sz, sz * 0.6, 0, 0, 7); g.fill(); }
  for (const [x, y, l] of (TR === 1 ? r.rust : TR === 2 ? r.rust.slice(0, 2) : [])) { const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(120,62,28,.4)'); gr.addColorStop(1, 'rgba(120,62,28,0)'); F(x, y, 3, l, gr); }
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 0.8;
  for (let i = 0; i < (TR === 1 ? 4 + w / 80 : TR === 2 ? 1 + w / 200 : 0); i++) { let x = g0() * w, y = 14 + g0() * 30; g.beginPath(); g.moveTo(x, y); for (let s2 = 0; s2 < 5; s2++) g.lineTo(x += (g0() - 0.5) * 12, y += 4 + g0() * 7); g.stroke(); }
  const dirt = g.createLinearGradient(0, fy - 30, 0, fy); dirt.addColorStop(0, 'rgba(30,22,14,0)'); dirt.addColorStop(1, 'rgba(30,22,14,.45)'); F(0, fy - 30, w, 30, dirt);
  // desgaste localizado: roces, marcas de arrastre y pequeñas manchas de humedad.
  // Se hornea con la semilla de la sala, por lo que no añade trabajo al bucle de renderizado.
  g.save();
  for (let i = 0; i < Math.max(5, Math.floor(w / 22)); i++) {
    const sx = 9 + g0() * Math.max(1, w - 18), sy = fy - 4 - g0() * 23;
    const sw = 2 + g0() * 10, sh = 0.5 + g0() * 1.8;
    g.fillStyle = i % 3 ? 'rgba(8,7,6,.16)' : 'rgba(190,170,135,.09)';
    g.beginPath(); g.ellipse(sx, sy, sw, sh, (g0() - 0.5) * 0.18, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < Math.max(3, Math.floor(w / 55)); i++) {
    const sx = 8 + g0() * Math.max(1, w - 16), sy = 18 + g0() * Math.max(1, fy - 28);
    g.strokeStyle = 'rgba(8,7,6,.24)'; g.lineWidth = 0.55;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (g0() - 0.5) * 7, sy + 2 + g0() * 5); g.stroke();
  }
  g.restore();
  // nivel de la sala: pintura y acabados (II, III) o deterioro y apaños (I)
  if (TR >= 2) { g.globalAlpha = TR === 3 ? 0.3 : 0.18; F(7, zy + 4, w - 14, fy - zy - 4, STRIPE[t] || '#888'); g.globalAlpha = 1; }
  if (TR === 3) {
    F(7, 11, w - 14, zy - 11, 'rgba(225,220,200,.07)');
    for (let x = 60; x < w - 10; x += 60) L(x + 0.5, 11, x + 0.5, zy, 'rgba(0,0,0,.18)', 1);
  }
  if (TR === 1 && !['stairs', 'elevator'].includes(t)) {
    // hueco con la roca a la vista, tablones de apuntalamiento y un plástico sujeto con cinta
    const hx = 20 + g0() * Math.max(10, w - 90), hy = 36 + g0() * 20, hw = 34 + g0() * 20, hh = 22 + g0() * 12;
    g.fillStyle = '#2a241c'; g.beginPath(); g.moveTo(hx, hy + hh * 0.4);
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 2; g.lineTo(hx + hw / 2 + Math.cos(a) * (hw / 2) * (0.75 + g0() * 0.3), hy + hh / 2 + Math.sin(a) * (hh / 2) * (0.75 + g0() * 0.3)); }
    g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(90,80,64,.8)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(hx + 8 + g0() * (hw - 16), hy + 6 + g0() * (hh - 12), 2 + g0() * 3, 0, 7); g.fill(); }
    const px = g0() < 0.5 ? 12 : w - 40;
    g.save(); g.translate(px, fy); g.rotate(-1.05); F(0, -3, h * 0.75, 6, '#6a5236'); g.strokeStyle = 'rgba(14,10,7,.8)'; g.lineWidth = 0.8; g.strokeRect(0, -3, h * 0.75, 6); g.restore();
    const sx = 30 + g0() * Math.max(10, w - 100);
    g.fillStyle = 'rgba(200,210,215,.16)'; g.beginPath(); g.moveTo(sx, 30); g.lineTo(sx + 40, 31); g.lineTo(sx + 44, 66); g.lineTo(sx - 3, 70); g.fill();
    F(sx - 2, 29, 10, 3, 'rgba(190,170,110,.75)'); F(sx + 34, 30, 10, 3, 'rgba(190,170,110,.75)');
    g.fillStyle = 'rgba(60,80,90,.35)'; g.beginPath(); g.ellipse(w * (0.3 + g0() * 0.4), fy - 1, 22, 2.5, 0, 0, 7); g.fill();
  }
  if (BK.bakeDecor && r.room) BK.bakeDecor(g, r.room, w, h, fy); // v0.11: decoración elegida por el jugador
  // pilastras de hormigón en los extremos (profundidad)
  for (const [x, dir] of [[0, 1], [w - 7, -1]]) {
    F(x, 0, 7, h, BK.tone(wall, -0.25)); F(dir > 0 ? x + 6 : x, 0, 1, h, 'rgba(255,255,255,.06)');
    const sg = g.createLinearGradient(dir > 0 ? 7 : w - 7, 0, dir > 0 ? 22 : w - 22, 0); sg.addColorStop(0, 'rgba(0,0,0,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); F(dir > 0 ? 7 : w - 22, 0, 15, h, sg);
  }
  // forjado del techo, viga y sombra
  F(0, 0, w, 9, '#15130f'); F(0, 9, w, 2, BK.tone(wall, -0.4));
  const cs = g.createLinearGradient(0, 11, 0, 40); cs.addColorStop(0, 'rgba(0,0,0,.45)'); cs.addColorStop(1, 'rgba(0,0,0,0)'); F(0, 11, w, 29, cs);
  // instalaciones: tuberías con bridas y abrazaderas, bandeja de cables, conducto de ventilación
  const pipe = (y, d, col) => {
    const pg = g.createLinearGradient(0, y - d / 2, 0, y + d / 2); pg.addColorStop(0, BK.tone(col, 0.25)); pg.addColorStop(0.5, col); pg.addColorStop(1, BK.tone(col, -0.45));
    F(0, y - d / 2, w, d, pg); L(0, y - d / 2, w, y - d / 2, 'rgba(14,10,7,.8)', 0.8); L(0, y + d / 2, w, y + d / 2, 'rgba(14,10,7,.8)', 0.8);
    for (let x = 30 + g0() * 30; x < w; x += 70 + g0() * 30) { F(x, y - d / 2 - 1.5, 3, d + 3, BK.tone(col, -0.2)); g.strokeStyle = 'rgba(14,10,7,.8)'; g.lineWidth = 0.7; g.strokeRect(x, y - d / 2 - 1.5, 3, d + 3); }
    for (let x = 50; x < w; x += 90) L(x, 9, x, y - d / 2, '#2a2722', 1.2);
  };
  const pipeCol = t === 'water' || t === 'well' ? '#3a6a80' : t === 'kitchen' || t === 'mess' ? '#6a6a60' : '#5c6062';
  pipe(16, 5, pipeCol);
  if (w > 100) pipe(23, 3.5, mat === 'steel' ? '#8a3a28' : '#6a4a2e');
  // cables colgando
  g.lineWidth = 1.1;
  if (TR < 3) for (const col of ['#141414', '#2a2a2a', '#3a2a1a']) { g.strokeStyle = col; g.beginPath(); for (let x = 0; x < w; x += 60) { g.moveTo(x, 28); g.quadraticCurveTo(x + 30, 33 + g0() * (TR === 1 ? 10 : 4), x + 60, 28); } g.stroke(); }
  else { F(0, 27, w, 3, '#3a3c3a'); F(0, 27, w, 1, '#5a5c5a'); for (let x = 20; x < w; x += 50) F(x, 22, 2, 5, '#2a2c2a'); }
  if (w >= 160 && !['greenhouse', 'stairs', 'elevator'].includes(t)) {
    const dx = w * 0.42, dw = Math.min(120, w * 0.3);
    F(dx, 10, dw, 11, '#4a4e4c'); F(dx, 10, dw, 2, '#6a6e6a'); g.strokeStyle = 'rgba(14,10,7,.85)'; g.lineWidth = 0.9; g.strokeRect(dx + 0.5, 10.5, dw - 1, 10.5);
    for (let x = dx + 8; x < dx + dw - 4; x += 22) L(x, 10.5, x, 21, 'rgba(14,10,7,.6)', 0.8);
    F(dx + dw / 2 - 9, 21, 18, 4, '#2a2c2a'); for (let i = 0; i < 4; i++) L(dx + dw / 2 - 7 + i * 4.5, 21.5, dx + dw / 2 - 7 + i * 4.5, 24.5, '#111', 0.8);
  }
  // suelo de chapa con relieve y bordes de peligro en salas técnicas
  F(0, fy, w, 9, '#1d1b17'); F(0, fy, w, 1.5, '#5a564a'); F(0, fy + 1.5, w, 1, 'rgba(0,0,0,.5)');
  if (TR === 3) { F(0, fy + 2.5, w, h - fy - 2.5, '#2a2c2a'); F(0, fy + 2.5, w, 1, 'rgba(255,255,255,.08)'); F(0, h - 3, w, 1.5, 'rgba(226,190,80,.55)'); }
  else { g.fillStyle = 'rgba(255,255,255,.06)';
  for (let x = 2; x < w; x += 6) for (let y = fy + 3; y < h - 1; y += 3) g.fillRect(x + ((y | 0) % 2 ? 3 : 0), y, 2.2, 0.8); }
  if (mat === 'steel' && t !== 'stairs' && t !== 'elevator') for (let x = 0; x < w; x += 14) { g.fillStyle = (x / 14) % 2 ? '#c9a43a' : '#1a1814'; g.beginPath(); g.moveTo(x, fy - 3); g.lineTo(x + 7, fy - 3); g.lineTo(x + 4, fy); g.lineTo(x - 3, fy); g.fill(); }
  if (TR === 3 && !['stairs', 'elevator'].includes(t)) { F(w - 40, 34, 24, 9, '#1f6a3a'); g.fillStyle = '#d8f0dc'; g.font = '700 6px "Barlow Condensed", sans-serif'; g.fillText('SALIDA', w - 37, 41); }
  // Elemento arquitectónico focal por función: cada estancia deja de ser solo una caja
  // con tuberías y adquiere una silueta ambiental propia. Todo queda horneado en r.shell.
  const focal = {
    command: 'panel', radio: 'panel', research: 'panel', lab: 'glass',
    infirmary: 'cross', kitchen: 'rack', mess: 'rack', greenhouse: 'grow',
    generator: 'machine', workshop: 'machine', power: 'machine', battery: 'machine',
    armory: 'rack', defense: 'rack', storage: 'shelf', library: 'shelf',
    water: 'tank', well: 'tank', airlock: 'gate', vent: 'fan', gym: 'rack', meeting: 'panel', dorm: 'shelf'
  }[t] || (mat === 'steel' ? 'machine' : 'panel');
  const fx = Math.max(18, Math.min(w - 54, w * 0.68)), fy0 = Math.max(31, zy - 34);
  g.save();
  if (focal === 'panel') {
    F(fx, fy0, 34, 23, '#202522'); F(fx + 2, fy0 + 2, 30, 15, '#35443e');
    F(fx + 4, fy0 + 4, 11, 6, '#8b9b83'); F(fx + 17, fy0 + 4, 12, 2, '#c4a85a');
    for (let i=0;i<3;i++) F(fx + 4 + i*8, fy0 + 11, 5, 1, i===1?'#bd684b':'#6f8874');
    F(fx + 13, fy0 + 23, 8, 7, '#292a26');
  } else if (focal === 'glass') {
    F(fx, fy0 - 3, 37, 29, '#252d2d'); F(fx + 3, fy0, 31, 23, 'rgba(75,119,111,.55)');
    L(fx + 18, fy0, fx + 18, fy0 + 23, 'rgba(190,211,190,.55)', 1.2);
    L(fx + 3, fy0 + 11, fx + 34, fy0 + 11, 'rgba(190,211,190,.4)', 1);
  } else if (focal === 'cross') {
    F(fx + 5, fy0, 26, 25, '#d0c9b6'); F(fx + 16, fy0 + 4, 5, 17, '#9d3932'); F(fx + 10, fy0 + 10, 17, 5, '#9d3932');
    F(fx + 1, fy0 + 26, 34, 3, '#34302a');
  } else if (focal === 'grow') {
    F(fx, fy0 + 18, 38, 8, '#4c4434');
    for (let i=0;i<4;i++){ const xx=fx+5+i*9; L(xx,fy0+18,xx-2,fy0+5,'#66804c',1.5); L(xx,fy0+13,xx+4,fy0+8,'#8a9b57',1.5); }
    F(fx - 2, fy0 + 26, 42, 3, '#27251f');
  } else if (focal === 'fan') {
    F(fx, fy0, 34, 27, '#343a38'); g.strokeStyle = '#89908a'; g.lineWidth = 1.2; g.strokeRect(fx + 2, fy0 + 2, 30, 23);
    g.beginPath(); g.arc(fx+17,fy0+13.5,8,0,Math.PI*2); g.stroke();
    for(let i=0;i<4;i++){ const a=i*Math.PI/2; L(fx+17,fy0+13.5,fx+17+Math.cos(a)*7,fy0+13.5+Math.sin(a)*7,'#a3a99d',1.5); }
  } else if (focal === 'tank') {
    F(fx + 4, fy0 - 2, 25, 28, '#3b5860'); F(fx + 6, fy0, 21, 3, '#77939a');
    L(fx + 8,fy0+5,fx+8,fy0+24,'rgba(190,215,214,.45)',1); L(fx+25,fy0+5,fx+25,fy0+24,'rgba(10,20,22,.6)',1);
    F(fx + 1, fy0 + 27, 31, 3, '#242523');
  } else if (focal === 'gate') {
    F(fx, fy0 - 6, 38, 34, '#292c29'); F(fx + 4, fy0 - 2, 30, 27, '#55594f');
    for(let i=0;i<5;i++) F(fx+7+i*6,fy0,2,22,'#242723');
    F(fx+16,fy0+8,5,3,'#c39d4e');
  } else {
    F(fx, fy0 + 2, 38, 24, '#34332e'); F(fx + 3, fy0 + 5, 32, 17, '#565044');
    for(let i=0;i<4;i++){ F(fx+5+i*8,fy0+7,5,13,'#282925'); L(fx+7+i*8,fy0+8,fx+7+i*8,fy0+18,'rgba(210,180,115,.22)',.7); }
    F(fx + 1, fy0 + 26, 36, 3, '#211f1b');
  }
  g.restore();
  // código estarcido de la sala
  g.font = '700 9px "Barlow Condensed", sans-serif'; g.fillStyle = 'rgba(230,220,190,.16)';
  if (t !== 'stairs' && t !== 'elevator') g.fillText(`P${r.room.lvl + 1}-${String(r.room.col + 1).padStart(2, '0')}`, w - 36, zy - 6);
  // humedad y desgaste: chorreones bajo el techo, manchas de salitre y mugre en el zócalo
  const tier = r.room.tier || 1, wet = t === 'water' || t === 'well' || t === 'greenhouse' ? 1.6 : 1;
  const nS = Math.round((w / 60) * (tier === 1 ? 1.4 : tier === 2 ? 0.9 : 0.45) * wet);
  for (let i = 0; i < nS; i++) {
    const x = g0() * w, len = 18 + g0() * (h * 0.5), sw = 2 + g0() * 5;
    const gr = g.createLinearGradient(0, 12, 0, 12 + len); gr.addColorStop(0, 'rgba(18,14,8,.32)'); gr.addColorStop(1, 'rgba(18,14,8,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - sw, 12); g.lineTo(x + sw, 12); g.lineTo(x + sw * 0.3, 12 + len); g.lineTo(x - sw * 0.2, 12 + len * 0.9); g.fill();
    if (g0() < 0.4) { F(x + sw * 0.1, 12, 0.8, len * 0.8, 'rgba(0,0,0,.18)'); }
  }
  for (let i = 0; i < Math.round(w / 110 * wet); i++) {
    const x = g0() * w, y = h * (0.45 + g0() * 0.35), rr = 10 + g0() * 24;
    const sg = g.createRadialGradient(x, y, 0, x, y, rr);
    sg.addColorStop(0, g0() < 0.5 ? 'rgba(20,24,18,.22)' : 'rgba(200,196,170,.07)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  const zg = g.createLinearGradient(0, fy - 26, 0, fy); zg.addColorStop(0, 'rgba(12,9,6,0)'); zg.addColorStop(1, 'rgba(12,9,6,.42)');
  F(0, fy - 26, w, 26, zg);
  // reflejo húmedo y desgaste del suelo
  F(0, fy, w, 1, 'rgba(255,240,210,.08)');
  for (let i = 0; i < w / 14; i++) F(g0() * w, fy + 1 + g0() * 7, 3 + g0() * 12, 0.8, 'rgba(0,0,0,.25)');
  // grano fino (película)
  for (let i = 0; i < w * h / 70; i++) { const v = g0(); F(g0() * w, g0() * h, 1, 1, v < 0.5 ? 'rgba(0,0,0,.14)' : 'rgba(255,240,220,.05)'); }
  // oclusión ambiental en esquinas
  const vg = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.3, w / 2, h * 0.55, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); F(0, 0, w, h, vg);
  return cv;
}
function shell(r) {
  if (!r.shell) r.shell = bakeShell(r);
  c.imageSmoothingEnabled = false; c.drawImage(r.shell, r.x, r.y, r.w, r.h); c.imageSmoothingEnabled = true;
}
const lampsOf = (r) => (r.w > 300 ? [r.x + r.w * 0.27, r.x + r.w * 0.73] : [r.x + r.w / 2]);
/* ---------- alumbrado: mapa de luz por sala ----------
   Cada sala tiene una atmósfera propia (color de la penumbra, temperatura de la luz y fuentes locales).
   El mapa de luz se calcula una vez a baja resolución y se aplica con «multiply» sobre la sala ya dibujada
   (paredes, utilería y personas); después se suman los focos, los haces y los brillos de las pantallas. */
const ATMOS = {
  // amb: penumbra (multiply) · k: intensidad de los focos · fx: efecto ambiental discreto
  airlock: { amb: '#4a3f5c', k: 0.8, fx: 'mist' }, command: { amb: '#3a4e4c', k: 0.85 }, radio: { amb: '#4a4236', k: 0.75 },
  armory: { amb: '#3f362c', k: 0.7 }, workshop: { amb: '#4c3f30', k: 0.9, fx: 'sparks' }, storage: { amb: '#3e372e', k: 0.75 },
  dorm: { amb: '#3e3428', k: 0.7 }, meeting: { amb: '#4a3e30', k: 0.85 }, kitchen: { amb: '#54452f', k: 0.95, fx: 'steam' },
  mess: { amb: '#4e4030', k: 0.9 }, library: { amb: '#463826', k: 0.8 }, infirmary: { amb: '#4a5a58', k: 1.05 },
  lab: { amb: '#3a5040', k: 0.95 }, research: { amb: '#3e4858', k: 0.95 }, gym: { amb: '#4a3e30', k: 0.85 },
  greenhouse: { amb: '#4a3652', k: 1.0, fx: 'spores' }, power: { amb: '#4e3a24', k: 0.85, fx: 'sparks' }, vent: { amb: '#3e4644', k: 0.8, fx: 'mist' },
  water: { amb: '#304a56', k: 0.9, fx: 'drip' }, well: { amb: '#2e4450', k: 0.85, fx: 'drip' }, generator: { amb: '#4e3a24', k: 0.85, fx: 'sparks' },
  battery: { amb: '#304a42', k: 0.8 }, defense: { amb: '#443428', k: 0.75 }, stairs: { amb: '#3a342c', k: 0.7 }, elevator: { amb: '#34302a', k: 0.7 }
};
const lmScratch = [];
function lightMap(r, off) {
  const rm = r.room, tier = rm.tier || 1, at = ATMOS[r.type] || { amb: '#40382e', k: 0.8 }, sp = SPEC[r.type];
  // se recalcula solo si cambia la sala (tamaño, nivel, energía) o aparecen fuentes de luz nuevas
  const key = `${r.w}x${r.h}|${tier}|${off ? 1 : 0}`, nq = (r.gq || []).length;
  if (r.lm && r.lmKey === key && nq <= r.lmN) return r.lm;
  r.lmN = nq;
  const sc = 0.25, w = Math.max(8, Math.ceil(r.w * sc)), h = Math.max(8, Math.ceil(r.h * sc));
  const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h; const g = cv2.getContext('2d');
  // penumbra: más oscura en salas sin mejorar, casi negra sin energía
  g.fillStyle = BK.tone(at.amb, off ? -0.45 : [0, 0.2, 0.3, 0.38][tier]); g.fillRect(0, 0, w, h);
  const tg = g.createLinearGradient(0, 0, 0, 34 * sc); tg.addColorStop(0, 'rgba(0,0,0,.45)'); tg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = tg; g.fillRect(0, 0, w, 34 * sc);
  g.globalCompositeOperation = 'lighter';
  const pool = (x, y, rx, ry, col, a) => {
    g.save(); g.translate(x * sc, y * sc); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx * sc); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.55, rgba(col, a * 0.35)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(-rx * sc, -rx * sc, rx * 2 * sc, rx * 2 * sc); g.restore();
  };
  if (!off && r.type !== 'elevator') {
    const k = at.k * [0, 0.85, 1, 1.12][tier];
    for (const lx of lampsOf(r)) {
      const x = lx - r.x;
      pool(x, 18, Math.min(150, r.w * 0.55), 70, sp.lamp, 0.75 * k);          // halo del foco
      pool(x, r.h * 0.62, Math.min(130, r.w * 0.5), r.h * 0.5, sp.lamp, 0.55 * k); // cono
      pool(x, r.h - 9, Math.min(120, r.w * 0.45), 22, sp.lamp, 0.6 * k);     // charco de luz en el suelo
    }
  }
  // fuentes propias de la sala: pantallas, fuegos, leds, lámparas de cultivo…
  for (const [x, y, rad, col, a] of r.gq || []) {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(col); if (!m) continue;
    const hex = '#' + [m[1], m[2], m[3]].map((v) => (+v).toString(16).padStart(2, '0')).join('');
    pool(x - r.x, y - r.y, rad * 1.6, rad * 1.3, hex, Math.min(0.9, 0.55 * (off ? 0.4 : 1) * Math.max(0.3, a || 1)));
  }
  r.lm = cv2; r.lmKey = key; return cv2;
}
const pr = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
function lighting(r, t) {
  const rm = r.room, sp = SPEC[r.type], at = ATMOS[r.type] || {};
  const off = rm._powered === false || rm.state === 'build';
  const tier = rm.tier || 1;
  // parpadeo: las salas sin mejorar tienen una instalación eléctrica precaria
  const fl = pr(Math.floor(t * 3) + rm.id * 13.7);
  const flick = !off && tier === 1 && fl < 0.035 ? 0.45 : 1;
  const f = off ? 0.08 : (0.97 + Math.sin(t * 9 + r.x) * 0.03) * flick;
  c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
  // 1) mapa de luz sobre todo lo dibujado
  const lm = lightMap(r, off);
  c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(lm, r.x, r.y, r.w, r.h);
  if (flick < 1) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(r.x, r.y, r.w, r.h); }
  c.globalCompositeOperation = 'source-over';
  // sombra de contacto bajo el techo y en el rodapié (profundidad)
  // 2) luminarias y haces
  if (r.type !== 'elevator') for (const lx of lampsOf(r)) {
    const sw = Math.sin(t * 0.8 + r.x) * 1.5;
    if (tier === 1) { line(lx, r.y + 9, lx + sw, r.y + 17, '#141310', 1); c.fillStyle = '#2a2722'; c.beginPath(); c.moveTo(lx + sw - 6, r.y + 21); c.lineTo(lx + sw - 2, r.y + 16); c.lineTo(lx + sw + 2, r.y + 16); c.lineTo(lx + sw + 6, r.y + 21); c.fill(); c.fillStyle = rgba(sp.lamp, 0.95 * f); ell(lx + sw, r.y + 21, 2.6, 2); c.fill(); }
    else if (tier === 2) { R(lx - 10, r.y + 8, 20, 4, '#141310'); R(lx - 7, r.y + 12, 14, 2, rgba(sp.lamp, 0.95 * f)); }
    else { R(lx - 27, r.y + 8, 54, 4, '#2a2c2a'); R(lx - 24, r.y + 12, 48, 2, rgba(sp.lamp, 0.98 * f)); }
    if (!off) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const bx = lx + (tier === 1 ? sw : 0), hw0 = tier === 3 ? 24 : 6, hw1 = Math.min(tier === 3 ? 90 : 64, r.w / 2);
      const cg = c.createLinearGradient(0, r.y + 13, 0, r.fy); cg.addColorStop(0, rgba(sp.lamp, 0.11 * f)); cg.addColorStop(0.7, rgba(sp.lamp, 0.03 * f)); cg.addColorStop(1, rgba(sp.lamp, 0));
      c.fillStyle = cg; c.beginPath(); c.moveTo(bx - hw0, r.y + 13); c.lineTo(bx + hw0, r.y + 13); c.lineTo(bx + hw1, r.fy); c.lineTo(bx - hw1, r.fy); c.fill();
      c.restore();
      glow(bx, r.y + 16, tier === 3 ? 46 : 30, rgba(sp.lamp, 0.55), f);
      glow(bx, r.fy - 2, Math.min(70, r.w * 0.3), rgba(sp.lamp, 0.1), f);
      // motas de polvo dentro del haz
      if (cam.z > 0.7) {
        c.fillStyle = rgba(sp.lamp, 0.5 * f);
        for (let i = 0; i < 7; i++) {
          const s0 = pr(i * 3.1 + r.id), yy = r.y + 24 + ((s0 * 999 + t * (3 + s0 * 4)) % (r.fy - r.y - 30));
          const spread = hw0 + (hw1 - hw0) * ((yy - r.y - 13) / (r.fy - r.y - 13));
          const xx = bx + (pr(i * 7.3 + r.id) - 0.5) * 1.6 * spread + Math.sin(t * 0.7 + i) * 3;
          c.fillRect(xx, yy, 0.9, 0.9);
        }
      }
    }
  }
  // 3) brillos propios de la sala (pantallas, fuegos, leds), ya por encima de la penumbra
  for (const q of r.gq || []) glow(q[0], q[1], q[2], q[3], (q[4] == null ? 1 : q[4]) * (off ? 0.3 : 1));
  // 4) efectos ambientales discretos
  if (!off && cam.z > 0.6) atmosFx(r, t, at.fx);
  c.restore();
}
function atmosFx(r, t, fx) {
  if (!fx) return;
  const id = r.room.id;
  if (fx === 'steam' || fx === 'mist') {
    const n = fx === 'steam' ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const ph = (t * (fx === 'steam' ? 0.35 : 0.12) + i / n + pr(id + i)) % 1;
      const x = r.x + r.w * (fx === 'steam' ? 0.18 + 0.12 * (i % 2) : pr(i * 9 + id)) + Math.sin(t + i) * 6;
      const y = (fx === 'steam' ? r.fy - 46 : r.fy - 10) - ph * (fx === 'steam' ? 70 : 30);
      const rad = 10 + ph * 22, a = (fx === 'steam' ? 0.09 : 0.05) * Math.sin(ph * Math.PI);
      const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(220,215,205,${a})`); g.addColorStop(1, 'rgba(220,215,205,0)');
      c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  } else if (fx === 'sparks') {
    const cyc = Math.floor(t * 0.6 + id);
    if (pr(cyc * 1.7 + id) < 0.25) {
      const ph = (t * 0.6 + id) % 1, x0 = r.x + r.w * (0.25 + pr(cyc) * 0.5), y0 = r.y + r.h * 0.55;
      if (ph < 0.35) {
        glow(x0, y0, 16, 'rgba(255,200,120,.7)', 1 - ph / 0.35);
        c.strokeStyle = `rgba(255,220,150,${0.9 - ph * 2})`; c.lineWidth = 0.8; c.beginPath();
        for (let i = 0; i < 6; i++) { const a = pr(cyc * 3 + i) * Math.PI - Math.PI, d = 4 + ph * 30 * (0.5 + pr(i + cyc)); c.moveTo(x0 + Math.cos(a) * d * 0.6, y0 + Math.sin(a) * d * 0.6 + ph * ph * 40); c.lineTo(x0 + Math.cos(a) * d, y0 + Math.sin(a) * d + ph * ph * 60); }
        c.stroke();
      }
    }
  } else if (fx === 'drip') {
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.9 + pr(id + i * 5)) % 1, x = r.x + r.w * (0.15 + pr(id * 3 + i) * 0.7);
      const y = r.y + 30 + ph * (r.fy - r.y - 30);
      c.fillStyle = `rgba(170,210,235,${0.55 * (1 - ph * 0.5)})`; c.fillRect(x, y, 1, 2.2);
      if (ph > 0.94) { c.strokeStyle = 'rgba(170,210,235,.35)'; c.lineWidth = 0.6; ell(x, r.fy - 1, 3 + (ph - 0.94) * 80, 0.8); c.stroke(); }
    }
  } else if (fx === 'spores') {
    for (let i = 0; i < 10; i++) {
      const x = r.x + ((pr(i + id) * r.w + t * 4 * (0.5 + pr(i * 2))) % r.w), y = r.y + 40 + ((pr(i * 3 + id) * 80 - t * 3 * (0.5 + pr(i))) % 80 + 80) % 80;
      c.fillStyle = 'rgba(255,190,235,.35)'; c.fillRect(x, y, 1, 1);
    }
  }
}
function construction(r, rm, t) {
  const job = BK.S.jobs.find((j) => j.room === rm.id);
  const k = job ? Math.min(1, job.t / job.total) : 0;
  if (rm.state === 'build') {
    c.fillStyle = 'rgba(20,17,13,.72)'; c.fillRect(r.x, r.y, r.w, r.h);
    for (let x = r.x + 12; x < r.x + r.w; x += 46) { R(x, r.y + 10, 4, r.h - 19, '#6a5330'); }
    for (let yy = r.y + 40; yy < r.fy; yy += 34) R(r.x + 8, yy, r.w - 16, 3, '#6a5330');
    if (Math.sin(t * 11 + rm.id) > 0.5) { const sx = r.x + 20 + ((t * 37 + rm.id * 13) % (r.w - 40)); glow(sx, r.fy - 40, 14, 'rgba(255,200,120,.9)'); }
  }
  if (rm.state !== 'ok') {
    for (let i = 0; i < Math.ceil(r.w / 24); i++) R(r.x + i * 24, r.fy + 2, 12, 6, '#c9a43a');
    const bw = Math.min(r.w - 20, 140), bx = r.x + (r.w - bw) / 2, by = r.y + r.h / 2 - 4;
    R(bx - 4, by - 18, bw + 8, 34, 'rgba(8,8,7,.82)');
    c.fillStyle = '#e2a654'; c.font = '600 12px "Barlow Condensed", sans-serif'; c.textAlign = 'center';
    c.fillText({ build: 'En construcción', upgrade: 'Mejorando', expand: 'Ampliando', move: 'Trasladando' }[rm.state] + ' · ' + Math.floor(k * 100) + ' %', bx + bw / 2, by - 4);
    c.textAlign = 'start';
    R(bx, by + 4, bw, 6, '#2a2925'); R(bx, by + 4, bw * k, 6, '#e2a654');
  }
}
function frame(r, rm) {
  c.strokeStyle = '#191814'; c.lineWidth = 6; c.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  c.strokeStyle = '#3d3a32'; c.lineWidth = 1; c.strokeRect(r.x - 0.5, r.y - 0.5, r.w + 1, r.h + 1);
  R(r.x - 3, r.y + r.h + 3, r.w + 6, G.PITCH - G.RH - 6, '#26241f');
  const v = BK.view;
  if (v.selRoom === rm.id) { c.strokeStyle = '#6fb3a6'; c.lineWidth = 3; c.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3); }
  if (v.tutRoom && (v.tutRoom === rm.type || v.tutRoom === '*') && rm.state === 'ok') { c.strokeStyle = `rgba(226,166,84,${0.55 + 0.45 * Math.sin(performance.now() / 180)})`; c.lineWidth = 4; c.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); }
}
function plate(r, rm) {
  const d = CAT[rm.type];
  if (d.connector) return;
  c.font = '600 13px "Barlow Condensed", sans-serif';
  let name = d.n; while (c.measureText(name).width > r.w - 44 && name.length > 4) name = name.slice(0, -2) + '…';
  const tw = c.measureText(name).width, tierTxt = ['', ' II', ' III'][rm.tier - 1];
  const slots = BK.slots(rm), ws = BK.workers(rm).length;
  const w = tw + 14 + c.measureText(tierTxt).width + (slots ? Math.min(slots, 6) * 7 + 6 : 0);
  c.fillStyle = 'rgba(8,8,7,.72)'; c.beginPath(); c.roundRect(r.x + 5, r.y + 17, Math.min(w, r.w - 10), 19, 2); c.fill();
  c.fillStyle = '#d9d2c0'; c.fillText(name, r.x + 11, r.y + 31);
  c.fillStyle = '#e2a654'; c.fillText(tierTxt, r.x + 11 + tw, r.y + 31);
  for (let i = 0; i < Math.min(slots, 6); i++) { c.fillStyle = i < ws ? '#6fb3a6' : '#3a3830'; c.fillRect(r.x + 16 + tw + c.measureText(tierTxt).width + i * 7, r.y + 23, 5, 7); }
  let warn = '';
  if (rm.state === 'ok' && rm._powered === false) warn = 'Sin energía';
  else if (rm.state === 'ok' && slots && !ws) warn = 'Sin personal';
  else if (rm._short) warn = 'Falta ' + Object.keys(d.cons).map((k) => ({ water: 'agua', mat: 'material' })[k]).join('/');
  if (warn) { c.font = '600 12px "Barlow Condensed", sans-serif'; const ww = c.measureText(warn).width + 10; c.fillStyle = 'rgba(208,80,63,.25)'; c.fillRect(r.x + 5, r.y + 38, ww, 16); c.fillStyle = '#f08a76'; c.fillText(warn, r.x + 10, r.y + 50); }
}

function drawElevatorCars(t) {
  const cols = {};
  for (const rm of BK.S.rooms) if (rm.type === 'ascensor' && rm.state === 'ok') (cols[rm.col] = cols[rm.col] || []).push(rm.lvl);
  for (const [col, lv] of Object.entries(cols)) {
    lv.sort((a, b) => a - b);
    const top = BK.LY(lv[0]) + G.RH - 50, bot = BK.LY(lv[lv.length - 1]) + G.RH - 50;
    const k = lv.length > 1 ? (Math.sin(t * 0.5 + +col) + 1) / 2 : 0;
    const ey = top + (bot - top) * k, ex = BK.CX(+col) + 14;
    line(ex + 26, BK.LY(lv[0]), ex + 26, ey, '#5a564a', 1.2);
    R(ex, ey, 52, 48, 'rgba(30,30,26,.92)'); R(ex, ey, 52, 3, '#6a665a'); R(ex, ey + 45, 52, 3, '#6a665a');
    for (let i = 0; i < 6; i++) R(ex + 2 + i * 9, ey + 3, 1, 42, 'rgba(120,116,100,.7)');
    glow(ex + 26, ey + 6, 26, 'rgba(255,210,140,.45)');
  }
}

function drawConduits(t) {
  const off = (t * 30) % 12, S = BK.S;
  c.save(); c.setLineDash([6, 6]);
  const deficit = S._power && S._power.need > S._power.prod;
  for (let l = 0; l < G.LEVELS; l++) {
    let start = null;
    const y = BK.LY(l) + G.RH + 4;
    for (let col = 0; col <= G.COLS; col++) {
      const dug = col < G.COLS && S.cells[l][col] === 'dug';
      if (dug && start === null) start = col;
      if (!dug && start !== null) {
        const x1 = BK.CX(start) + 4, x2 = BK.CX(col) - 4;
        c.lineDashOffset = -off; line(x1, y, x2, y, deficit ? 'rgba(208,80,63,.6)' : 'rgba(226,166,84,.55)', 1.5);
        c.lineDashOffset = off; line(x1, y + 5, x2, y + 5, 'rgba(90,170,230,.45)', 1.5);
        start = null;
      }
    }
  }
  c.restore();
}

/* ---------- habitantes ---------- */
const MARK = { irene: 'story', nadia: 'story', mateo: 'memory' };
const MCOL = { bite: '#a8c25a', story: '#e8dcc0', conflict: '#d0503f', love: '#d77a8c', med: '#d0503f', mystery: '#9b88c9', memory: '#9b88c9', arrive: '#e2a654', idle: '#e2a654' };
BK.marker = (cx, x, y, k, t) => {
  const b = Math.sin(t * 3) * 1.5;
  cx.save(); cx.translate(x, y + b);
  cx.fillStyle = 'rgba(0,0,0,.65)'; cx.beginPath(); cx.moveTo(0, -10); cx.lineTo(9, 0); cx.lineTo(0, 10); cx.lineTo(-9, 0); cx.fill();
  cx.strokeStyle = MCOL[k]; cx.lineWidth = 1.8; cx.stroke();
  cx.fillStyle = MCOL[k]; cx.font = '700 11px Barlow, sans-serif'; cx.textAlign = 'center';
  cx.fillText({ bite: '☣', story: '✎', conflict: '!', love: '♥', med: '+', mystery: '?', memory: '◆', arrive: '!', idle: 'z' }[k], 0, 4); cx.textAlign = 'start';
  cx.restore();
};
function markOf(p, present) {
  const n = p.needs;
  if (p.inf && p.inf.known) return 'bite';
  if (n.salud < 50) return 'med';
  if (p.quarantine > BK.S.time) return 'mystery';
  if (n.estres > 80 || n.moral < 25) return 'conflict';
  if ((p.id === 'ramiro' && present.has('diego')) || (p.id === 'diego' && present.has('ramiro'))) return 'conflict';
  if ((p.id === 'oscar' && present.has('vale')) || (p.id === 'vale' && present.has('oscar'))) return 'love';
  return MARK[p.id] || null;
}
let dog = { x: 0, y: 0, l: 0, dir: 1, ph: 0 };
function drawPeople(t, dt) {
  const S = BK.S, present = new Set(S.people.filter((p) => !p.away).map((p) => p.id));
  for (const p of S.people) {
    if (p.away && !p.leaving && !p.returning) { p._sx = null; continue; }
    const d = BK.PERSON[p.id];
    let pose = { walk: 'walk', climb: 'climb', work: 'work', sleep: 'lie', patient: 'lie', idle: 'stand' }[p.state] || 'stand';
    let x = p.x, y = p.y, dir = p.dir;
    const rm = BK.grid.roomAt(p.lvl, BK.colOf(p.x));
    if (pose === 'climb' && rm && CAT[rm.type].connector === 'elevator') pose = 'stand';
    if (pose === 'lie') { y = p.y - (rm && CAT[rm.type].beds ? 32 : p.state === 'patient' ? 26 : 3); }
    let work = rm && BK.WORKSTYLE ? BK.WORKSTYLE[rm.type] : null, emo = BK.emoOf ? BK.emoOf(p) : null;
    // v0.6: la actividad que cada cual eligió decide la postura, el gesto y hacia quién mira
    const lp = BK.lifePose && pose !== 'walk' && pose !== 'climb' && pose !== 'lie' ? BK.lifePose(p) : null;
    if (lp) {
      if (lp.pose) pose = lp.pose;
      if (lp.work !== undefined) work = lp.work;
      emo = lp.emo || null;
      const o = lp.face && BK.person(lp.face); if (o && o.lvl === p.lvl && Math.abs(o.x - x) > 2) dir = Math.sign(o.x - x);
    } else if (pose === 'stand' && rm && rm.type === 'comedor') pose = 'sit';
    // a velocidad ×3 se desplazan tres veces más rápido: la animación pasa a carrera
    if (pose === 'walk' && S.speed === 2) pose = 'run';
    if (pose === 'lie') emo = null;
    // v0.8: la infección se ve: piel pálida y verdosa según la etapa; temblores desde «Grave»
    const ist = BK.infStage ? BK.infStage(p) : -1;
    let look = d.look;
    if (ist >= 1) { const key = d.id + ist; if (!p._infL || p._infL.k !== key) p._infL = { k: key, L: Object.assign({}, d.look, { skin: tint(d.look.skin || '#c8a080', [0, 0.22, 0.38, 0.52][ist]) }) }; look = p._infL.L; }
    if (ist >= 2 && pose !== 'walk' && pose !== 'run' && pose !== 'climb') x += Math.sin(t * 38 + p.ph) * (ist === 3 ? 0.9 : 0.5);
    p._sx = x; p._sy = y; p._pose = pose;
    BK.drawPerson(c, x, y, look, { id: p.id, dir, ph: p.ph, pose, work, emo, sleep: true, mood: BK.moodOf ? BK.moodOf(p) : null, child: BK.isChild(p.id), s: BK.isChild(p.id) ? PS * 0.95 : PS });
    if (p.state === 'sleep') { c.fillStyle = 'rgba(220,220,240,.6)'; c.font = '600 10px Barlow'; for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3) % 1; c.globalAlpha = 1 - ph; c.fillText('z', x - 30 + ph * 10 + i * 3, y - 12 - ph * 22); } c.globalAlpha = 1; }
  }
  const m = BK.person('mateo');
  if (m && !m.away && m._sx != null) {
    const tx = m.x - 22 * m.dir;
    if (Math.abs(dog.y - m.y) > 40) { dog.x = tx; dog.y = m.y; }
    const dx = tx - dog.x; dog.x += Math.sign(dx) * Math.min(Math.abs(dx), 60 * dt); dog.y = m.y; if (Math.abs(dx) > 1) dog.dir = Math.sign(dx);
    dog.ph += dt * 6;
    BK.drawDog(c, dog.x, dog.y, dog.dir, dog.ph, Math.abs(dx) < 1 && m.state === 'sleep');
  }
}
function tint(hex, k) {
  let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const a = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), b = [150, 162, 132];
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
/* infectados sueltos dentro del refugio (sim-infection.js) */
function drawWalkers(t) {
  for (const w of BK.S.walkers || []) {
    BK.drawZombie(c, w.x, BK.FLOOR(w.lvl), w.dir, t * 3 + w.k, w.k, w.v, PS * 0.95);
    const hp = Math.max(0, w.hp / 40), y = BK.FLOOR(w.lvl) - 104;
    R(w.x - 16, y, 32, 4, 'rgba(0,0,0,.6)'); R(w.x - 16, y, 32 * hp, 4, '#a8c25a');
  }
}
function headTop(p) { return p._pose === 'lie' ? p._sy - 24 : p._pose === 'sit' ? p._sy - 66 : p._sy - (BK.isChild(p.id) ? 74 : 92); }
function drawOverheads(t) {
  const S = BK.S, present = new Set(S.people.filter((p) => !p.away).map((p) => p.id)), v = BK.view;
  for (const p of S.people) {
    if (p._sx == null) continue;
    const k = markOf(p, present), top = headTop(p);
    if (k) BK.marker(c, p._sx, top, k, t + p.ph * 0.1);
    if (v.selPerson === p.id) {
      c.strokeStyle = '#6fb3a6'; c.lineWidth = 2; c.beginPath(); c.ellipse(p._sx, p._sy + 1, 14, 4.5, 0, 0, Math.PI * 2); c.stroke();
    }
    if (v.selPerson === p.id || v.names) {
      const nm = BK.PERSON[p.id].name;
      c.font = '600 13px "Barlow Condensed", sans-serif'; const tw = c.measureText(nm).width, ny = k ? top - 16 : top + 2;
      c.fillStyle = 'rgba(8,8,7,.82)'; c.beginPath(); c.roundRect(p._sx - tw / 2 - 5, ny - 13, tw + 10, 17, 2); c.fill();
      c.fillStyle = v.selPerson === p.id ? '#9fe0d3' : '#e8e0cc'; c.fillText(nm, p._sx - tw / 2, ny);
    }
  }
}

/* ---------- conversaciones: las frases vienen de la vida diaria (sim-life.js) ---------- */
function drawBubbles(dt) {
  const S = BK.S;
  if (BK.lifeFrame) BK.lifeFrame(dt);
  const shown = [];
  for (const tk of BK.lifeTalks || []) {
    if (tk.done) continue;
    const ln = tk.lines[Math.min(tk.i, tk.lines.length - 1)]; if (!ln || ln[0][0] === '!') continue;
    const p = BK.person(ln[0]); if (!p || p._sx == null || p.path.length) continue;
    shown.push([p, ln[1]]);
  }
  for (const p of S.people) if (p._say && p._sx != null && !shown.some(([q]) => q === p)) shown.push([p, p._say.txt]);
  // como mucho cuatro bocadillos a la vez, los más cercanos al centro de la vista
  const mid = cam.x + vw / 2 / cam.z;
  shown.sort((a, b) => Math.abs(a[0]._sx - mid) - Math.abs(b[0]._sx - mid));
  for (const [p, txt] of shown.slice(0, 4)) bubble(p._sx, headTop(p) - 12, txt);
}
function bubble(x, y, txt) {
  c.font = '500 12.5px Barlow, sans-serif';
  const words = txt.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (c.measureText(n).width > 160 && cur) { lines.push(cur); cur = w; } else cur = n; }
  lines.push(cur);
  const tw = Math.max(...lines.map((l) => c.measureText(l).width)), bw = tw + 14, bh = lines.length * 15 + 8;
  const vl = cam.x + insets().left / cam.z + 4, vr = Math.min(W, cam.x + vw / cam.z) - 4;
  const bx = Math.min(Math.max(x - bw / 2, vl), vr - bw), by = y - bh - 6;
  c.fillStyle = '#e8e1cf'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1;
  c.beginPath(); c.roundRect(bx, by, bw, bh, 4); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 4, by + bh - 0.5); c.lineTo(x, by + bh + 6); c.lineTo(x + 4, by + bh - 0.5); c.fill();
  c.fillStyle = '#1e1a14'; lines.forEach((l, i) => c.fillText(l, bx + 7, by + 16 + i * 15));
}

/* ---------- capas de los modos ---------- */
function overlays(t) {
  const S = BK.S, v = BK.view;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  if (v.mode === 'build' || v.mode === 'move' || v.mode === 'dig') {
    c.save(); c.setLineDash([3, 5]); c.strokeStyle = 'rgba(221,214,198,.18)'; c.lineWidth = 1;
    for (let l = 0; l < G.LEVELS; l++) for (let col = 0; col <= G.COLS; col++) line(BK.CX(col), BK.LY(l), BK.CX(col), BK.LY(l) + G.RH, 'rgba(221,214,198,.14)', 1);
    c.restore();
  }
  if ((v.mode === 'build' || v.mode === 'move') && v.type) {
    const ignore = v.mode === 'move' ? BK.room(v.moveRoom) : null;
    const w = ignore ? ignore.w : CAT[v.type].w;
    for (let l = 0; l < G.LEVELS; l++) for (let col = 0; col < G.COLS; col++) {
      if (BK.canPlace(v.type, l, col, ignore).ok) { c.fillStyle = `rgba(111,179,166,${0.12 + 0.1 * pulse})`; c.fillRect(BK.CX(col) + 4, BK.LY(l) + 4, G.CW - 8, G.RH - 8); }
    }
    if (v.preview) {
      const { l, c: col, ok, why } = v.preview, x = BK.CX(col) + 3, y = BK.LY(l), ww = w * G.CW - 6;
      c.fillStyle = ok ? 'rgba(111,179,166,.35)' : 'rgba(208,80,63,.35)'; c.fillRect(x, y, ww, G.RH);
      c.setLineDash([8, 5]); c.strokeStyle = ok ? '#9fe0d3' : '#f08a76'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, ww - 3, G.RH - 3); c.setLineDash([]);
      c.fillStyle = 'rgba(8,8,7,.85)'; c.fillRect(x + 6, y + G.RH / 2 - 22, ww - 12, why && !ok ? 44 : 26);
      c.fillStyle = ok ? '#9fe0d3' : '#f08a76'; c.font = '600 14px "Barlow Condensed", sans-serif'; c.textAlign = 'center';
      c.fillText(CAT[v.type].n, x + ww / 2, y + G.RH / 2 - 4);
      if (!ok && why) { c.font = '500 12px Barlow, sans-serif'; c.fillText(why, x + ww / 2, y + G.RH / 2 + 14); }
      c.textAlign = 'start';
    }
  }
  if (v.mode === 'dig') {
    const sel = new Set((v.dig || []).map(([l, col]) => l * 100 + col));
    for (let l = 0; l < G.LEVELS; l++) for (let col = 0; col < G.COLS; col++) {
      const x = BK.CX(col), y = BK.LY(l);
      if (sel.has(l * 100 + col)) { c.fillStyle = `rgba(226,166,84,${0.35 + 0.15 * pulse})`; c.fillRect(x + 3, y + 3, G.CW - 6, G.RH - 6); c.strokeStyle = '#e2a654'; c.lineWidth = 2; c.strokeRect(x + 3, y + 3, G.CW - 6, G.RH - 6); continue; }
      const st = S.cells[l][col];
      if (st !== 'rock' && st !== 'sealed') continue;
      const ok = BK.canDig(l, col, new Set([...sel])).ok;
      if (ok) {
        c.setLineDash([5, 4]); c.strokeStyle = 'rgba(226,166,84,.7)'; c.lineWidth = 1.5; c.strokeRect(x + 6, y + 6, G.CW - 12, G.RH - 12); c.setLineDash([]);
        c.fillStyle = 'rgba(226,166,84,.8)'; c.font = '600 20px "Barlow Condensed"'; c.textAlign = 'center'; c.fillText('+', x + G.CW / 2, y + G.RH / 2 + 6); c.textAlign = 'start';
      }
    }
  }
  if (v.mode === 'assign') {
    for (const rm of S.rooms) {
      const n = BK.slots(rm); if (!n || rm.state === 'build') continue;
      const r = rect(rm), free = BK.workers(rm).length < n;
      c.strokeStyle = free ? `rgba(111,179,166,${0.6 + 0.4 * pulse})` : 'rgba(208,80,63,.5)'; c.lineWidth = 4; c.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
      if (free) { c.fillStyle = 'rgba(8,8,7,.8)'; c.fillRect(r.x + r.w - 64, r.y + r.h - 34, 58, 22); c.fillStyle = '#9fe0d3'; c.font = '600 13px "Barlow Condensed"'; c.fillText(`${BK.workers(rm).length}/${n} · +`, r.x + r.w - 58, r.y + r.h - 18); }
    }
  }
  // sección C
  const sl = G.SEALED.lvl;
  for (const col of G.SEALED.cols) if (S.cells[sl][col] === 'sealed') {
    const x = BK.CX(col), y = BK.LY(sl);
    R(x + 2, y + 4, G.CW - 4, G.RH - 8, '#211d18');
    for (let i = 0; i < 5; i++) R(x + 6, y + 20 + i * 20, G.CW - 12, 3, '#3a2c20');
    if (col === G.SEALED.cols[1]) { c.fillStyle = '#8a3a2a'; c.font = '700 46px "Barlow Condensed"'; c.textAlign = 'center'; c.fillText('C', x + G.CW / 2, y + 84); c.textAlign = 'start'; }
    if (Math.sin(t * 4 + col) > 0.3) glow(x + G.CW / 2, y + 14, 16, 'rgba(255,50,30,.5)');
  }
}

/* ---------- bucle de render ---------- */
const dust = Array.from({ length: 80 }, () => [Math.random() * W, GROUND + Math.random() * (H - GROUND), Math.random() * 0.6 + 0.2]);
let t = 0;
/* utilería de cada sala. De cerca se dibuja en cada fotograma; a distancia media y lejana se guarda
   en una imagen por sala que se renueva en fotogramas alternos (la animación sigue a ~30 fps). */
let FRAME = 0;
function propsLive(r, t) { INK = true; GLOWQ = r.gq = []; try { (PROPS[r.type] || (() => {}))(r, t); } finally { INK = false; GLOWQ = null; } }
function drawProps(r, t, k) {
  if (!PROPS[r.type]) return;
  if (cam.z >= 1.6) { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); propsLive(r, t); c.restore(); r.pc = null; return; }
  const m = c.getTransform(), sx = m.a * r.x + m.e, sy = m.d * r.y + m.f, ix = Math.floor(sx), iy = Math.floor(sy);
  const pw = Math.ceil(r.w * m.a) + 2, ph = Math.ceil(r.h * m.d) + 2;
  let pc = r.pc;
  const stale = !pc || r.pcK !== m.a || (FRAME + r.room.id) % 2 === 0;
  if (stale) {
    if (!pc || pc.width < pw || pc.height < ph) { pc = r.pc = document.createElement('canvas'); pc.width = pw; pc.height = ph; pc.g = pc.getContext('2d'); }
    const g = pc.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pc.width, pc.height);
    g.setTransform(m.a, 0, 0, m.d, sx - ix - m.a * r.x, sy - iy - m.d * r.y);
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    c = g; try { propsLive(r, t); } finally { c = c0; g.restore(); }
    r.pcK = m.a;
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(pc, 0, 0, pw, ph, ix, iy, pw, ph); c.restore();
}
function render(dt) {
  const S = BK.S; if (!S) return;
  const mult = [0, 1, 3][S.speed];
  t += dt * (mult || 0.0001);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0b0a09'; c.fillRect(0, 0, cv.width, cv.height);
  const k = dpr * cam.z; c.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  if (!rock) buildRock();
  c.drawImage(rock, 0, 0, W, H);
  const vx0 = cam.x, vx1 = cam.x + vw / cam.z, vy0 = cam.y, vy1 = cam.y + vh / cam.z;
  if (vy0 < GROUND + 10) drawSurface(t, dt * mult);
  const jobsDig = new Map();
  for (const j of S.jobs) if (j.kind === 'dig') for (const [l, col] of j.cells) jobsDig.set(l * 100 + col, j.t / j.total);
  for (let l = 0; l < G.LEVELS; l++) {
    const y = BK.LY(l); if (y > vy1 || y + G.PITCH < vy0) continue;
    for (let col = 0; col < G.COLS; col++) {
      const st = S.cells[l][col];
      if ((st === 'dug' && !BK.grid.roomAt(l, col)) || st === 'digging') drawCave(l, col, t, st === 'digging' ? jobsDig.get(l * 100 + col) || 0.01 : 0);
    }
  }
  drawConduits(t);
  const vis = S.rooms.map(rect).filter((r) => r.x < vx1 && r.x + r.w > vx0 && r.y < vy1 && r.y + r.h > vy0);
  FRAME++;
  for (const r of vis) { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); shell(r); c.restore(); drawProps(r, t, k); }

  drawElevatorCars(t);
  drawPeople(t, dt * mult);
  drawWalkers(t);
  for (const r of vis) lighting(r, t);
  for (const r of vis) frame(r, r.room);
  drawLadderGaps(vis);
  for (const r of vis) { c.save(); c.beginPath(); c.rect(r.x - 1, r.y - 1, r.w + 2, r.h + 2); c.clip(); construction(r, r.room, t); c.restore(); plate(r, r.room); }
  c.fillStyle = 'rgba(220,210,180,.22)';
  for (const d of dust) { d[0] = (d[0] + d[2] * dt * mult * 6) % W; c.fillRect(d[0], d[1] + Math.sin(t + d[0]) * 3, 1.2, 1.2); }
  overlays(t);
  drawOverheads(t);
  drawBubbles(dt);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const v = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.45, vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
  c.fillStyle = v; c.fillRect(0, 0, vw, vh);
}

BK.view = { mode: null };
BK.world = {
  cam, resize, render, centerOn, clampCam, toWorld,
  zoom: (f) => { zoomAt(vw / 2, vh / 2, cam.z * f); BK.emit('cam'); if (BK.S) BK.S.cam = { ...cam }; },
  restore(c2) { if (c2) { cam.x = c2.x; cam.y = c2.y; cam.z = c2.z; clampCam(); } else { const z = Math.max(minZoom(), Math.min(1.3, (vh - insets().top - insets().bottom) / 340)); centerOn(BK.CX(7), BK.LY(0) + 50, z); } },
  focusRoom(rm) { const r = BK.roomRect(rm); centerOn(r.x + r.w / 2, r.y + r.h / 2); },
  focusPerson(p) { centerOn(p.x, p.y - 30); },
  screenOf(wx, wy) { return [(wx - cam.x) * cam.z, (wy - cam.y) * cam.z]; }
};
addEventListener('resize', resize);
resize();
}
