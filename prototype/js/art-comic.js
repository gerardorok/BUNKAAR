/* BUNKAAR — arte v0.4: retratos y figuras en estilo cómic realista (procedural, sin imágenes externas).
   Sustituye BK.portrait, BK.drawPerson y BK.drawZombie de art.js con la misma firma.
   Tinta, sombreado de dos tonos, tramado en sombras, luz de contorno y grano. */
(() => {
const BK = window.BK;
const INK = '#150f0b';

/* ---------- color ---------- */
const hx = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function T(h, f) { const [r, g, b] = hx(h), k = f < 0 ? 0 : 255, t = Math.abs(f); return toHex(r + (k - r) * t, g + (k - g) * t, b + (k - b) * t); }
function MX(a, b, t) { const A = hx(a), B = hx(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
const A = (h, a) => { const [r, g, b] = hx(h); return `rgba(${r},${g},${b},${a})`; };
const lum = (h) => { const [r, g, b] = hx(h); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const skinShadow = (sk) => MX(T(sk, -0.38), '#5a1c14', 0.16);
const skinLight = (sk) => MX(T(sk, 0.16), '#fff0d8', 0.1);
BK.tone = T; BK.mix = MX;

/* ---------- utilidades de trazo ---------- */
function ink(c, w = 2, a = 1) { c.lineWidth = w; c.strokeStyle = a === 1 ? INK : `rgba(21,15,11,${a})`; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
function ellP(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); }
/* rellena, sombrea por dentro (recortado) y entinta SIEMPRE la misma ruta */
function shape(c, path, fill, inner, w = 2.2) {
  path(); if (fill) { c.fillStyle = fill; c.fill(); }
  if (inner) { c.save(); path(); c.clip(); inner(); c.restore(); }
  if (w) { path(); ink(c, w); }
}
function hatch(c, x0, y0, x1, y1, gap, col, w, ang = 1) {
  c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  c.strokeStyle = col; c.lineWidth = w; c.beginPath();
  const d = (x1 - x0) + (y1 - y0);
  for (let i = -d; i < d; i += gap) { c.moveTo(x0 + i, y0); c.lineTo(x0 + i + (y1 - y0) * ang, y1); }
  c.stroke(); c.restore();
}
function soft(c, x, y, rx, ry, col, a) {
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, A(col, a)); g.addColorStop(1, A(col, 0));
  c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
}
function strands(c, n, seed, x0, y0, spread, len, dirY, col, w, a) {
  const r = rng(seed); c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = a; c.beginPath();
  for (let i = 0; i < n; i++) {
    const sx = x0 + (r() - 0.5) * spread, sy = y0 + (r() - 0.5) * 6;
    const ex = sx + (r() - 0.5) * spread * 0.5 + (sx - x0) * 0.6, ey = sy + dirY * len * (0.5 + r() * 0.6);
    c.moveTo(sx, sy); c.quadraticCurveTo(sx + (ex - sx) * 0.2 + (r() - 0.5) * 6, sy + (ey - sy) * 0.6, ex, ey);
  }
  c.stroke(); c.globalAlpha = 1;
}

/* ---------- textura de fondo compartida ---------- */
let TEX = null;
function texture() {
  if (TEX) return TEX;
  TEX = document.createElement('canvas'); TEX.width = TEX.height = 256;
  const g = TEX.getContext('2d'), r = rng(77);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.06})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; ellP(g, r() * 256, r() * 256, 10 + r() * 40, 6 + r() * 20, r() * 3); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.12)';
  for (let i = 0; i < 14; i++) { g.lineWidth = 0.5 + r(); g.beginPath(); let x = r() * 256, y = r() * 256; g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += (r() - 0.5) * 30, y += (r() - 0.5) * 30); g.stroke(); }
  return TEX;
}
BK.grungeTexture = texture;

/* =====================================================================
   RETRATO (busto) — espacio normalizado 200 × 250
   ===================================================================== */
function faceSpec(d, L, G) {
  const fem = d.gender === 'Mujer', age = d.age || 30, r = rng(hash(d.id));
  const heavy = G.build === 'heavy', petite = G.build === 'petite', slim = G.build === 'slim';
  const hw = (fem ? 29 : 31.5) + (heavy ? 2.5 : 0) - (petite ? 1.5 : 0) + (r() - 0.5) * 2;
  return {
    fem, age, heavy, petite, slim, young: G.young || age < 20,
    cx: 100, cy: 102, hw, turn: (r() - 0.5) * 0.16, eyeK: 0.92 + r() * 0.16, noseL: (r() - 0.5) * 3,
    jw: hw - (fem ? 7.5 : 3) + (heavy ? 2 : 0) - (G.young ? 2 : 0) + (r() - 0.5) * 2,
    cw: fem ? 7 : 10 + (heavy ? 2 : 0),
    chinY: 102 + (fem ? 43 : 46) + (r() - 0.5) * 2,
    eyeX: fem ? 12.5 : 13.2, eyeY: 100 + (r() - 0.5),
    nose: (fem ? 0.92 : 1.08) + (r() - 0.5) * 0.12,
    mouthW: (fem ? 8.5 : 10) + (G.marks.includes('smile') ? 3 : 0),
    brow: fem ? 2.3 : 3.3,
    nw: heavy ? 20 : fem ? 12 : slim ? 14 : 16,
    sw: heavy ? 92 : petite ? 66 : slim ? 74 : fem ? 76 : 82
  };
}
function facePath(c, f) {
  const { cx, cy, hw, jw, cw, chinY } = f;
  c.beginPath();
  c.moveTo(cx - hw, cy - 18);
  c.bezierCurveTo(cx - hw - 1, cy + 6, cx - jw - 2, cy + 20, cx - jw, cy + 29);
  c.bezierCurveTo(cx - jw + 3, cy + 39, cx - cw - 6, chinY - 3, cx - cw, chinY);
  c.quadraticCurveTo(cx, chinY + 3.5, cx + cw, chinY);
  c.bezierCurveTo(cx + cw + 6, chinY - 3, cx + jw - 3, cy + 39, cx + jw, cy + 29);
  c.bezierCurveTo(cx + jw + 2, cy + 20, cx + hw + 1, cy + 6, cx + hw, cy - 18);
  c.bezierCurveTo(cx + hw + 1, cy - 47, cx + 15, cy - 56, cx, cy - 56);
  c.bezierCurveTo(cx - 15, cy - 56, cx - hw - 1, cy - 47, cx - hw, cy - 18);
  c.closePath();
}

function bg(c, o) {
  const g = c.createLinearGradient(0, 0, 0, 250);
  const base = o.bg || '#2a3038';
  g.addColorStop(0, T(base, 0.05)); g.addColorStop(1, T(base, -0.7));
  c.fillStyle = g; c.fillRect(-150, -100, 500, 450);
  c.save(); c.globalAlpha = 0.9; c.fillStyle = c.createPattern(texture(), 'repeat'); c.fillRect(-150, -100, 500, 450); c.restore();
  // paneles de hormigón y luz cálida tras la cabeza
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-150, 62); c.lineTo(350, 50); c.moveTo(38, -100); c.lineTo(34, 350); c.moveTo(170, -100); c.lineTo(174, 350); c.stroke();
  const lg = c.createRadialGradient(150, 50, 4, 120, 90, 170);
  lg.addColorStop(0, A(o.light || '#ffc478', 0.4)); lg.addColorStop(1, A(o.light || '#ffc478', 0));
  c.fillStyle = lg; c.fillRect(-150, -100, 500, 450);
  // trama de puntos (cómic) en la esquina en sombra
  c.fillStyle = 'rgba(0,0,0,.22)';
  for (let y = 120; y < 250; y += 5) for (let x = 0; x < 80; x += 5) { const k = (1 - x / 80) * ((y - 120) / 130); if (k > 0.05) { ellP(c, x + (y % 10 ? 2.5 : 0), y, k * 2.2, k * 2.2); c.fill(); } }
}

/* ---- pelo trasero ---- */
function hairBack(c, f, L, G, hair) {
  const { cx, cy, hw } = f;
  const mass = (fn) => { c.beginPath(); fn(); c.fillStyle = hair; c.fill(); ink(c, 2.2); };
  switch (L.hs) {
    case 'long':
      mass(() => { c.moveTo(cx - hw - 4, cy - 30); c.bezierCurveTo(cx - hw - 14, cy + 20, cx - hw - 18, cy + 70, cx - hw - 6, cy + 96); c.lineTo(cx + hw + 6, cy + 96); c.bezierCurveTo(cx + hw + 18, cy + 70, cx + hw + 14, cy + 20, cx + hw + 4, cy - 30); c.closePath(); });
      c.save(); c.clip(); strands(c, 40, 3, cx, cy - 10, 80, 90, 1, T(hair, -0.4), 1.2, 0.7); c.restore(); break;
    case 'bob':
      mass(() => { c.moveTo(cx - hw - 4, cy - 30); c.bezierCurveTo(cx - hw - 12, cy, cx - hw - 12, cy + 30, cx - hw - 2, cy + 40); c.lineTo(cx + hw + 2, cy + 40); c.bezierCurveTo(cx + hw + 12, cy + 30, cx + hw + 12, cy, cx + hw + 4, cy - 30); c.closePath(); }); break;
    case 'afro':
      mass(() => { c.ellipse(cx, cy - 22, hw + 26, hw + 22, 0, 0, Math.PI * 2); });
      c.save(); c.clip(); const r = rng(5); c.strokeStyle = T(hair, 0.22); c.lineWidth = 1;
      for (let i = 0; i < 140; i++) { const a = r() * 6.3, d = r() * (hw + 24); ellP(c, cx + Math.cos(a) * d, cy - 22 + Math.sin(a) * d * 0.9, 2 + r() * 2, 1.6 + r() * 1.5, r() * 3); c.stroke(); }
      c.restore(); break;
    case 'bun':
      mass(() => { c.ellipse(cx + 4, cy - 58, 15, 12, 0.2, 0, Math.PI * 2); });
      c.save(); c.clip(); strands(c, 14, 9, cx + 4, cy - 66, 22, 20, 1, T(hair, 0.25), 1, 0.5); c.restore(); break;
    case 'ponytail':
      mass(() => { c.moveTo(cx + hw - 4, cy - 34); c.bezierCurveTo(cx + hw + 22, cy - 30, cx + hw + 20, cy + 30, cx + hw + 12, cy + 74); c.bezierCurveTo(cx + hw + 4, cy + 40, cx + hw + 6, cy - 6, cx + hw - 6, cy - 20); c.closePath(); });
      c.save(); c.clip(); strands(c, 16, 11, cx + hw + 10, cy - 20, 18, 80, 1, T(hair, 0.25), 1, 0.5); c.restore(); break;
    case 'scarf': {
      const sc = '#4e3f5a';
      mass(() => { c.moveTo(cx - hw - 10, cy - 20); c.bezierCurveTo(cx - hw - 14, cy + 40, cx - hw - 30, cy + 80, cx - hw - 34, cy + 120); c.lineTo(cx + hw + 34, cy + 120); c.bezierCurveTo(cx + hw + 30, cy + 80, cx + hw + 14, cy + 40, cx + hw + 10, cy - 20); c.bezierCurveTo(cx + hw + 10, cy - 66, cx - hw - 10, cy - 66, cx - hw - 10, cy - 20); });
      c.fillStyle = sc; c.fill(); ink(c, 2.2);
      c.save(); c.clip(); c.strokeStyle = T(sc, -0.35); c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(cx - hw - 20 + i * 4, cy + 30 + i * 8); c.quadraticCurveTo(cx, cy + 70 + i * 6, cx + hw + 20 - i * 4, cy + 30 + i * 8); c.stroke(); }
      c.restore(); break;
    }
    case 'hood':
      mass(() => { c.ellipse(cx, cy - 8, hw + 14, hw + 26, 0, 0, Math.PI * 2); }); c.fillStyle = '#26302a'; c.fill(); ink(c, 2.2); break;
  }
  if (G.marks.includes('straw-hat')) {
    c.save(); ellP(c, cx - 4, cy - 34, hw + 36, 20, -0.12); c.fillStyle = '#c9a75a'; c.fill(); ink(c, 2);
    c.clip(); c.strokeStyle = 'rgba(90,60,20,.45)'; c.lineWidth = 0.8;
    for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(cx - hw - 40 + i * 6, cy - 60); c.lineTo(cx - hw - 50 + i * 6, cy - 10); c.stroke(); }
    c.restore();
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 24, cy - 26); c.quadraticCurveTo(cx - 30, cy + 40, cx - 10, cy + 70); c.stroke();
  }
}

/* ---- cuello y torso ---- */
function torso(c, f, L, G, sk) {
  const { cx, cy, nw, sw } = f, top = 172, shirt = L.shirt || '#555';
  const SH = skinShadow(sk);
  // cuello
  const neckP = () => { c.beginPath(); c.moveTo(cx - nw, cy + 22); c.bezierCurveTo(cx - nw - 1, cy + 50, cx - nw - 4, top - 6, cx - nw - 8, top + 4);
  c.lineTo(cx + nw + 8, top + 4); c.bezierCurveTo(cx + nw + 4, top - 6, cx + nw + 1, cy + 50, cx + nw, cy + 22); c.closePath(); };
  neckP(); c.fillStyle = sk; c.fill();
  c.save(); neckP(); c.clip();
  c.fillStyle = SH; c.fillRect(cx - nw - 10, cy + 20, nw + 6, 80);
  c.fillStyle = A(SH, 0.9); ellP(c, cx + 2, cy + 46, nw + 6, 12); c.fill();
  if (!f.fem) { c.strokeStyle = A(SH, 0.9); c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx - 2, cy + 56); c.quadraticCurveTo(cx + 1, cy + 60, cx - 1, cy + 64); c.stroke(); }
  c.strokeStyle = 'rgba(21,15,11,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - nw + 3, cy + 48); c.lineTo(cx - 3, top); c.moveTo(cx + nw - 3, cy + 48); c.lineTo(cx + 3, top); c.stroke();
  c.restore(); neckP(); ink(c, 2.2);

  let lastP = null;
  const body = (col, ext = 0) => {
    lastP = () => bodyP(ext); bodyP(ext); c.fillStyle = col; c.fill();
  };
  const bodyP = (ext) => {
    c.beginPath(); c.moveTo(cx - nw - 6, top - 2);
    c.bezierCurveTo(cx - sw * 0.55, top, cx - sw + 6, top + 8, cx - sw - ext, top + 34);
    c.lineTo(cx - sw - 10 - ext, 252); c.lineTo(cx + sw + 10 + ext, 252); c.lineTo(cx + sw + ext, top + 34);
    c.bezierCurveTo(cx + sw - 6, top + 8, cx + sw * 0.55, top, cx + nw + 6, top - 2); c.closePath();
  };
  const clipBody = () => { c.save(); lastP(); c.clip(); };
  const shadeBody = (col) => {
    clipBody();
    c.fillStyle = A(T(col, -0.45), 0.85); c.beginPath(); c.moveTo(cx - sw - 20, top); c.lineTo(cx - sw * 0.45, top); c.bezierCurveTo(cx - sw * 0.55, top + 40, cx - sw * 0.5, 220, cx - sw * 0.62, 252); c.lineTo(cx - sw - 20, 252); c.fill();
    c.fillStyle = A(T(col, 0.25), 0.55); c.beginPath(); c.moveTo(cx + sw * 0.5, top + 4); c.quadraticCurveTo(cx + sw - 4, top + 6, cx + sw + 2, top + 30); c.lineTo(cx + sw - 8, top + 28); c.quadraticCurveTo(cx + sw * 0.6, top + 14, cx + sw * 0.5, top + 4); c.fill();
    hatch(c, cx - sw - 20, top, cx - sw * 0.5, 252, 4, 'rgba(21,15,11,.22)', 0.8);
    c.strokeStyle = 'rgba(21,15,11,.55)'; c.lineWidth = 1.2; c.beginPath();
    c.moveTo(cx - sw * 0.5, top + 26); c.quadraticCurveTo(cx - sw * 0.42, top + 48, cx - sw * 0.46, 248);
    c.moveTo(cx + sw * 0.55, top + 30); c.quadraticCurveTo(cx + sw * 0.5, top + 50, cx + sw * 0.58, 248);
    c.moveTo(cx - sw * 0.75, top + 18); c.quadraticCurveTo(cx - sw * 0.68, top + 30, cx - sw * 0.7, top + 44); c.stroke();
    c.restore();
  };
  const outline = () => { lastP(); ink(c, 2.4); };
  const mk = G.marks;
  const top2 = G.top;
  if (top2 === 'tank') {
    body(sk); clipBody(); c.fillStyle = SH; c.fillRect(cx - sw - 20, top, sw * 0.6, 90);
    // tatuajes en hombros y brazos
    if (mk.includes('tattoo-arms')) {
      c.strokeStyle = 'rgba(30,40,60,.8)'; c.lineWidth = 1.4;
      for (const s of [-1, 1]) {
        const ax = cx + s * (sw - 6);
        c.beginPath(); c.arc(ax, top + 30, 9, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.moveTo(ax - 8, top + 48); c.quadraticCurveTo(ax, top + 40, ax + 8, top + 48); c.quadraticCurveTo(ax, top + 58, ax - 8, top + 48); c.stroke();
        for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(ax - 10 + k * 5, top + 62); c.lineTo(ax - 7 + k * 5, top + 74); c.stroke(); }
      }
    }
    c.restore(); outline();
    lastP = () => { c.beginPath(); c.moveTo(cx - sw * 0.42, top + 2); c.lineTo(cx - sw * 0.48, 252); c.lineTo(cx + sw * 0.48, 252); c.lineTo(cx + sw * 0.42, top + 2);
    c.lineTo(cx + sw * 0.28, top + 2); c.quadraticCurveTo(cx, top + 46, cx - sw * 0.28, top + 2); c.closePath(); };
    lastP(); c.fillStyle = shirt; c.fill(); shadeBody(shirt); outline();
    c.save(); c.globalAlpha = 0.35; c.fillStyle = '#3a2e1e'; ellP(c, cx + 10, top + 60, 12, 7, 0.4); c.fill(); c.restore();
    return;
  }
  if (top2 === 'sweater') {
    const col = G.color || '#6b6357';
    body(col, 6); shadeBody(col);
    clipBody(); c.strokeStyle = A(T(col, -0.3), 0.6); c.lineWidth = 1;
    for (let x = cx - sw - 20; x < cx + sw + 20; x += 4.5) { c.beginPath(); c.moveTo(x, top + 4); c.lineTo(x + 2, 252); c.stroke(); }
    c.restore(); outline();
    // cuello del jersey y pico del pijama sanitario
    c.beginPath(); c.ellipse(cx, top + 2, nw + 16, 12, 0, 0, Math.PI); c.lineWidth = 7; c.strokeStyle = T(col, -0.15); c.stroke();
    c.beginPath(); c.ellipse(cx, top + 2, nw + 16, 12, 0, 0, Math.PI); ink(c, 1.4);
    c.beginPath(); c.moveTo(cx - nw - 6, top + 2); c.lineTo(cx, top + 26); c.lineTo(cx + nw + 6, top + 2); c.closePath(); c.fillStyle = G.under || '#6f8f93'; c.fill(); ink(c, 1.8);
    c.beginPath(); c.moveTo(cx - nw + 2, top + 2); c.lineTo(cx, top + 18); c.lineTo(cx + nw - 2, top + 2); c.fillStyle = sk; c.fill(); ink(c, 1.4);
    return;
  }
  if (top2 === 'labcoat' || top2 === 'coat') {
    const coat = L.coat || '#d9dcd6';
    body(shirt); outline();
    body(coat, 4); shadeBody(coat); outline();
    // solapas abiertas
    c.beginPath(); c.moveTo(cx - nw - 6, top - 2); c.lineTo(cx - 6, 252); c.lineTo(cx + 6, 252); c.lineTo(cx + nw + 6, top - 2); c.lineTo(cx + nw - 2, top + 6); c.lineTo(cx, top + 40); c.lineTo(cx - nw + 2, top + 6); c.closePath();
    c.fillStyle = shirt; c.fill(); ink(c, 1.8);
    c.beginPath(); c.moveTo(cx - nw - 6, top - 2); c.lineTo(cx - nw - 18, top + 20); c.lineTo(cx - 8, top + 60); c.moveTo(cx + nw + 6, top - 2); c.lineTo(cx + nw + 18, top + 20); c.lineTo(cx + 8, top + 60); ink(c, 1.6);
    c.strokeStyle = 'rgba(21,15,11,.6)'; c.lineWidth = 1.2; c.strokeRect(cx + 22, top + 46, 22, 26);
    c.fillStyle = '#2a4a7a'; c.fillRect(cx + 26, top + 40, 2.5, 10); c.fillStyle = '#7a2a2a'; c.fillRect(cx + 31, top + 42, 2.5, 8);
    if (mk.includes('tape-patch')) { c.save(); c.translate(cx - 40, top + 50); c.rotate(-0.3); c.fillStyle = '#9a9a98'; c.fillRect(-12, -4, 24, 8); c.rotate(1.2); c.fillRect(-10, -4, 20, 8); c.strokeStyle = 'rgba(21,15,11,.6)'; c.lineWidth = 1; c.strokeRect(-10, -4, 20, 8); c.restore(); }
    return;
  }
  if (top2 === 'overall') {
    body(shirt, 4); shadeBody(shirt); outline();
    c.beginPath(); c.moveTo(cx - nw - 4, top); c.lineTo(cx, top + 22); c.lineTo(cx + nw + 4, top); c.closePath(); c.fillStyle = T(shirt, -0.2); c.fill(); ink(c, 1.5);
    if (mk.includes('hivis')) {
      const vc = MX(L.acc && L.acc.includes('vest') ? '#c8b44a' : '#c8b44a', '#9a9070', 0.35);
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(cx + s * (nw + 8), top); c.quadraticCurveTo(cx + s * sw * 0.7, top + 2, cx + s * (sw + 2), top + 30);
        c.lineTo(cx + s * (sw + 12), 252); c.lineTo(cx + s * 14, 252); c.lineTo(cx + s * 12, top + 40); c.closePath();
        c.fillStyle = vc; c.fill(); ink(c, 2);
        c.fillStyle = '#d8d8d0'; c.fillRect(Math.min(cx + s * 14, cx + s * (sw + 10)), 218, Math.abs(sw - 4), 7);
        c.strokeStyle = 'rgba(21,15,11,.6)'; c.lineWidth = 1; c.strokeRect(Math.min(cx + s * 14, cx + s * (sw + 10)), 218, Math.abs(sw - 4), 7);
      }
      c.save(); c.globalAlpha = 0.25; c.fillStyle = '#3a3020'; ellP(c, cx - 50, 236, 14, 8); c.fill(); c.restore();
    }
    return;
  }
  if (top2 === 'hoodie') {
    // capucha tras el cuello
    c.beginPath(); c.moveTo(cx - nw - 22, top + 8); c.bezierCurveTo(cx - nw - 26, top - 30, cx + nw + 26, top - 30, cx + nw + 22, top + 8); c.closePath();
    c.fillStyle = T(shirt, -0.3); c.fill(); ink(c, 2);
    if (mk.includes('torn-hood')) { c.beginPath(); c.moveTo(cx + nw + 6, top - 18); c.lineTo(cx + nw + 12, top - 10); c.lineTo(cx + nw + 8, top - 6); c.lineTo(cx + nw + 16, top); ink(c, 1.4); }
    body(shirt, 6); shadeBody(shirt); outline();
    c.beginPath(); c.ellipse(cx, top + 4, nw + 12, 12, 0, 0, Math.PI); c.lineWidth = 8; c.strokeStyle = T(shirt, -0.2); c.stroke(); c.beginPath(); c.ellipse(cx, top + 4, nw + 12, 12, 0, 0, Math.PI); ink(c, 1.4);
    c.strokeStyle = '#d8d0c0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx - 8, top + 14); c.lineTo(cx - 10, top + 44); c.moveTo(cx + 8, top + 14); c.lineTo(cx + 9, top + 40); c.stroke();
    return;
  }
  if (top2 === 'cardigan') {
    body(shirt); outline();
    const cg = L.coat || '#7b6a55';
    for (const s of [-1, 1]) {
      lastP = () => { c.beginPath(); c.moveTo(cx + s * (nw + 4), top - 2); c.bezierCurveTo(cx + s * sw * 0.55, top, cx + s * (sw - 6), top + 8, cx + s * (sw + 4), top + 34);
      c.lineTo(cx + s * (sw + 14), 252); c.lineTo(cx + s * 10, 252); c.lineTo(cx + s * 12, top + 30); c.closePath(); };
      lastP(); c.fillStyle = cg; c.fill(); clipBody();
      c.strokeStyle = A(T(cg, -0.3), 0.6); c.lineWidth = 1; for (let x = cx - sw - 20; x < cx + sw + 20; x += 4) { c.beginPath(); c.moveTo(x, top); c.lineTo(x, 252); c.stroke(); }
      if (s < 0) { c.fillStyle = A(T(cg, -0.5), 0.6); c.fillRect(cx - sw - 20, top, sw * 0.5, 90); }
      c.restore(); lastP(); ink(c, 2.2);
    }
    for (let i = 0; i < 3; i++) { ellP(c, cx - 13, top + 46 + i * 20, 2.2, 2.2); c.fillStyle = '#d8c8a0'; c.fill(); ink(c, 0.8); }
    if (mk.includes('scarf-neck')) {
      const sc = G.scarf || '#7a5a44';
      c.beginPath(); c.moveTo(cx - nw - 12, top - 10); c.quadraticCurveTo(cx, top + 18, cx + nw + 12, top - 10); c.lineTo(cx + nw + 14, top + 4); c.quadraticCurveTo(cx, top + 32, cx - nw - 14, top + 4); c.closePath();
      c.fillStyle = sc; c.fill(); ink(c, 1.8);
      c.beginPath(); c.moveTo(cx + 6, top + 18); c.lineTo(cx + 18, top + 56); c.lineTo(cx + 8, top + 60); c.lineTo(cx, top + 22); c.closePath(); c.fillStyle = T(sc, -0.15); c.fill(); ink(c, 1.6);
    }
    return;
  }
  if (top2 === 'shirt') {
    body(shirt, 2); shadeBody(shirt); outline();
    // cuello de camisa, tapeta y botones, charreteras sin insignias
    c.beginPath(); c.moveTo(cx - nw - 6, top - 4); c.lineTo(cx - 4, top + 22); c.lineTo(cx - nw - 14, top + 14); c.closePath(); c.fillStyle = T(shirt, 0.1); c.fill(); ink(c, 1.6);
    c.beginPath(); c.moveTo(cx + nw + 6, top - 4); c.lineTo(cx + 4, top + 22); c.lineTo(cx + nw + 14, top + 14); c.closePath(); c.fillStyle = T(shirt, 0.1); c.fill(); ink(c, 1.6);
    c.beginPath(); c.moveTo(cx, top + 18); c.lineTo(cx, 252); ink(c, 1.2, 0.7);
    for (let i = 0; i < 3; i++) { ellP(c, cx + 3, top + 32 + i * 20, 1.8, 1.8); c.fillStyle = T(shirt, -0.4); c.fill(); }
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * (sw * 0.55), top + 2); c.lineTo(cx + s * (sw - 4), top + 12); ink(c, 1.2, 0.8); c.strokeStyle = 'rgba(21,15,11,.55)'; c.lineWidth = 1; c.strokeRect(cx + (s < 0 ? -sw * 0.75 : sw * 0.3), top + 34, sw * 0.42, 18); }
    return;
  }
  if (top2 === 'chef') {
    const wc = shirt;
    body(wc, 4); shadeBody(wc); outline();
    c.beginPath(); c.moveTo(cx - nw - 4, top - 6); c.lineTo(cx + nw + 4, top - 6); c.lineTo(cx + nw + 6, top + 4); c.lineTo(cx - nw - 6, top + 4); c.closePath(); c.fillStyle = T(wc, -0.08); c.fill(); ink(c, 1.6);
    c.beginPath(); c.moveTo(cx - nw - 2, top + 4); c.lineTo(cx + 18, 252); ink(c, 1.4, 0.8);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { ellP(c, cx + s * 14 + 6, top + 26 + i * 20, 2.4, 2.4); c.fillStyle = '#c8c0b0'; c.fill(); ink(c, 0.8); }
    c.beginPath(); c.moveTo(cx - sw * 0.5, 240); c.lineTo(cx + sw * 0.5, 240); c.lineTo(cx + sw * 0.52, 252); c.lineTo(cx - sw * 0.52, 252); c.fillStyle = '#d5ccb8'; c.fill(); ink(c, 1.4);
    return;
  }
  if (top2 === 'jacket') {
    const jc = L.coat || shirt;
    body(shirt); outline();
    body(jc, 8); shadeBody(jc); outline();
    c.beginPath(); c.moveTo(cx - nw - 10, top - 14); c.lineTo(cx - nw - 18, top + 14); c.lineTo(cx - 4, top + 24); c.lineTo(cx - nw, top - 2); c.closePath(); c.fillStyle = T(jc, 0.1); c.fill(); ink(c, 1.8);
    c.beginPath(); c.moveTo(cx + nw + 10, top - 14); c.lineTo(cx + nw + 18, top + 14); c.lineTo(cx + 4, top + 24); c.lineTo(cx + nw, top - 2); c.closePath(); c.fillStyle = T(jc, 0.1); c.fill(); ink(c, 1.8);
    c.beginPath(); c.moveTo(cx, top + 24); c.lineTo(cx, 252); ink(c, 1.6);
    if (mk.includes('sling')) {
      c.beginPath(); c.moveTo(cx + sw - 10, top + 6); c.lineTo(cx - sw * 0.5, 252); c.lineTo(cx - sw * 0.5 + 12, 252); c.lineTo(cx + sw, top + 14); c.closePath(); c.fillStyle = '#4a3622'; c.fill(); ink(c, 1.6);
      c.beginPath(); c.moveTo(cx + sw - 14, top - 40); c.lineTo(cx + sw - 6, top + 10); ink(c, 5); c.beginPath(); c.moveTo(cx + sw - 14, top - 40); c.lineTo(cx + sw - 6, top + 10); c.strokeStyle = '#3a3630'; c.lineWidth = 3; c.stroke();
    }
    return;
  }
  // camiseta (por defecto)
  body(shirt, 2); shadeBody(shirt); outline();
  c.beginPath(); c.ellipse(cx, top + 1, nw + 10, 10, 0, 0, Math.PI); c.lineWidth = 5; c.strokeStyle = T(shirt, -0.2); c.stroke();
  c.beginPath(); c.ellipse(cx, top + 1, nw + 10, 10, 0, 0, Math.PI); ink(c, 1.4);
  if ((L.acc || []).includes('apron')) {
    c.beginPath(); c.moveTo(cx - 26, 214); c.lineTo(cx + 26, 214); c.lineTo(cx + 30, 252); c.lineTo(cx - 30, 252); c.closePath(); c.fillStyle = '#c9bf9e'; c.fill(); ink(c, 1.8);
    c.beginPath(); c.moveTo(cx - 24, 214); c.lineTo(cx - nw - 6, top + 2); c.moveTo(cx + 24, 214); c.lineTo(cx + nw + 6, top + 2); c.strokeStyle = '#a89a76'; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.moveTo(cx - 24, 214); c.lineTo(cx - nw - 6, top + 2); c.moveTo(cx + 24, 214); c.lineTo(cx + nw + 6, top + 2); ink(c, 0.8, 0.7);
  }
}

/* ---- cara ---- */
function ears(c, f, sk) {
  const { cx, cy, hw } = f;
  for (const s of [-1, 1]) {
    const x = cx + s * (hw + 0.5);
    c.beginPath(); c.moveTo(x, cy - 8); c.bezierCurveTo(x + s * 9, cy - 12, x + s * 9, cy + 10, x + s * 1, cy + 14); c.closePath();
    c.fillStyle = s < 0 ? skinShadow(sk) : sk; c.fill(); ink(c, 1.8);
    c.beginPath(); c.moveTo(x + s * 2, cy - 4); c.quadraticCurveTo(x + s * 6, cy, x + s * 2, cy + 8); ink(c, 1, 0.6);
  }
}
function face(c, f, L, G, sk, o) {
  const { cx, cy, hw, chinY } = f;
  const SH = skinShadow(sk), HL = skinLight(sk), mood = o.mood || 'neutral';
  facePath(c, f); c.fillStyle = sk; c.fill();
  c.save(); facePath(c, f); c.clip();
  // plano lateral en sombra (luz desde arriba a la derecha)
  c.beginPath(); c.moveTo(cx - hw - 6, cy - 62); c.lineTo(cx - hw * 0.42, cy - 56); c.bezierCurveTo(cx - hw * 0.66, cy - 34, cx - hw * 0.62, cy - 12, cx - hw * 0.52, cy - 6);
  c.bezierCurveTo(cx - hw * 0.78, cy + 6, cx - hw * 0.74, cy + 18, cx - hw * 0.5, cy + 30); c.bezierCurveTo(cx - hw * 0.3, cy + 40, cx - 10, chinY - 2, cx - 4, chinY + 6);
  c.lineTo(cx - hw - 12, chinY + 12); c.closePath(); c.fillStyle = SH; c.fill();
  if (o.detail) { c.save(); c.clip(); hatch(c, cx - hw - 10, cy - 60, cx - hw * 0.3, chinY + 6, 3.2, 'rgba(21,15,11,.18)', 0.7); c.restore(); }
  // cuencas, nariz, bajo nariz, bajo labio, mandíbula
  c.fillStyle = A(SH, 0.75);
  ellP(c, cx - f.eyeX, f.eyeY - 3, 10, 6.5); c.fill(); ellP(c, cx + f.eyeX, f.eyeY - 3, 9, 5.5); c.fill();
  c.beginPath(); c.moveTo(cx - 2, cy - 6); c.quadraticCurveTo(cx - 5, cy + 8, cx - 7, cy + 19); c.lineTo(cx - 1, cy + 22); c.quadraticCurveTo(cx - 1, cy + 8, cx + 1, cy - 4); c.closePath(); c.fill();
  ellP(c, cx + 1, cy + 26, 6, 2.2); c.fill();
  ellP(c, cx, cy + 39.5, 6.5, 2.4); c.fill();
  c.fillStyle = A(SH, 0.5); ellP(c, cx + hw * 0.5, cy + 34, hw * 0.35, 6, -0.5); c.fill();
  // luces
  soft(c, cx + 10, cy - 34, 16, 9, HL, 0.85);
  soft(c, cx + hw * 0.56, cy + 6, 9, 6, HL, 0.8);
  c.beginPath(); c.moveTo(cx + 1, cy - 6); c.quadraticCurveTo(cx + 2, cy + 6, cx + 2.5, cy + 16); c.lineWidth = 2.2; c.strokeStyle = A(HL, 0.8); c.stroke();
  soft(c, cx + 3, chinY - 5, 6, 3, HL, 0.7);
  if (f.fem && !f.young) { soft(c, cx + hw * 0.5, cy + 16, 8, 5, '#c05040', 0.12); soft(c, cx - hw * 0.5, cy + 16, 8, 5, '#c05040', 0.1); }
  // sombra de núcleo, más oscura, junto al terminador
  c.beginPath(); c.moveTo(cx - hw * 0.5, cy - 54); c.bezierCurveTo(cx - hw * 0.72, cy - 30, cx - hw * 0.7, cy - 12, cx - hw * 0.6, cy - 6);
  c.bezierCurveTo(cx - hw * 0.84, cy + 8, cx - hw * 0.8, cy + 20, cx - hw * 0.6, cy + 32); c.lineTo(cx - hw - 10, cy + 40); c.lineTo(cx - hw - 10, cy - 56); c.closePath();
  c.fillStyle = A(T(SH, -0.25), 0.55); c.fill();
  // barba de varios días
  if (!f.fem && !f.young && !(L.acc || []).includes('beard') && f.age >= 20) {
    const r = rng(hash(o.id + 'st')); c.fillStyle = A(T(L.hair && L.hair !== '#e8e4dc' ? L.hair : '#6a6560', -0.1), 0.28);
    for (let i = 0; i < 260; i++) { const a = r() * Math.PI, rr = 0.6 + r() * 0.4; const x = cx + Math.cos(a) * (hw - 3) * rr * (r() < 0.5 ? -1 : 1), y = cy + 18 + r() * (chinY - cy - 16); if (Math.abs(x - cx) < 6 && y < cy + 36 && y > cy + 27) continue; c.fillRect(x, y, 0.9, 0.9); }
  }
  // arrugas según la edad
  const ageK = Math.max(0, Math.min(1, (f.age - 28) / 40)) + (G.marks.includes('lined') ? 0.25 : 0);
  if (ageK > 0) {
    c.strokeStyle = `rgba(21,15,11,${0.18 + ageK * 0.4})`; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(cx - 9, cy + 21); c.quadraticCurveTo(cx - f.mouthW - 4, cy + 27, cx - f.mouthW - 3, cy + 35);
    c.moveTo(cx + 9, cy + 21); c.quadraticCurveTo(cx + f.mouthW + 4, cy + 27, cx + f.mouthW + 3, cy + 35); c.stroke();
    if (ageK > 0.45) {
      c.beginPath();
      for (let i = 0; i < 3; i++) { c.moveTo(cx - 14 + i, cy - 30 - i * 5); c.quadraticCurveTo(cx, cy - 32 - i * 5, cx + 14 - i, cy - 30 - i * 5); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.moveTo(cx + s * (f.eyeX + 9), f.eyeY - 1 + i * 2.5); c.lineTo(cx + s * (f.eyeX + 13), f.eyeY - 2 + i * 3.5); }
      c.stroke();
    }
    if (ageK > 0.8) { c.beginPath(); c.moveTo(cx - f.jw + 2, cy + 36); c.quadraticCurveTo(cx - f.jw + 6, cy + 42, cx - f.jw + 10, cy + 42); c.moveTo(cx + f.jw - 2, cy + 36); c.quadraticCurveTo(cx + f.jw - 6, cy + 42, cx + f.jw - 10, cy + 42); c.stroke(); }
  }
  c.restore();
  facePath(c, f); ink(c, 2.6);
  // luz de contorno a la derecha
  c.save(); facePath(c, f); c.clip(); c.beginPath(); c.rect(cx + hw * 0.55, 0, 100, 250); c.clip();
  c.translate(-2.2, 0); facePath(c, f); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,214,160,.55)'; c.stroke(); c.restore();

  eyes(c, f, L, G, sk, o, mood);
  nose(c, f, sk);
  mouth(c, f, L, G, sk, mood);
}
function eyes(c, f, L, G, sk, o, mood) {
  const cx = f.cx + f.turn * f.hw * 0.6, y = f.eyeY, Le = 7.6 * f.eyeK;
  const iris = G.eyes || '#3a2a1e';
  for (const s of [-1, 1]) {
    const x = cx + s * f.eyeX, inX = x - s * Le, outX = x + s * Le;
    const lidUp = mood === 'tired' || mood === 'hurt' ? 1.6 : 0;
    const path = () => { c.beginPath(); c.moveTo(inX, y + 0.4); c.bezierCurveTo(inX + s * 3, y - 5.4 + lidUp, outX - s * 3, y - 5 + lidUp, outX, y - 1); c.bezierCurveTo(outX - s * 3, y + 3.4, inX + s * 3, y + 3.6, inX, y + 0.4); c.closePath(); };
    if (o.blink) {
      path(); c.fillStyle = T(sk, -0.12); c.fill();
      c.beginPath(); c.moveTo(inX, y + 0.4); c.quadraticCurveTo(x, y + 3, outX, y - 0.6); ink(c, 2);
    } else {
      path(); c.fillStyle = '#e6ddd0'; c.fill();
      c.save(); path(); c.clip();
      const ix = x + s * 0.4 + (o.gaze || 0), iy = y - 0.4;
      ellP(c, ix, iy, 3.6, 3.8); c.fillStyle = iris; c.fill();
      ellP(c, ix, iy, 3.6, 3.8); c.lineWidth = 0.9; c.strokeStyle = T(iris, -0.5); c.stroke();
      ellP(c, ix, iy, 1.6, 1.7); c.fillStyle = '#080605'; c.fill();
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 10, y - 8, 20, 4.6);
      c.restore();
      ellP(c, ix + 1.2, iy - 1.4, 0.9, 0.9); c.fillStyle = '#fff'; c.fill();
      // párpado superior grueso, pliegue y párpado inferior
      c.beginPath(); c.moveTo(inX - s * 0.5, y + 0.6); c.bezierCurveTo(inX + s * 3, y - 5.4 + lidUp, outX - s * 3, y - 5 + lidUp, outX + s * (f.fem ? 2.2 : 0.8), y - (f.fem ? 2.4 : 1)); ink(c, f.fem ? 2.4 : 2.1);
      c.beginPath(); c.moveTo(outX - s * 1.5, y + 0.2); c.bezierCurveTo(outX - s * 3, y + 3.2, inX + s * 3, y + 3.6, inX + s * 1.5, y + 1.4); ink(c, 0.9, 0.6);
    }
    c.beginPath(); c.moveTo(inX + s * 1.5, y - 5.6); c.quadraticCurveTo(x, y - 8.6 + lidUp, outX - s * 1, y - 5.4); ink(c, 0.9, 0.5);
    if (G.marks.includes('eyebags') || mood === 'tired' || f.age > 55) {
      c.beginPath(); c.moveTo(inX + s * 2, y + 5); c.quadraticCurveTo(x, y + 8.5, outX - s * 1, y + 4); ink(c, 1, G.marks.includes('eyebags') ? 0.75 : 0.45);
      if (G.marks.includes('eyebags')) { c.fillStyle = 'rgba(90,40,60,.18)'; ellP(c, x, y + 6, 6.5, 2.6); c.fill(); }
    }
    // ceja
    const bc = L.hs === 'bald' || L.hair === '#e8e4dc' ? T(L.hair || '#888', -0.2) : T(L.hair || '#222', -0.15);
    let innerY = y - 8.5, archY = y - 11.5;
    if (mood === 'tense') innerY = y - 6.6;
    if (mood === 'sad' || mood === 'hurt') { innerY = y - 11.8; archY = y - 11; }
    const bt = f.brow;
    c.beginPath(); c.moveTo(cx + s * 4.5, innerY + bt * 0.5);
    c.quadraticCurveTo(x - s * 1, archY - bt * 0.2, x + s * 10.5, y - 8.4);
    c.quadraticCurveTo(x - s * 1, archY + bt * 0.9, cx + s * 4.5, innerY + bt * 1.3); c.closePath();
    c.fillStyle = bc; c.fill(); ink(c, 0.9, 0.85);
  }
  if (mood === 'tense' || f.age > 50) { c.beginPath(); c.moveTo(cx - 2.4, f.eyeY - 7); c.lineTo(cx - 1.6, f.eyeY - 13); c.moveTo(cx + 2.2, f.eyeY - 7); c.lineTo(cx + 1.8, f.eyeY - 12); ink(c, 0.9, 0.5); }
}
function nose(c, f, sk) {
  const cx = f.cx + f.turn * f.hw * 0.7, cy = f.cy + f.noseL, k = f.nose;
  c.beginPath(); c.moveTo(cx - 3, cy - 2); c.quadraticCurveTo(cx - 5 * k, cy + 8, cx - 5.5 * k, cy + 15); ink(c, 1, 0.45);
  c.beginPath(); c.moveTo(cx - 7 * k, cy + 18); c.bezierCurveTo(cx - 9 * k, cy + 22, cx - 6 * k, cy + 25, cx - 3 * k, cy + 23.6); ink(c, 1.6);
  c.beginPath(); c.moveTo(cx - 3 * k, cy + 24); c.quadraticCurveTo(cx, cy + 26, cx + 3 * k, cy + 24); ink(c, 1.2, 0.8);
  c.beginPath(); c.moveTo(cx + 3 * k, cy + 23.6); c.bezierCurveTo(cx + 6 * k, cy + 25, cx + 8.5 * k, cy + 22, cx + 6.5 * k, cy + 18.5); ink(c, 1.1, 0.7);
  ellP(c, cx - 3.6 * k, cy + 23.2, 1.6, 0.9, 0.3); c.fillStyle = INK; c.fill();
  ellP(c, cx + 3.4 * k, cy + 23.2, 1.4, 0.8, -0.3); c.fill();
  ellP(c, cx + 1, cy + 19, 2.2, 1.4); c.fillStyle = 'rgba(255,240,220,.45)'; c.fill();
}
function mouth(c, f, L, G, sk, mood) {
  const cx = f.cx + f.turn * f.hw * 0.6, cy = f.cy + f.noseL * 0.5, my = cy + 32, w = f.mouthW;
  const smile = G.marks.includes('smile') && mood !== 'sad' && mood !== 'hurt';
  const cv = smile ? -2.6 : mood === 'sad' || mood === 'hurt' ? 1.8 : mood === 'tense' ? 0.6 : 0.3;
  const lip = MX(T(sk, -0.18), '#8a3a3a', f.fem ? 0.32 : 0.14);
  c.beginPath(); c.moveTo(cx - w, my + cv); c.quadraticCurveTo(cx - w * 0.5, my - 2.8, cx - 1.5, my - 2.2); c.lineTo(cx, my - 1.4); c.lineTo(cx + 1.5, my - 2.2); c.quadraticCurveTo(cx + w * 0.5, my - 2.8, cx + w, my + cv);
  c.quadraticCurveTo(cx, my + 0.4, cx - w, my + cv); c.fillStyle = T(lip, -0.15); c.fill();
  if (smile) {
    c.beginPath(); c.moveTo(cx - w, my + cv); c.quadraticCurveTo(cx, my + 0.6, cx + w, my + cv); c.quadraticCurveTo(cx, my + 6, cx - w, my + cv); c.fillStyle = '#ece4d4'; c.fill(); ink(c, 1);
    c.beginPath(); c.moveTo(cx - w - 2, my + cv - 4); c.quadraticCurveTo(cx - w - 3, my + cv, cx - w - 1, my + cv + 2); c.moveTo(cx + w + 2, my + cv - 4); c.quadraticCurveTo(cx + w + 3, my + cv, cx + w + 1, my + cv + 2); ink(c, 1.1, 0.7);
  }
  c.beginPath(); c.moveTo(cx - w, my + cv); c.quadraticCurveTo(cx - w * 0.4, my + 0.6 + (smile ? 1.5 : 0), cx, my + 0.8 + (smile ? 1.6 : 0)); c.quadraticCurveTo(cx + w * 0.4, my + 0.6 + (smile ? 1.5 : 0), cx + w, my + cv); ink(c, 1.7);
  c.beginPath(); c.ellipse(cx + 0.5, my + 4 + (smile ? 3 : 0), w * 0.55, f.fem ? 2.6 : 2, 0, 0, Math.PI * 2); c.fillStyle = A(T(lip, 0.18), 0.9); c.fill();
  c.beginPath(); c.moveTo(cx - w * 0.45, my + 6.8 + (smile ? 3 : 0)); c.quadraticCurveTo(cx, my + 8.2 + (smile ? 3 : 0), cx + w * 0.45, my + 6.8 + (smile ? 3 : 0)); ink(c, 0.9, 0.55);
}

/* ---- barba, bigote ---- */
function beard(c, f, L, G) {
  const acc = L.acc || [], { cx, cy, hw, jw, chinY } = f, h = L.hair || '#333';
  const bh = L.hs === 'bald' && h === '#9a948a' ? '#8e8a82' : h;
  if (acc.includes('beard')) {
    const bp = () => { c.beginPath(); c.moveTo(cx - hw + 0.5, cy + 2);
    c.bezierCurveTo(cx - jw - 4, cy + 30, cx - 18, chinY + 8, cx, chinY + 10);
    c.bezierCurveTo(cx + 18, chinY + 8, cx + jw + 4, cy + 30, cx + hw - 0.5, cy + 2);
    c.bezierCurveTo(cx + hw - 6, cy + 14, cx + 16, cy + 20, cx + f.mouthW + 3, cy + 30);
    c.quadraticCurveTo(cx, cy + 22, cx - f.mouthW - 3, cy + 30);
    c.bezierCurveTo(cx - 16, cy + 20, cx - hw + 6, cy + 14, cx - hw + 0.5, cy + 2); c.closePath(); };
    bp(); c.fillStyle = bh; c.fill();
    c.save(); bp(); c.clip();
    c.fillStyle = A(T(bh, -0.45), 0.8); c.fillRect(cx - hw - 4, cy, hw * 0.75, 70);
    const r = rng(hash(L.hair + 'b')); c.lineWidth = 0.9;
    for (let i = 0; i < 120; i++) { const x = cx + (r() - 0.5) * hw * 2.1, y = cy + 6 + r() * (chinY - cy + 4); c.strokeStyle = r() < 0.5 ? A(T(bh, 0.35), 0.6) : A(T(bh, -0.4), 0.6); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x - cx) * 0.06, y + 3 + r() * 3); c.stroke(); }
    c.restore(); bp(); ink(c, 1.8);
    // labio inferior visible
    c.beginPath(); c.ellipse(cx + 0.5, cy + 36, f.mouthW * 0.5, 2, 0, 0, Math.PI * 2); c.fillStyle = MX('#b07060', bh, 0.2); c.fill();
  }
  if (acc.includes('beard') || acc.includes('moustache')) {
    const mc = h === '#e8e4dc' ? '#d6d0c6' : bh;
    shape(c, () => { c.beginPath(); c.moveTo(cx - f.mouthW - 3, cy + 33); c.quadraticCurveTo(cx - 8, cy + 23, cx, cy + 25.5); c.quadraticCurveTo(cx + 8, cy + 23, cx + f.mouthW + 3, cy + 33);
    c.quadraticCurveTo(cx + 6, cy + 29, cx, cy + 30); c.quadraticCurveTo(cx - 6, cy + 29, cx - f.mouthW - 3, cy + 33); c.closePath(); }, mc, () => strands(c, 20, 4, cx, cy + 25, 20, 6, 1, T(mc, -0.35), 0.8, 0.8), 1.4);
  }
}

/* ---- pelo delantero y tocados ---- */
function hairFront(c, f, L, G, hair, o) {
  const { cx, cy, hw } = f, mk = G.marks;
  const hl = T(hair, lum(hair) > 0.6 ? -0.25 : 0.32), dk = T(hair, -0.45);
  const fillHair = (fn, seed, flow = 1) => shape(c, () => { c.beginPath(); fn(); }, hair, () => {
    c.fillStyle = A(dk, 0.75); c.fillRect(cx - hw - 20, cy - 80, hw * 0.9, 160);
    if (o.detail) { strands(c, 34, seed, cx + 6, cy - 58, hw * 2, 40, flow, hl, 1, 0.55); strands(c, 26, seed + 1, cx, cy - 56, hw * 2.2, 36, flow, dk, 1, 0.6); }
    if (mk.includes('streaks')) strands(c, 12, seed + 2, cx, cy - 58, hw * 2, 50, 1, '#cfcac0', 1.4, 0.8);
  });
  const capShape = (hl0 = -32, part = 8) => () => {
    c.moveTo(cx - hw - 2, cy - 6); c.bezierCurveTo(cx - hw - 6, cy - 44, cx - 24, cy - 64, cx, cy - 64);
    c.bezierCurveTo(cx + 24, cy - 64, cx + hw + 6, cy - 44, cx + hw + 2, cy - 6);
    c.lineTo(cx + hw - 1, cy - 16); c.bezierCurveTo(cx + hw - 4, cy - 28, cx + 16, cy + hl0 - 6, cx + part, cy + hl0 - 4);
    c.bezierCurveTo(cx - 6, cy + hl0, cx - hw + 4, cy + hl0 + 2, cx - hw + 1, cy - 14); c.closePath();
  };
  switch (L.hs) {
    case 'short': case 'bun': case 'ponytail':
      fillHair(capShape(L.hs === 'short' ? -30 : -36, L.hs === 'short' ? 10 : 0), 21);
      if (mk.includes('choppy')) { c.beginPath(); for (let i = 0; i < 7; i++) { const x = cx - hw + 6 + i * 8; c.moveTo(x, cy - 34); c.lineTo(x + 3, cy - 24 - (i % 2) * 5); c.lineTo(x + 6, cy - 34); } c.fillStyle = hair; c.fill(); ink(c, 1.2); }
      if (L.hs === 'bun' && mk.includes('eyebags')) { c.beginPath(); c.moveTo(cx - hw + 2, cy - 22); c.quadraticCurveTo(cx - hw - 4, cy, cx - hw + 2, cy + 18); ink(c, 1, 0.9); }
      break;
    case 'long':
      fillHair(() => {
        c.moveTo(cx - hw - 6, cy + 46); c.bezierCurveTo(cx - hw - 10, cy - 10, cx - hw - 8, cy - 64, cx + 2, cy - 64);
        c.bezierCurveTo(cx + hw + 8, cy - 64, cx + hw + 10, cy - 10, cx + hw + 6, cy + 46);
        c.lineTo(cx + hw - 2, cy + 40); c.bezierCurveTo(cx + hw - 2, cy, cx + hw - 6, cy - 36, cx + 6, cy - 42);
        c.bezierCurveTo(cx - hw + 2, cy - 36, cx - hw + 2, cy, cx - hw + 2, cy + 40); c.closePath();
      }, 31); break;
    case 'bob':
      fillHair(() => {
        c.moveTo(cx - hw - 8, cy + 30); c.bezierCurveTo(cx - hw - 10, cy - 20, cx - hw - 6, cy - 64, cx + 2, cy - 64);
        c.bezierCurveTo(cx + hw + 6, cy - 64, cx + hw + 10, cy - 20, cx + hw + 8, cy + 30); c.lineTo(cx + hw - 1, cy + 26);
        c.bezierCurveTo(cx + hw - 2, cy - 10, cx + hw - 4, cy - 30, cx + 14, cy - 36); c.lineTo(cx - 20, cy - 30);
        c.bezierCurveTo(cx - hw + 2, cy - 26, cx - hw + 1, cy, cx - hw + 1, cy + 26); c.closePath();
      }, 41); break;
    case 'messy':
      fillHair(() => {
        c.moveTo(cx - hw - 3, cy - 2); c.lineTo(cx - hw - 7, cy - 30); c.lineTo(cx - hw - 2, cy - 50); c.lineTo(cx - 14, cy - 66); c.lineTo(cx - 4, cy - 60);
        c.lineTo(cx + 6, cy - 70); c.lineTo(cx + 12, cy - 60); c.lineTo(cx + hw + 2, cy - 56); c.lineTo(cx + hw + 6, cy - 36); c.lineTo(cx + hw + 2, cy - 6);
        c.lineTo(cx + hw - 3, cy - 22); c.lineTo(cx + 14, cy - 30);
        if (mk.includes('fringe')) { c.lineTo(cx + 8, cy - 6); c.lineTo(cx + 2, cy - 18); c.lineTo(cx - 6, cy - 2); c.lineTo(cx - 10, cy - 20); c.lineTo(cx - 18, cy - 4); c.lineTo(cx - 20, cy - 22); }
        else { c.lineTo(cx + 2, cy - 24); c.lineTo(cx - 8, cy - 30); c.lineTo(cx - 16, cy - 24); }
        c.lineTo(cx - hw + 2, cy - 22); c.closePath();
      }, 51); break;
    case 'buzz':
      c.save(); capShape(-34, 0)(); c.closePath(); c.globalAlpha = 0.6; c.fillStyle = hair; c.fill(); c.globalAlpha = 1; c.clip();
      { const r = rng(61); c.fillStyle = A(T(hair, -0.3), 0.7); for (let i = 0; i < 500; i++) c.fillRect(cx - hw - 6 + r() * (hw * 2 + 12), cy - 66 + r() * 64, 0.9, 0.9); }
      c.restore(); capShape(-34, 0)(); ink(c, 1.4, 0.7); break;
    case 'bald': {
      c.beginPath(); c.moveTo(cx - hw - 1, cy - 4); c.quadraticCurveTo(cx - hw - 4, cy - 22, cx - hw + 2, cy - 30); c.lineTo(cx - hw + 5, cy - 12); c.closePath(); c.fillStyle = hair; c.fill(); ink(c, 1.4);
      c.beginPath(); c.moveTo(cx + hw + 1, cy - 4); c.quadraticCurveTo(cx + hw + 4, cy - 22, cx + hw - 2, cy - 30); c.lineTo(cx + hw - 5, cy - 12); c.closePath(); c.fill(); ink(c, 1.4);
      c.fillStyle = 'rgba(255,240,220,.4)'; ellP(c, cx + 10, cy - 46, 10, 4, -0.3); c.fill(); break;
    }
    case 'afro':
      c.beginPath(); c.moveTo(cx - hw - 2, cy - 18); c.bezierCurveTo(cx - hw, cy - 40, cx + hw, cy - 40, cx + hw + 2, cy - 18); c.bezierCurveTo(cx + hw, cy - 70, cx - hw, cy - 70, cx - hw - 2, cy - 18); c.fillStyle = hair; c.fill(); break;
    case 'cap': {
      fillHair(capShape(-26, 0), 71);
      const cc = '#3a3430';
      shape(c, () => { c.beginPath(); c.moveTo(cx - hw - 4, cy - 26); c.bezierCurveTo(cx - hw - 4, cy - 70, cx + hw + 4, cy - 70, cx + hw + 4, cy - 26); c.closePath(); }, cc, () => {
        c.fillStyle = A(T(cc, -0.4), 0.8); c.fillRect(cx - hw - 10, cy - 80, hw * 0.8, 60);
        if (mk.includes('grease')) { c.fillStyle = 'rgba(10,8,4,.45)'; ellP(c, cx + 8, cy - 42, 9, 5, 0.3); c.fill(); ellP(c, cx - 14, cy - 36, 6, 3); c.fill(); }
        c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, cy - 62); c.lineTo(cx, cy - 28); c.stroke(); });
      c.beginPath(); c.moveTo(cx - hw - 6, cy - 26); c.quadraticCurveTo(cx, cy - 36, cx + hw + 6, cy - 26); c.quadraticCurveTo(cx + 10, cy - 14, cx - hw - 6, cy - 26); c.fillStyle = T(cc, -0.2); c.fill(); ink(c, 2);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(cx - hw, cy - 22); c.quadraticCurveTo(cx, cy - 12, cx + hw, cy - 22); c.lineTo(cx + hw, cy - 6); c.quadraticCurveTo(cx, cy - 2, cx - hw, cy - 8); c.fill();
      break;
    }
    case 'beanie': {
      c.beginPath(); c.moveTo(cx - hw - 2, cy - 4); c.lineTo(cx - hw + 3, cy - 22); c.lineTo(cx - hw + 6, cy - 6); c.moveTo(cx + hw + 2, cy - 4); c.lineTo(cx + hw - 3, cy - 22); c.lineTo(cx + hw - 6, cy - 6); c.fillStyle = hair; c.fill(); ink(c, 1.2);
      const bc = '#3d4a3a';
      shape(c, () => { c.beginPath(); c.moveTo(cx - hw - 5, cy - 24); c.bezierCurveTo(cx - hw - 6, cy - 84, cx + hw + 6, cy - 84, cx + hw + 5, cy - 24); c.closePath(); }, bc, () => {
        c.strokeStyle = A(T(bc, -0.35), 0.8); c.lineWidth = 1.4; for (let x = cx - hw - 6; x < cx + hw + 6; x += 4) { c.beginPath(); c.moveTo(x, cy - 80); c.lineTo(x, cy - 20); c.stroke(); }
        c.fillStyle = A(T(bc, -0.4), 0.7); c.fillRect(cx - hw - 10, cy - 90, hw * 0.8, 80); });
      c.beginPath(); c.roundRect(cx - hw - 6, cy - 38, hw * 2 + 12, 14, 4); c.fillStyle = T(bc, -0.12); c.fill(); ink(c, 2);
      break;
    }
    case 'helmet': {
      fillHair(capShape(-26, 0), 81);
      const hc = '#c9a43a';
      shape(c, () => { c.beginPath(); c.moveTo(cx - hw - 6, cy - 28); c.bezierCurveTo(cx - hw - 6, cy - 82, cx + hw + 6, cy - 82, cx + hw + 6, cy - 28); c.closePath(); }, hc, () => {
        c.fillStyle = A(T(hc, -0.4), 0.8); c.fillRect(cx - hw - 10, cy - 90, hw * 0.8, 70); c.fillStyle = 'rgba(40,30,10,.35)'; ellP(c, cx + 14, cy - 50, 8, 4); c.fill(); });
      c.beginPath(); c.ellipse(cx, cy - 28, hw + 12, 5, 0, 0, Math.PI * 2); c.fillStyle = T(hc, -0.15); c.fill(); ink(c, 2);
      c.beginPath(); c.roundRect(cx - 9, cy - 58, 18, 13, 3); c.fillStyle = '#3a3630'; c.fill(); ink(c, 1.6);
      ellP(c, cx, cy - 51.5, 5.5, 4.5); c.fillStyle = '#fff1b0'; c.fill(); ink(c, 1);
      const g = c.createRadialGradient(cx, cy - 51, 1, cx, cy - 51, 26); g.addColorStop(0, 'rgba(255,240,170,.55)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(cx - 26, cy - 77, 52, 52);
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(cx - hw, cy - 24); c.quadraticCurveTo(cx, cy - 16, cx + hw, cy - 24); c.lineTo(cx + hw, cy - 14); c.quadraticCurveTo(cx, cy - 8, cx - hw, cy - 14); c.fill();
      break;
    }
    case 'scarf': {
      const sc = '#4e3f5a';
      shape(c, () => { c.beginPath(); c.moveTo(cx - hw - 6, cy + 30); c.bezierCurveTo(cx - hw - 10, cy - 20, cx - hw - 8, cy - 66, cx, cy - 66);
      c.bezierCurveTo(cx + hw + 8, cy - 66, cx + hw + 10, cy - 20, cx + hw + 6, cy + 30); c.lineTo(cx + hw - 1, cy + 22);
      c.bezierCurveTo(cx + hw - 2, cy - 18, cx + 20, cy - 44, cx, cy - 44); c.bezierCurveTo(cx - 20, cy - 44, cx - hw + 2, cy - 18, cx - hw + 1, cy + 22); c.closePath(); }, sc, () => {
        c.fillStyle = A(T(sc, -0.4), 0.8); c.fillRect(cx - hw - 12, cy - 70, hw * 0.75, 110);
        c.strokeStyle = A(T(sc, 0.25), 0.6); c.lineWidth = 1.2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(cx - hw + i * 3, cy - 50 + i * 4); c.quadraticCurveTo(cx, cy - 62 + i * 3, cx + hw - i * 3, cy - 50 + i * 4); c.stroke(); } });
      c.beginPath(); c.moveTo(cx - 14, cy - 44); c.quadraticCurveTo(cx - 4, cy - 47, cx + 10, cy - 45); c.lineTo(cx + 6, cy - 40); c.quadraticCurveTo(cx - 4, cy - 42, cx - 12, cy - 40); c.fillStyle = hair; c.fill();
      break;
    }
    case 'hood':
      c.beginPath(); c.moveTo(cx - hw - 8, cy + 40); c.bezierCurveTo(cx - hw - 14, cy - 70, cx + hw + 14, cy - 70, cx + hw + 8, cy + 40); c.lineTo(cx + hw - 2, cy + 30); c.bezierCurveTo(cx + hw, cy - 50, cx - hw, cy - 50, cx - hw + 2, cy + 30); c.closePath();
      c.fillStyle = '#26302a'; c.fill(); ink(c, 2.2); break;
  }
}
function headGear(c, f, L, G, o) {
  const acc = L.acc || [], { cx, cy, hw } = f, y = f.eyeY;
  if (acc.includes('glasses')) {
    for (const s of [-1, 1]) {
      const x = cx + s * f.eyeX;
      c.beginPath(); c.roundRect(x - 9, y - 6.5, 18, 12.5, 4);
      c.fillStyle = 'rgba(200,220,230,.12)'; c.fill(); ink(c, 2);
      c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 2, y - 8); c.lineTo(x - 9, y + 2); c.moveTo(x + 4, y - 8); c.lineTo(x - 3, y + 4); c.stroke(); c.restore();
      c.beginPath(); c.moveTo(x + s * 9, y - 3); c.lineTo(cx + s * (hw + 1), y - 4); ink(c, 1.8);
    }
    c.beginPath(); c.moveTo(cx - f.eyeX + 9, y - 2); c.quadraticCurveTo(cx, y - 5, cx + f.eyeX - 9, y - 2); ink(c, 1.8);
    if (G.marks.includes('tape-glasses')) { c.save(); c.translate(cx, y - 3); c.rotate(0.2); c.fillStyle = '#e8e2d2'; c.fillRect(-4, -3.5, 8, 7); c.strokeStyle = 'rgba(21,15,11,.6)'; c.lineWidth = 0.8; c.strokeRect(-4, -3.5, 8, 7); c.restore(); }
  }
  if (acc.includes('bandage')) {
    c.beginPath(); c.moveTo(cx - hw - 2, cy - 30); c.quadraticCurveTo(cx, cy - 40, cx + hw + 2, cy - 30); c.lineTo(cx + hw + 2, cy - 21); c.quadraticCurveTo(cx, cy - 31, cx - hw - 2, cy - 21); c.closePath();
    c.fillStyle = '#e6e0d2'; c.fill(); ink(c, 1.8);
    c.fillStyle = 'rgba(150,30,25,.75)'; ellP(c, cx + 12, cy - 30, 5, 3); c.fill();
    c.strokeStyle = 'rgba(21,15,11,.3)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(cx - 20, cy - 30); c.lineTo(cx - 14, cy - 25); c.moveTo(cx - 4, cy - 33); c.lineTo(cx + 2, cy - 27); c.stroke();
  }
  if (acc.includes('headset')) {
    c.beginPath(); c.arc(cx, cy - 10, hw + 12, Math.PI * 1.04, Math.PI * 1.96); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#3a3a3a'; c.stroke();
    for (const s of [-1, 1]) { c.beginPath(); c.roundRect(cx + s * (hw + 4) - 7, cy - 14, 14, 24, 5); c.fillStyle = '#2a2a2a'; c.fill(); ink(c, 2); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(cx + s * (hw + 4) - 1, cy - 10, 3, 16); }
    c.beginPath(); c.moveTo(cx - hw - 4, cy + 6); c.quadraticCurveTo(cx - hw + 2, cy + 34, cx - 12, cy + 33); ink(c, 3.5); c.strokeStyle = '#3a3a3a'; c.lineWidth = 1.8; c.stroke();
    ellP(c, cx - 11, cy + 33, 3.2, 2.6); c.fillStyle = '#222'; c.fill(); ink(c, 1);
  }
}

/* ---- perro ---- */
function dogBust(c, o) {
  bg(c, o);
  const cx = 100, cy = 120, col = '#2a2420', mz = '#5a4634';
  c.beginPath(); c.moveTo(30, 250); c.bezierCurveTo(40, 190, 70, 170, 100, 168); c.bezierCurveTo(130, 170, 160, 190, 170, 250); c.closePath(); c.fillStyle = col; c.fill(); ink(c, 2.4);
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 22, cy - 40); c.lineTo(cx + s * 40, cy - 84); c.lineTo(cx + s * 46, cy - 30); c.closePath(); c.fillStyle = col; c.fill(); ink(c, 2.2); c.beginPath(); c.moveTo(cx + s * 30, cy - 40); c.lineTo(cx + s * 39, cy - 70); c.lineTo(cx + s * 41, cy - 38); c.fillStyle = '#5a3c2c'; c.fill(); }
  ellP(c, cx, cy - 18, 44, 40); c.fillStyle = col; c.fill(); ink(c, 2.4);
  c.save(); ellP(c, cx, cy - 18, 44, 40); c.clip(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(cx - 50, cy - 60, 30, 90);
  strands(c, 40, 3, cx, cy - 50, 80, 50, 1, '#4a3e34', 1, 0.6); c.restore();
  c.beginPath(); c.moveTo(cx - 22, cy - 4); c.bezierCurveTo(cx - 26, cy + 34, cx + 26, cy + 34, cx + 22, cy - 4); c.bezierCurveTo(cx + 12, cy - 16, cx - 12, cy - 16, cx - 22, cy - 4); c.fillStyle = mz; c.fill(); ink(c, 2);
  ellP(c, cx, cy + 4, 11, 7.5); c.fillStyle = '#121010'; c.fill(); ink(c, 1.4); ellP(c, cx + 3, cy + 1.5, 3.5, 2); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
  c.beginPath(); c.moveTo(cx, cy + 11); c.lineTo(cx, cy + 18); c.moveTo(cx - 12, cy + 20); c.quadraticCurveTo(cx, cy + 26, cx + 12, cy + 20); ink(c, 1.6);
  for (const s of [-1, 1]) { ellP(c, cx + s * 17, cy - 28, 6, 5); c.fillStyle = '#b07a2a'; c.fill(); ink(c, 1.6); ellP(c, cx + s * 17, cy - 28, 2.8, 3.2); c.fillStyle = '#0a0806'; c.fill(); ellP(c, cx + s * 17 + 1.5, cy - 30, 1.1, 1.1); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(cx + s * 9, cy - 37); c.lineTo(cx + s * 24, cy - 36); ink(c, 1.4, 0.8); }
}

function finish(c, o) {
  const lg = c.createRadialGradient(130, 70, 10, 100, 130, 170);
  lg.addColorStop(0, 'rgba(255,200,140,.06)'); lg.addColorStop(1, 'rgba(0,0,0,.5)');
  c.fillStyle = lg; c.fillRect(0, 0, 200, 250);
  if (o.hurt) { c.fillStyle = 'rgba(160,20,20,.16)'; c.fillRect(0, 0, 200, 250); }
}

function drawBust(c, o) {
  const d = BK.PERSON ? BK.PERSON[o.id] : null;
  if (o.dog || (d && d.id === 'tizon')) { dogBust(c, o); finish(c, o); return; }
  const L = o.look || (d && d.look) || {};
  const G = Object.assign({ marks: [] }, (BK.GARB || {})[o.id] || { top: (L.acc || []).includes('hoodie') ? 'hoodie' : L.coat ? 'jacket' : 'tee' });
  G.marks = G.marks || [];
  const dd = d || { id: o.id || 'x', gender: '', age: 30 };
  const f = faceSpec(dd, L, G);
  const sk = L.skin || '#c8a080', hair = L.hair || '#2a2a2a';
  bg(c, o);
  hairBack(c, f, L, G, hair);
  torso(c, f, L, G, sk);
  ears(c, f, sk);
  face(c, f, L, G, sk, o);
  beard(c, f, L, G);
  hairFront(c, f, L, G, hair, o);
  headGear(c, f, L, G, o);
  finish(c, o);
}

/* ---------- caché y API ---------- */
const cache = new Map();
function render(id, look, o, W, H, r) {
  const key = [id, o.mood, o.blink ? 1 : 0, o.dead ? 1 : 0, o.hurt ? 1 : 0, o.bg || '', W, H, r].join('|');
  let cv = cache.get(key);
  if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = Math.round(W * r); cv.height = Math.round(H * r);
  const c = cv.getContext('2d');
  // encuadre: busto completo en retratos verticales; cara y cuello en miniaturas casi cuadradas
  const sq = W / H > 0.86;
  if (sq) { const k = Math.min(W / 150, H / 168) * r; c.setTransform(k, 0, 0, k, W * r / 2 - 100 * k, H * r / 2 - 116 * k); }
  else { const k = Math.max(W / 176, H / 252) * r; c.setTransform(k, 0, 0, k, W * r / 2 - 100 * k, H * r - 250 * k); }
  drawBust(c, Object.assign({}, o, { id, look, detail: W * r > 120 }));
  if (o.dead) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    const img = c.getImageData(0, 0, cv.width, cv.height), px = img.data;
    for (let i = 0; i < px.length; i += 4) { const v = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; px[i] = px[i + 1] = px[i + 2] = v * 0.62; }
    c.putImageData(img, 0, 0);
  }
  if (cache.size > 400) cache.clear();
  cache.set(key, cv);
  return cv;
}
BK.moodOf = (p) => {
  if (!p) return 'neutral';
  const n = p.needs || {};
  if (n.salud < 40) return 'hurt';
  if (n.moral < 30) return 'sad';
  if (n.estres > 72) return 'tense';
  if (n.sueno < 22) return 'tired';
  return 'neutral';
};
/* BK.portrait(canvas, look, {id, dog, dead, hurt, mood, blink, bg}) */
BK.portrait = function (cv, L, opt = {}) {
  const r = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
  const W = cv.clientWidth || cv.width, H = cv.clientHeight || cv.height;
  if (!W || !H) return;
  const src = render(opt.id || (opt.dog ? 'tizon' : 'x'), L, opt, W, H, r);
  cv.width = Math.round(W * r); cv.height = Math.round(H * r);
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(src, 0, 0);
};
/* parpadeo del retrato grande mientras está en pantalla (la respiración es CSS) */
BK.animatePortrait = function (cv, L, opt) {
  let next = performance.now() + 1500 + Math.random() * 2500, closed = false;
  const tick = (t) => {
    if (!cv.isConnected) return;
    if (!closed && t > next) { closed = true; BK.portrait(cv, L, Object.assign({}, opt, { blink: true })); next = t + 130; }
    else if (closed && t > next) { closed = false; BK.portrait(cv, L, opt); next = t + 2200 + Math.random() * 3800; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

/* =====================================================================
   FIGURA EN EL MUNDO (≈56 px a escala 1) — misma firma que art.js
   ===================================================================== */
function limb(c, pts, col, w) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = INK; c.lineWidth = w + 1.6; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
}
function blob(c, col, w = 1) { c.fillStyle = col; c.fill(); c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
function figHead(c, L, hx, hy, o, back) {
  const sk = L.skin, h = L.hair || '#222', acc = L.acc || [];
  // pelo trasero
  c.fillStyle = h;
  if (L.hs === 'long') { c.beginPath(); c.roundRect(hx - 5.6, hy - 3, 6.4, 13, 2.5); blob(c, h, 0.8); }
  if (L.hs === 'bob') { c.beginPath(); c.roundRect(hx - 5.6, hy - 4, 8, 9.5, 3); blob(c, h, 0.8); }
  if (L.hs === 'afro') { ellP(c, hx - 0.6, hy - 1.8, 7.6, 7.2); blob(c, h, 0.8); }
  if (L.hs === 'bun') { ellP(c, hx - 4.4, hy - 5, 2.6, 2.6); blob(c, h, 0.8); }
  if (L.hs === 'ponytail') { c.beginPath(); c.moveTo(hx - 4, hy - 3); c.quadraticCurveTo(hx - 9, hy + 1, hx - 7.5, hy + 8); c.lineTo(hx - 5.5, hy + 7); c.quadraticCurveTo(hx - 6, hy + 1, hx - 2, hy - 2); blob(c, h, 0.8); }
  if (L.hs === 'scarf') { ellP(c, hx - 0.4, hy + 0.5, 6.4, 7.2); blob(c, '#4e3f5a', 0.8); c.beginPath(); c.roundRect(hx - 6, hy + 2, 10, 7, 3); blob(c, '#4e3f5a', 0.8); }
  // cráneo y mandíbula
  c.beginPath(); c.ellipse(hx, hy - 0.4, 4.5, 5, 0, Math.PI, 0); c.quadraticCurveTo(hx + 4.8, hy + 3.4, hx + 2, hy + 5.4); c.quadraticCurveTo(hx - 2, hy + 6, hx - 4.5, hy + 2); c.closePath();
  blob(c, sk, 0.9);
  c.save(); c.clip(); c.fillStyle = A(skinShadow(sk), 0.95); c.fillRect(hx - 6, hy - 6, back ? 12 : 4.2, 14); c.restore();
  if (!back) {
    c.fillStyle = INK; c.fillRect(hx + 2, hy - 1.1, 1.2, 1.4);
    c.fillRect(hx + 1.4, hy - 2.8, 2.4, 0.7);
    c.beginPath(); c.moveTo(hx + 4.4, hy - 0.6); c.lineTo(hx + 5.4, hy + 1.6); c.lineTo(hx + 4.2, hy + 1.9); c.fillStyle = sk; c.fill(); c.lineWidth = 0.6; c.strokeStyle = INK; c.stroke();
    c.fillStyle = A(INK, 0.7); c.fillRect(hx + 2, hy + 3.3, 2, 0.6);
    c.fillStyle = A(skinShadow(sk), 1); ellP(c, hx - 1.2, hy + 0.4, 1, 1.5); c.fill();
  }
  // pelo delantero
  const fh = (fn, col = h) => { c.beginPath(); fn(); blob(c, col, 0.8); };
  switch (L.hs) {
    case 'short': case 'long': case 'bun': case 'ponytail': case 'bob':
      fh(() => { c.arc(hx, hy - 0.8, 5.2, Math.PI * 0.95, Math.PI * 2.02); c.lineTo(hx + 2.4, hy - 3); c.lineTo(hx - (back ? -4 : 3.6), hy - 2.4); c.lineTo(hx - 5, hy + 2.4); }); break;
    case 'messy':
      fh(() => { c.moveTo(hx - 5.6, hy + 1.4); c.lineTo(hx - 5.4, hy - 4); c.lineTo(hx - 3, hy - 7); c.lineTo(hx - 1, hy - 5.4); c.lineTo(hx + 1.6, hy - 7.2); c.lineTo(hx + 3.6, hy - 5.4); c.lineTo(hx + 6, hy - 3); c.lineTo(hx + 4.6, hy - 0.6); c.lineTo(hx + 3, hy - 2.6); c.lineTo(hx - 3, hy - 1.4); }); break;
    case 'buzz': c.globalAlpha = 0.75; fh(() => { c.arc(hx, hy - 0.6, 4.9, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); }); c.globalAlpha = 1; break;
    case 'bald': fh(() => { c.moveTo(hx - 4.6, hy + 1); c.quadraticCurveTo(hx - 5, hy - 2.6, hx - 3.4, hy - 3.4); c.lineTo(hx - 2.6, hy + 1); c.closePath(); }); break;
    case 'cap': fh(() => { c.arc(hx, hy - 0.8, 5.2, Math.PI, 0); c.lineTo(hx + 5.2, hy - 1.6); c.lineTo(hx - 5.2, hy - 1.6); c.closePath(); }, '#3a3430'); fh(() => { c.rect(hx + 1, hy - 2.8, 6, 1.6); }, '#2a2420'); break;
    case 'beanie': fh(() => { c.arc(hx, hy - 1, 5.4, Math.PI, 0); c.lineTo(hx + 5.4, hy - 0.4); c.lineTo(hx - 5.4, hy - 0.4); c.closePath(); }, '#3d4a3a'); break;
    case 'helmet': fh(() => { c.arc(hx, hy - 1, 5.8, Math.PI, 0); c.lineTo(hx + 6.8, hy - 0.8); c.lineTo(hx - 6.8, hy - 0.8); c.closePath(); }, '#c9a43a'); ellP(c, hx + 4.6, hy - 3.4, 1.4, 1.3); c.fillStyle = '#fff4c2'; c.fill(); break;
    case 'scarf': fh(() => { c.arc(hx, hy - 0.5, 5.8, Math.PI * 0.98, Math.PI * 1.9); c.lineTo(hx + 3, hy - 3.2); c.quadraticCurveTo(hx - 1, hy - 1, hx - 0.5, hy + 5.4); c.lineTo(hx - 5.6, hy + 3); }, '#4e3f5a'); break;
    case 'afro': fh(() => { c.arc(hx - 0.4, hy - 2.6, 5.2, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); }); break;
    case 'hood': fh(() => { c.arc(hx, hy - 0.5, 6.2, Math.PI * 0.95, Math.PI * 1.95); c.lineTo(hx + 3.2, hy - 3); c.quadraticCurveTo(hx - 1, hy - 2, hx - 1, hy + 6); c.lineTo(hx - 6, hy + 4); }, '#26302a'); break;
  }
  if (!back) {
    if (acc.includes('beard')) { c.beginPath(); c.moveTo(hx - 2.4, hy + 1); c.quadraticCurveTo(hx + 0.6, hy + 7.6, hx + 4.8, hy + 1.8); c.lineTo(hx + 3.6, hy + 3.4); c.lineTo(hx + 1, hy + 2.6); c.closePath(); blob(c, L.hs === 'bald' && h === '#9a948a' ? '#8e8a82' : h, 0.7); }
    if (acc.includes('moustache')) { c.fillStyle = h === '#e8e4dc' ? '#d6d0c6' : h; c.fillRect(hx + 1.8, hy + 2.2, 3.4, 1.2); }
    if (acc.includes('glasses')) { c.strokeStyle = INK; c.lineWidth = 0.7; c.strokeRect(hx + 1.2, hy - 2.2, 3.4, 2.4); c.beginPath(); c.moveTo(hx + 1.2, hy - 1.4); c.lineTo(hx - 2.6, hy - 1.2); c.stroke(); }
    if (acc.includes('headset')) { c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.arc(hx, hy - 0.4, 6.2, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); ellP(c, hx - 1, hy + 0.5, 1.8, 2.3); blob(c, '#2a2a2a', 0.6); }
    if (acc.includes('bandage')) { c.fillStyle = '#e6e0d2'; c.fillRect(hx - 4.8, hy - 3.4, 9.6, 1.7); }
  }
}
BK.drawPerson = function (c, x, y, L, o = {}) {
  const s = o.s || 1, dir = o.dir || 1, ph = o.ph || 0, pose = o.pose || 'stand';
  const acc = L.acc || [], zombie = !!o.zombie;
  c.save(); c.translate(x, y);
  if (pose === 'lie') c.rotate(-Math.PI / 2);
  c.scale(s * (pose === 'climb' ? 1 : dir), s);
  if (pose !== 'lie' && pose !== 'climb') { c.fillStyle = 'rgba(0,0,0,.42)'; ellP(c, 0, 0, 10, 2.4); c.fill(); }
  const walk = pose === 'walk' || zombie, sit = pose === 'sit', climb = pose === 'climb';
  const bob = walk ? Math.abs(Math.cos(ph)) * 1.2 : pose === 'work' ? Math.sin(ph * 0.5) * 0.5 : Math.sin(ph * 0.25) * 0.3;
  const hipY = sit ? -13 : -21, top = hipY - 17 - bob;
  const pants = L.pants || '#333', shirt = L.shirt || '#666';
  const G = Object.assign({ marks: [] }, (BK.GARB || {})[o.id] || {});
  const tank = G.top === 'tank';
  const boot = '#1c1814';

  // ---- piernas
  const legs = () => {
    for (const i of [-1, 1]) {
      const col = i < 0 ? T(pants, -0.3) : pants;
      let k, f;
      if (sit) { k = [8 + i * 0.6, hipY]; f = [8 + i * 0.6, -1]; }
      else if (climb) { const up = Math.sin(ph * 1.4 + (i > 0 ? Math.PI : 0)) * 3.5; k = [i * 3.2, hipY + 9 - up]; f = [i * 3, -up * 1.4 - 1]; }
      else {
        const a = walk ? Math.sin(ph + (i > 0 ? Math.PI : 0)) * 0.5 : 0;
        const bend = walk ? Math.max(0, Math.sin(ph + (i > 0 ? Math.PI : 0) + 1.2)) * 0.7 : 0;
        k = [i * 1.4 + Math.sin(a) * 10.5, hipY - bob + Math.cos(a) * 10.5];
        f = [k[0] + Math.sin(a - bend) * 10.5, k[1] + Math.cos(a - bend) * 10.5];
        if (!walk) f[1] = -1.2;
      }
      limb(c, [[i * 1.6, hipY - bob], k, f], col, 4.4);
      c.beginPath(); c.roundRect(f[0] - 2, f[1] - 1.8, climb ? 4 : 6, 3, 1.2); blob(c, boot, 0.7);
    }
  };
  // ---- brazos
  const armPts = (k) => {
    const sx = 0, sy = top + 3;
    if (climb) { const up = Math.sin(ph * 1.4 + (k > 0 ? 0 : Math.PI)) * 4; return [[k * 4, sy], [k * 6.5, sy - 5 - up * 0.5], [k * 4.4, sy - 13 - up]]; }
    if (zombie) return [[sx, sy], [8, sy + 1 + k], [15, sy + 1 + k * 1.5]];
    let a1, a2;
    if (walk) { a1 = Math.sin(ph + (k > 0 ? 0 : Math.PI)) * 0.5; a2 = a1 - 0.3; }
    else if (pose === 'work') { a1 = k > 0 ? 1.1 + Math.sin(ph * 1.6) * 0.3 : 0.6 + Math.sin(ph * 1.6 + 1) * 0.2; a2 = a1 + 0.7; }
    else if (pose === 'talk') { a1 = k > 0 ? 0.35 + Math.max(0, Math.sin(ph * 0.9)) * 0.6 : -0.05; a2 = a1 + (k > 0 ? 1 : 0.2); }
    else if (sit) { a1 = 0.6; a2 = 1.5; }
    else { a1 = -0.06 * k; a2 = a1 + 0.12; }
    const e = [sx + Math.sin(a1) * 7.6, sy + Math.cos(a1) * 7.6];
    return [[sx, sy], e, [e[0] + Math.sin(a2) * 7.4, e[1] + Math.cos(a2) * 7.4]];
  };
  const arm = (k) => {
    const pts = armPts(k), hand = pts[2];
    let col = L.coat || (tank ? L.skin : shirt);
    if (zombie) col = shirt;
    if (k < 0) col = T(col, -0.32);
    limb(c, pts.slice(0, 2), col, 3.6);
    limb(c, pts.slice(1), tank || (G.top === 'tee' && !L.coat) ? (k < 0 ? T(L.skin, -0.25) : L.skin) : col, 3.2);
    if (tank && G.marks.includes('tattoo-arms')) { c.strokeStyle = 'rgba(30,40,70,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(pts[0][0] + (pts[1][0] - pts[0][0]) * 0.3, pts[0][1] + (pts[1][1] - pts[0][1]) * 0.3); c.lineTo(pts[1][0], pts[1][1]); c.stroke(); }
    ellP(c, hand[0], hand[1], 1.8, 1.8); blob(c, k < 0 ? T(L.skin, -0.2) : L.skin, 0.6);
    if (k > 0 && acc.includes('bandage')) { const m = [(pts[1][0] + hand[0]) / 2, (pts[1][1] + hand[1]) / 2]; ellP(c, m[0], m[1], 2, 2); c.fillStyle = '#e6e0d2'; c.fill(); }
  };
  const torsoFig = () => {
    const tw = G.build === 'heavy' ? 6.6 : G.build === 'slim' || G.build === 'petite' ? 5.2 : 5.8;
    const body = (col, len = 17.5, ext = 0) => { c.beginPath(); c.moveTo(-tw - ext, top + 1.5); c.quadraticCurveTo(-tw - ext, top - 0.6, -tw + 2, top - 0.8); c.lineTo(tw - 2, top - 0.8); c.quadraticCurveTo(tw + ext, top - 0.6, tw + ext, top + 1.5); c.lineTo(tw - 0.8 + ext, top + len); c.lineTo(-tw + 0.8 - ext, top + len); c.closePath(); blob(c, col, 0.9); c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(-tw - 2 - ext, top - 2, tw * 0.8, len + 4); c.fillStyle = 'rgba(255,230,190,.12)'; c.fillRect(tw - 2, top, 2 + ext, len); c.restore(); };
    if (acc.includes('rifle')) limb(c, [[-6, top + 18], [4, top - 7]], '#2a2620', 2);
    if (tank) { body(L.skin, 17.5); c.beginPath(); c.moveTo(-tw + 1.6, top + 0.5); c.lineTo(-tw + 1, top + 17.5); c.lineTo(tw - 1, top + 17.5); c.lineTo(tw - 1.6, top + 0.5); c.lineTo(tw - 3, top + 0.5); c.quadraticCurveTo(0, top + 6, -tw + 3, top + 0.5); c.closePath(); blob(c, shirt, 0.8); }
    else body(shirt);
    if (acc.includes('pregnant')) { ellP(c, 4.2, top + 12.5, 4, 4.4); blob(c, shirt, 0.8); }
    if (G.top === 'sweater') { body(G.color || '#6b6357', 17.5, 0.8); c.beginPath(); c.moveTo(-1.6, top - 0.6); c.lineTo(0.8, top + 3); c.lineTo(3, top - 0.6); c.fillStyle = G.under || shirt; c.fill(); }
    if (L.coat) {
      const long = G.top === 'labcoat' || G.top === 'coat' ? 24 : 19;
      body(L.coat, long, 0.6);
      c.fillStyle = shirt; c.fillRect(2.2, top + 0.4, 2.2, 9);
      c.beginPath(); c.moveTo(3.2, top); c.lineTo(3.4, top + long); c.lineWidth = 0.7; c.strokeStyle = INK; c.stroke();
      if (G.marks.includes('tape-patch')) { c.fillStyle = '#9a9a98'; c.fillRect(-3.6, top + 9, 4, 1.6); }
    }
    if (G.marks.includes('hivis') || acc.includes('vest')) { c.beginPath(); c.rect(-tw + 0.3, top + 0.4, tw * 2 - 0.6, 11); blob(c, '#b8a650', 0.8); c.fillStyle = '#d8d8d0'; c.fillRect(-tw + 0.3, top + 6.4, tw * 2 - 0.6, 1.6); }
    if (acc.includes('apron') || G.top === 'chef') { c.beginPath(); c.roundRect(-2.4, top + 5, 7.6, 14, 1.5); blob(c, '#d5ccb8', 0.7); }
    if (G.top === 'chef') { c.fillStyle = '#9a9080'; for (let i = 0; i < 3; i++) c.fillRect(1.6, top + 1.6 + i * 3, 1, 1); }
    if (acc.includes('holster')) { c.beginPath(); c.rect(-1.2, top + 14, 4, 5.6); blob(c, '#211d18', 0.6); }
    if (acc.includes('hoodie') || G.top === 'hoodie') { ellP(c, -3.4, top + 0.6, 3.6, 2.4); blob(c, T(shirt, -0.25), 0.7); }
    if (G.top === 'cardigan' && G.marks.includes('scarf-neck')) { c.beginPath(); c.roundRect(-3, top - 1.4, 7.4, 3, 1.2); blob(c, G.scarf || '#7a5a44', 0.6); }
    if (G.marks.includes('sling')) limb(c, [[tw - 1, top + 0.5], [-tw + 1, top + 14]], '#4a3622', 1.2);
    if (zombie) { c.fillStyle = 'rgba(110,20,15,.75)'; c.fillRect(-2, top + 6, 3, 5); c.fillRect(2, top + 12, 2, 3); }
  };
  if (climb) {
    // de espaldas, agarrado a la escalera de mano
    legs();
    torsoFig();
    arm(-1); arm(1);
    c.fillStyle = T(L.skin, -0.2); c.fillRect(-1.4, top - 2.4, 2.8, 2.6);
    figHead(c, L, 0, top - 6, o, true);
    c.restore(); return;
  }
  legs();
  arm(-1);
  torsoFig();
  arm(1);
  const hx = 0.6, hy = top - 6.2;
  c.beginPath(); c.rect(-1.1, top - 2.6, 2.8, 3); c.fillStyle = T(L.skin, -0.18); c.fill();
  if (zombie) { c.save(); c.translate(hx, hy); c.rotate(0.35); c.translate(-hx, -hy); }
  figHead(c, L, hx, hy, o, false);
  if (zombie) { c.fillStyle = '#d8e08a'; c.fillRect(hx + 2, hy - 1.1, 1.2, 1.4); c.restore(); }
  if (pose === 'lie' && o.sleep) { c.fillStyle = L.skin; c.fillRect(hx + 1.6, hy - 1.6, 2.4, 2.2); c.fillStyle = INK; c.fillRect(hx + 1.8, hy - 0.4, 2.2, 0.7); }
  c.restore();
};
BK.drawZombie = function (c, x, y, dir, ph, k) {
  const L = { skin: k % 2 ? '#8a9a7a' : '#7d8a6c', hair: '#1e1c18', hs: k % 3 ? 'short' : 'bald', shirt: ['#3c3530', '#40463e', '#4b3a34', '#2f3438'][k % 4], pants: '#26231f', acc: [] };
  BK.drawPerson(c, x, y, L, { dir, ph, pose: 'walk', s: 0.86, zombie: true });
};
})();
