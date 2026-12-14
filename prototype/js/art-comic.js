/* BUNKAAR — arte v0.5: retratos en estilo cómic realista (procedural, sin imágenes externas).
   Vista de tres cuartos, luz principal lateral (desde la derecha), sombras duras con trama,
   tinta de grosor variable (más gruesa en el lado en sombra), luz de contorno fría y grano.
   Sustituye BK.portrait de art.js con la misma firma. Las figuras del mundo están en art-figure.js. */
(() => {
const BK = window.BK;
const INK = '#120d0a';

/* ---------- color ---------- */
const hx = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const norm = (h) => (h && h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h || '#777777');
function T(h, f) { const [r, g, b] = hx(norm(h)), k = f < 0 ? 0 : 255, t = Math.abs(f); return toHex(r + (k - r) * t, g + (k - g) * t, b + (k - b) * t); }
function MX(a, b, t) { const A1 = hx(norm(a)), B = hx(norm(b)); return toHex(A1[0] + (B[0] - A1[0]) * t, A1[1] + (B[1] - A1[1]) * t, A1[2] + (B[2] - A1[2]) * t); }
const A = (h, a) => { const [r, g, b] = hx(norm(h)); return `rgba(${r},${g},${b},${a})`; };
const lum = (h) => { const [r, g, b] = hx(norm(h)); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const skinShadow = (sk) => MX(T(sk, -0.42), '#4a1810', 0.18);
const skinDeep = (sk) => MX(T(sk, -0.66), '#2a0c08', 0.2);
const skinLight = (sk) => MX(T(sk, 0.2), '#fff2dc', 0.12);
const clothShadow = (col) => MX(T(col, -0.48), '#1a1424', 0.18);
const RIM = 'rgba(150,196,220,.55)';
BK.tone = T; BK.mix = MX;

/* ---------- estilo v0.15 (rediseño): novela gráfica sombría ----------
   Se activa por personaje mientras se aprueba la muestra: BK.ART_V2 = Set de ids (o true = todos).
   FACE2 describe solo la construcción gráfica de la cara (no cambia quién es nadie):
   len (largo de cara), jaw (ancho de mandíbula), cheek (pómulo marcado), nose (straight|hook|broad|snub),
   eye (tamaño de ojo), brow (arco superciliar), gaunt (mejillas hundidas). */
if (BK.ART_V2 == null) BK.ART_V2 = new Set(['irene', 'tomasz', 'lucia', 'yusuf']);
const V2 = (id) => BK.ART_V2 === true || (BK.ART_V2 instanceof Set && BK.ART_V2.has(id));
BK.FACE2 = Object.assign({
  irene:  { len: 1.1, jaw: 0.84, cheek: 1, nose: 'straight', eye: 0.86, brow: 1, gaunt: 1 },
  tomasz: { len: 1.0, jaw: 1.1, cheek: 0.6, nose: 'broad', eye: 0.78, brow: 1.5, gaunt: 0 },
  lucia:  { len: 1.06, jaw: 0.88, cheek: 0.8, nose: 'hook', eye: 0.84, brow: 0.8, gaunt: 0.4 },
  yusuf:  { len: 1.08, jaw: 1.0, cheek: 0.9, nose: 'hook', eye: 0.8, brow: 1.3, gaunt: 0.3 }
}, BK.FACE2 || {});

/* ---------- trazo ---------- */
let INKK = 1;
function ink(c, w = 2, a = 1) { c.lineWidth = w * INKK; c.strokeStyle = a === 1 ? INK : `rgba(18,13,10,${a})`; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
function ellP(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); }
/* spline de Catmull-Rom por puntos [x, y, 's'?] ('s' = esquina) */
function spl(c, pts, closed = true, move = true) {
  const n = pts.length; if (n < 2) return;
  const P = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const tan = (i) => { const p = P(i); if (p[2] === 's' || (!closed && (i <= 0 || i >= n - 1))) return [0, 0]; const a = P(i - 1), b = P(i + 1); return [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2]; };
  if (move) c.moveTo(pts[0][0], pts[0][1]); else c.lineTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p1 = P(i), p2 = P(i + 1), t1 = tan(i), t2 = tan(i + 1);
    c.bezierCurveTo(p1[0] + t1[0] / 3, p1[1] + t1[1] / 3, p2[0] - t2[0] / 3, p2[1] - t2[1] / 3, p2[0], p2[1]);
  }
  if (closed) c.closePath();
}
const path = (c, pts) => () => { c.beginPath(); spl(c, pts); };
/* rellena, sombrea por dentro (recortado) y entinta siempre la misma ruta */
let SOFT = 0; // v0.15: sombreado pintado (difuminado) dentro de las prendas
function shape(c, pf, fill, inner, w = 2.2) {
  pf(); if (fill) { c.fillStyle = fill; c.fill(); }
  if (inner) { c.save(); pf(); c.clip(); if (SOFT) c.filter = `blur(${(SOFT * Math.hypot(c.getTransform().a, c.getTransform().b)).toFixed(1)}px)`; inner(); c.restore(); }
  if (w) { pf(); ink(c, w); }
}
/* tinta más gruesa en el lado en sombra (x < sx) */
function heavy(c, pf, w, sx) { c.save(); c.beginPath(); c.rect(-400, -400, sx + 400, 1200); c.clip(); pf(); ink(c, w); c.restore(); }
/* pincel: trazo afilado en los extremos */
function brush(c, pts, w, col = INK) {
  if (pts.length < 2) return; w *= INKK;
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const k = Math.sin(Math.PI * (0.12 + 0.76 * i / (n - 1))) * w / 2;
    L.push([pts[i][0] - dy * k, pts[i][1] + dx * k]); R.push([pts[i][0] + dy * k, pts[i][1] - dx * k]);
  }
  c.beginPath(); spl(c, L, false); spl(c, R.reverse(), false, false); c.closePath(); c.fillStyle = col; c.fill();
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
function dots(c, x0, y0, x1, y1, col, step = 4.2, kf) {
  c.fillStyle = col;
  for (let y = y0; y < y1; y += step) for (let x = x0 + ((y / step) % 2 ? step / 2 : 0); x < x1; x += step) { const k = kf(x, y); if (k > 0.06) { c.beginPath(); c.arc(x, y, k * step * 0.48, 0, 6.3); c.fill(); } }
}

/* ---------- textura compartida ---------- */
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
let FAB = {};
function fabric(kind) {
  if (FAB[kind]) return FAB[kind];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), r = rng(hash(kind));
  if (kind === 'knit') { for (let x = 0; x < 64; x += 4) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 0, 1.2, 64); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 2, 0, 1, 64); } for (let y = 0; y < 64; y += 3) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, y, 64, 1); } }
  else if (kind === 'twill') { g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 0.8; for (let i = -64; i < 64; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); } }
  else if (kind === 'canvas') { for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + r() * 0.07})`; g.fillRect(r() * 64, r() * 64, 1 + r() * 2, 1); } }
  else { for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.07})`; g.fillRect(r() * 64, r() * 64, 1, 1); } }
  return (FAB[kind] = cv);
}

/* =====================================================================
   RETRATO — espacio normalizado 200 × 250; la cara mira a la derecha (3/4)
   ===================================================================== */
function spec(d, L, G) {
  const fem = /Mujer|Niña/.test(d.gender || ''), age = d.age == null ? 30 : d.age, child = age < 14, r = rng(hash(d.id));
  const heavyB = G.build === 'heavy', petite = G.build === 'petite', slim = G.build === 'slim';
  const young = child || G.young || age < 20;
  const hw = (fem ? 28.5 : 30.5) + (heavyB ? 2.6 : 0) - (petite ? 0.8 : 0) + (child ? 1 : 0) + (r() - 0.5) * 1.6;
  const th = 0.25 + (r() - 0.5) * 0.06, cy = child ? 102 : 96;
  const f = {
    fem, age, child, young, heavy: heavyB, petite, slim,
    cx: 96, cy, hw, th, cs: Math.cos(th), sn: Math.sin(th), D: hw * 1.25,
    crown: cy - (child ? 52 : 47),
    chinY: cy + (child ? 34 : fem ? 40 : 43) + (heavyB ? 2 : 0) + (r() - 0.5) * 2,
    jaw: (fem ? 0.84 : 0.95) + (heavyB ? 0.06 : 0) - (young ? 0.05 : 0) + (r() - 0.5) * 0.05,
    chinW: fem ? 0.24 : 0.33,
    eyeK: (child ? 1.14 : young ? 1.05 : 1) * (0.94 + r() * 0.12), eyeY: cy + (r() - 0.5),
    nose: (child ? 0.68 : fem ? 0.92 : 1.12) + (r() - 0.5) * 0.14,
    mouthW: (fem ? 9 : 10.6) + (G.marks.includes('smile') ? 2.4 : 0),
    brow: fem ? 2 : 3,
    nw: heavyB ? 27 : child ? 14 : fem ? 18 : slim ? 20.5 : 23,
    sw: heavyB ? 86 : child ? 52 : petite ? 60 : fem ? 64 : slim ? 70 : 78
  };
  if (V2(d.id)) {
    const F = Object.assign({ len: 1.04, jaw: 1, cheek: 0.7, nose: 'straight', eye: 0.86, brow: 1, gaunt: 0.2 }, BK.FACE2[d.id] || {});
    f.v2 = F; f.chinY = cy + (f.chinY - cy) * F.len; f.jaw *= F.jaw; f.chinW *= 0.9 + 0.2 * F.jaw; f.eyeK *= F.eye;
    f.nose *= F.nose === 'broad' ? 1.12 : F.nose === 'hook' ? 1.18 : F.nose === 'snub' ? 0.85 : 1.06; f.brow *= F.brow;
  }
  f.bc = f.cx + 8; f.nb = f.chinY + (child ? 16 : 19); // centro del torso y base del cuello
  return f;
}
const X = (f, u, z = 1) => f.cx + f.hw * u * f.cs + f.D * z * f.sn * Math.sqrt(Math.max(0, 1 - u * u));

function headPts(f) {
  const { cx, cy, hw, chinY, crown } = f;
  return [
    [cx - 5, crown], [cx + hw * 0.6, crown + 5], [cx + hw * 0.98, cy - 30],
    [X(f, 0.79) + 2.4, cy - 11], [X(f, 0.8, 0.96) - 0.2, cy - 1], [X(f, 0.79) + 2.2, cy + 9],
    [X(f, 0.74, 0.96), cy + 23], [X(f, f.jaw * 0.6, 0.95), cy + 35],
    [X(f, f.chinW, 0.98), chinY - 2.5], [X(f, 0.02, 0.98), chinY + 0.8, 's'], [X(f, -f.chinW, 0.97), chinY - 1],
    [cx - hw * f.jaw * f.cs + 2, cy + 30], [cx - hw * f.cs - 0.5, cy + 12],
    [cx - hw - 5, cy - 10], [cx - hw - 6, cy - 32], [cx - hw * 0.62, crown + 6]
  ];
}

function bg(c, o, f) {
  const base = norm(o.bg || '#2a3038');
  const g = c.createLinearGradient(0, 0, 0, 250);
  g.addColorStop(0, T(base, -0.15)); g.addColorStop(1, T(base, -0.75));
  c.fillStyle = g; c.fillRect(-150, -100, 500, 450);
  c.save(); c.globalAlpha = 0.9; c.fillStyle = c.createPattern(texture(), 'repeat'); c.fillRect(-150, -100, 500, 450); c.restore();
  // muro: paneles de hormigón con juntas y orificios de encofrado
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-150, 150); c.lineTo(350, 146); c.moveTo(58, -100); c.lineTo(56, 146); c.moveTo(210, -100); c.lineTo(212, 146); c.stroke();
  c.fillStyle = 'rgba(0,0,0,.35)'; for (const [x, y] of [[20, 30], [94, 26], [170, 32], [20, 118], [170, 120]]) { ellP(c, x, y, 2.2, 2.2); c.fill(); }
  // tubería horizontal con brida
  const pc = MX(base, '#6a5a48', 0.5);
  const pg = c.createLinearGradient(0, 8, 0, 22); pg.addColorStop(0, T(pc, 0.25)); pg.addColorStop(0.45, pc); pg.addColorStop(1, T(pc, -0.6));
  c.fillStyle = pg; c.fillRect(-150, 8, 500, 14); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(-150, 22, 500, 2);
  c.fillStyle = T(pc, -0.2); c.fillRect(36, 4, 6, 22); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(36, 4, 2, 22);
  // luz cálida de la lámpara (por la derecha) y halo frío al fondo
  const lg = c.createRadialGradient(190, 30, 4, 170, 70, 190);
  lg.addColorStop(0, A(o.light || '#ffc47a', 0.5)); lg.addColorStop(1, A(o.light || '#ffc47a', 0));
  c.fillStyle = lg; c.fillRect(-150, -100, 500, 450);
  soft(c, 10, 90, 70, 90, '#6a8aa0', 0.12);
  // trama de puntos en la zona oscura (izquierda, abajo)
  dots(c, -10, 120, 90, 252, 'rgba(0,0,0,.28)', 4.6, (x, y) => (1 - Math.max(0, x) / 90) * ((y - 120) / 130));
}

/* ---- cuello ---- */
function neck(c, f, sk) {
  const { cx, cy, hw, chinY, nw, bc, nb } = f, SH = skinShadow(sk), DP = skinDeep(sk);
  const P = [[cx - hw * 0.72, cy + 12], [bc - nw - 6, nb + 14], [bc + nw * 0.9 + 4, nb + 14], [X(f, 0.16, 0.74), chinY - 8]];
  const pf = () => { c.beginPath(); c.moveTo(P[0][0], P[0][1]); c.quadraticCurveTo(bc - nw - 1, nb - 10, P[1][0], P[1][1]); c.lineTo(P[2][0], P[2][1]); c.quadraticCurveTo(bc + nw * 0.8, nb - 12, P[3][0], P[3][1]); c.closePath(); };
  shape(c, pf, sk, () => {
    c.fillStyle = SH; c.beginPath(); c.moveTo(cx - hw - 10, cy); c.lineTo(bc - nw * 0.1, cy); c.quadraticCurveTo(bc - nw * 0.35, nb - 6, bc - 4, nb + 20); c.lineTo(cx - hw - 10, nb + 20); c.fill();
    // sombra arrojada por la cabeza bajo la mandíbula
    c.fillStyle = A(DP, 0.85); c.beginPath(); c.moveTo(cx - hw, cy + 20); c.lineTo(X(f, -f.chinW), chinY - 1); c.lineTo(X(f, 0.05, 0.98), chinY + 1); c.lineTo(X(f, 0.3, 0.8), chinY + 2);
    c.quadraticCurveTo(bc, chinY + 16, bc - nw * 0.6, chinY + 18); c.quadraticCurveTo(cx - hw * 0.5, chinY + 10, cx - hw, cy + 34); c.closePath(); c.fill();
    // esternocleidomastoideo y hueco esternal
    brush(c, [[cx - hw * 0.5, cy + 28], [bc - nw * 0.5, nb - 6], [bc - 3, nb + 9]], 1.6, A(INK, 0.55));
    if (!f.fem && !f.child) brush(c, [[X(f, 0.14, 0.7), chinY + 6], [X(f, 0.12, 0.66) + 1, chinY + 11], [X(f, 0.1, 0.62), chinY + 15]], 1.3, A(INK, 0.5));
    soft(c, bc + nw * 0.55, nb - 4, 6, 12, skinLight(sk), 0.5);
  }, 2.2);
}

/* ---- torso y ropa ---- */
function torso(c, f, L, G, sk) {
  const { bc, nb, nw, sw } = f, mk = G.marks;
  const shirt = norm(L.shirt || '#555555');
  const SW = sw * 0.86; // hombro lejano escorzado
  const outer = (ext = 0, drop = 0) => [
    [bc - nw - 6, nb - 4], [bc - nw - 20, nb + 1 + drop * 0.3], [bc - sw * 0.8 - ext, nb + 11 + drop], [bc - sw - 3 - ext, nb + 30 + drop],
    [bc - sw - 8 - ext, nb + 64], [bc - sw - 11 - ext, 262, 's'], [bc + SW + 10 + ext, 262, 's'], [bc + SW + 7 + ext, nb + 64],
    [bc + SW + 2 + ext, nb + 30 + drop], [bc + SW * 0.8 + ext, nb + 11 + drop], [bc + nw * 0.9 + 18, nb + 1 + drop * 0.3], [bc + nw * 0.9 + 5, nb - 4]
  ];
  // escote: curva de vuelta de derecha a izquierda
  const necks = {
    crew: (dy = 10) => [[bc + nw * 0.9 + 5, nb - 3], [bc + 4, nb + dy], [bc - nw - 6, nb - 2]],
    v: (dy = 34) => [[bc + nw * 0.9 + 5, nb - 3, 's'], [bc + 3, nb + dy, 's'], [bc - nw - 6, nb - 2, 's']],
    scoop: () => [[bc + nw * 0.9 + 12, nb + 2], [bc + 4, nb + 34], [bc - nw - 14, nb + 3]],
    high: () => [[bc + nw * 0.9 + 3, nb - 10], [bc + 4, nb - 2], [bc - nw - 4, nb - 9]]
  };
  const garment = (col, ext, neckPts, drop = 0, kind = 'cotton') => {
    const pts = outer(ext, drop);
    const pf = () => { c.beginPath(); spl(c, pts, false); spl(c, neckPts, false, false); c.closePath(); };
    shape(c, pf, col, () => {
      c.save(); c.globalAlpha = 0.9; c.fillStyle = c.createPattern(fabric(kind), 'repeat'); c.fillRect(0, nb - 30, 220, 140); c.restore();
      const SHc = clothShadow(col);
      // lado en sombra (izquierda) y núcleo
      const tm = [[bc - nw * 0.4, nb - 12], [bc - sw * 0.3, nb + 12], [bc - sw * 0.42, nb + 38], [bc - sw * 0.36, nb + 66], [bc - sw * 0.4, 262]];
      c.fillStyle = SHc; c.beginPath(); spl(c, tm, false); c.lineTo(-20, 262); c.lineTo(-20, nb - 12); c.closePath(); c.fill();
      c.fillStyle = A(T(SHc, -0.4), 0.6); c.beginPath(); spl(c, [[bc - sw * 0.7, nb + 18], [bc - sw * 0.62, nb + 44], [bc - sw * 0.66, nb + 80], [bc - sw * 0.7, 262]], false); c.lineTo(-20, 262); c.lineTo(-20, nb + 18); c.closePath(); c.fill();
      c.beginPath(); spl(c, outer(ext, drop).slice(7, 11), false); c.lineWidth = 5; c.strokeStyle = A(T(col, 0.4), 0.45); c.translate(-3, 3); c.stroke(); c.translate(3, -3);
      // sombra arrojada por cabeza y cuello sobre el pecho
      c.fillStyle = A(SHc, 0.85); ellP(c, bc - 6, nb + 6, nw + 16, 12, 0.1); c.fill();
      // luz de la lámpara en el hombro lejano y el pecho
      soft(c, bc + SW * 0.55, nb + 24, 34, 22, T(col, 0.35), 0.55);
      if (f.detail) hatch(c, -20, nb + 20, bc - sw * 0.66, 262, 3.6, 'rgba(18,13,10,.2)', 0.7);
      // pliegues: del cuello a las axilas, costura del hombro, brazo
      brush(c, [[bc - nw - 10, nb + 6], [bc - sw * 0.45, nb + 26], [bc - sw * 0.62, nb + 46]], 2.2, A(INK, 0.6));
      brush(c, [[bc + nw + 8, nb + 8], [bc + SW * 0.42, nb + 30], [bc + SW * 0.52, nb + 52]], 1.6, A(INK, 0.45));
      brush(c, [[bc - sw * 0.64, nb + 40], [bc - sw * 0.66, nb + 70], [bc - sw * 0.7, 252]], 2.4, A(INK, 0.75));
      brush(c, [[bc + SW * 0.6, nb + 44], [bc + SW * 0.62, nb + 70], [bc + SW * 0.66, 252]], 1.8, A(INK, 0.6));
      brush(c, [[bc - 8, nb + 40], [bc - 2, nb + 56], [bc - 6, nb + 74]], 1.4, A(INK, 0.35));
      // costura de hombro
      c.strokeStyle = A(INK, 0.4); c.lineWidth = 1; c.setLineDash([2, 2]);
      c.beginPath(); c.moveTo(bc - sw * 0.78 - ext, nb + 13 + drop); c.quadraticCurveTo(bc - sw * 0.9 - ext, nb + 30 + drop, bc - sw * 0.86 - ext, nb + 50 + drop); c.stroke();
      c.beginPath(); c.moveTo(bc + SW * 0.76 + ext, nb + 13 + drop); c.quadraticCurveTo(bc + SW * 0.88 + ext, nb + 30 + drop, bc + SW * 0.84 + ext, nb + 50 + drop); c.stroke(); c.setLineDash([]);
    }, 2.4);
    heavy(c, pf, 4.2, bc - sw * 0.3);
    // luz de contorno fría en el hombro cercano
    c.save(); pf(); c.clip(); c.beginPath(); spl(c, pts.slice(1, 5), false); c.lineWidth = 3; c.strokeStyle = RIM; c.translate(3, 1); c.stroke(); c.restore();
    return pf;
  };
  const collarRib = (col, dy = 10, w = 6) => {
    const pts = [[bc + nw * 0.9 + 5, nb - 3], [bc + 4, nb + dy], [bc - nw - 6, nb - 2]];
    c.beginPath(); spl(c, pts, false); c.lineWidth = w + 2.4; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = T(col, -0.12); c.stroke();
    c.beginPath(); spl(c, pts, false); c.lineWidth = 0.8; c.strokeStyle = A(T(col, 0.3), 0.6); c.stroke();
  };
  const top = G.top || 'tee';

  if (top === 'tank') {
    // hombros y brazos desnudos: deltoides, clavícula
    const pts = outer(0);
    const pf = () => { c.beginPath(); spl(c, pts, false); spl(c, necks.crew(14), false, false); c.closePath(); };
    shape(c, pf, sk, () => {
      const SH = skinShadow(sk);
      c.fillStyle = SH; c.beginPath(); c.moveTo(-20, nb - 20); c.lineTo(bc - sw * 0.3, nb - 20); c.bezierCurveTo(bc - sw * 0.55, nb + 20, bc - sw * 0.5, nb + 60, bc - sw * 0.55, 262); c.lineTo(-20, 262); c.fill();
      for (const s of [-1, 1]) {
        const ax = bc + s * (s < 0 ? sw : SW) * 0.86;
        brush(c, [[ax - s * 6, nb + 14], [ax + s * 6, nb + 34], [ax + s * 2, nb + 56]], 1.8, A(INK, 0.55));
        soft(c, ax + 6, nb + 24, 14, 10, skinLight(sk), s > 0 ? 0.7 : 0.2);
      }
      brush(c, [[bc - nw - 4, nb + 8], [bc - nw - 24, nb + 12], [bc - sw * 0.6, nb + 10]], 1.4, A(INK, 0.5));
      brush(c, [[bc + nw, nb + 8], [bc + nw + 22, nb + 11], [bc + SW * 0.6, nb + 9]], 1.2, A(INK, 0.4));
      if (mk.includes('tattoo-arms') || (L.acc || []).includes('tattoo')) {
        c.strokeStyle = 'rgba(24,38,64,.85)'; c.lineWidth = 1.5;
        for (const s of [-1, 1]) {
          const ax = bc + s * (s < 0 ? sw : SW) * 0.88, ay = nb + 36;
          c.beginPath(); c.arc(ax, ay, 8, 0, 6.3); c.stroke(); c.beginPath(); c.moveTo(ax - 8, ay); c.lineTo(ax + 8, ay); c.moveTo(ax, ay - 8); c.lineTo(ax, ay + 8); c.stroke();
          c.beginPath(); c.moveTo(ax - 10, ay + 16); c.quadraticCurveTo(ax, ay + 8, ax + 10, ay + 16); c.quadraticCurveTo(ax, ay + 26, ax - 10, ay + 16); c.stroke();
          for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(ax - 12 + k * 6, ay + 32); c.lineTo(ax - 8 + k * 6, ay + 46); c.stroke(); }
        }
      }
      if (f.detail) hatch(c, -20, nb, bc - sw * 0.55, 262, 3.6, 'rgba(18,13,10,.22)', 0.7);
    }, 2.4);
    heavy(c, pf, 4.2, bc - sw * 0.3);
    // camiseta de tirantes
    const tp = [[bc - sw * 0.5, 262, 's'], [bc - sw * 0.44, nb + 40], [bc - sw * 0.4, nb + 6, 's'], [bc - sw * 0.28, nb + 6, 's'], [bc - 10, nb + 30], [bc + 12, nb + 30], [bc + SW * 0.28, nb + 6, 's'], [bc + SW * 0.38, nb + 6, 's'], [bc + SW * 0.42, nb + 40], [bc + SW * 0.48, 262, 's']];
    shape(c, () => { c.beginPath(); spl(c, tp, false); c.closePath(); }, shirt, () => {
      c.save(); c.globalAlpha = 0.9; c.fillStyle = c.createPattern(fabric('cotton'), 'repeat'); c.fillRect(0, nb, 220, 120); c.restore();
      c.fillStyle = clothShadow(shirt); c.fillRect(-20, nb, bc - sw * 0.2 + 20, 140);
      soft(c, bc + 18, nb + 50, 24, 30, T(shirt, 0.3), 0.5);
      brush(c, [[bc - 16, nb + 50], [bc - 4, nb + 70], [bc - 12, nb + 90]], 1.6, A(INK, 0.4));
      c.save(); c.globalAlpha = 0.45; c.fillStyle = '#2a2014'; ellP(c, bc + 14, nb + 66, 12, 7, 0.4); c.fill(); ellP(c, bc - 10, nb + 80, 6, 4); c.fill(); c.restore();
    }, 2.2);
    return;
  }
  if (top === 'sweater') {
    const col = norm(G.color || '#6b6357');
    // pico del pijama sanitario por debajo
    c.beginPath(); c.moveTo(bc - nw - 4, nb - 2); c.lineTo(bc + 3, nb + 26); c.lineTo(bc + nw * 0.9 + 4, nb - 3); c.lineTo(bc + nw, nb + 30); c.lineTo(bc - nw, nb + 30); c.closePath(); c.fillStyle = G.under || '#6f8f93'; c.fill(); ink(c, 1.6);
    garment(col, 7, necks.crew(14), 8, 'knit');
    collarRib(col, 14, 8);
    c.beginPath(); c.moveTo(bc - nw + 2, nb + 2); c.lineTo(bc + 3, nb + 20); c.lineTo(bc + nw * 0.9, nb + 1); ink(c, 1.4, 0.8);
    return;
  }
  if (top === 'labcoat' || top === 'coat') {
    const coat = norm(L.coat || '#d9dcd6');
    garment(shirt, 0, necks.crew(12), 0);
    const pf = garment(coat, 5, necks.v(80), 2, top === 'coat' ? 'canvas' : 'cotton');
    // abertura: camisa interior entre las solapas
    shape(c, () => { c.beginPath(); c.moveTo(bc - nw - 2, nb); c.lineTo(bc - 4, 262); c.lineTo(bc + 14, 262); c.lineTo(bc + nw * 0.9 + 2, nb - 2); c.lineTo(bc + 4, nb + 12); c.closePath(); }, shirt, () => { c.fillStyle = clothShadow(shirt); c.fillRect(0, nb, bc + 2, 140); }, 1.8);
    // solapas con muesca
    for (const s of [-1, 1]) {
      const sx = s < 0 ? bc - nw - 6 : bc + nw * 0.9 + 5;
      shape(c, path(c, [[sx, nb - 6, 's'], [sx + s * 14, nb + 18, 's'], [sx + s * 8, nb + 22, 's'], [sx + s * 12, nb + 34, 's'], [bc + (s < 0 ? -2 : 12), nb + 84, 's'], [bc + (s < 0 ? -6 : 16), nb + 66, 's']]), T(coat, s < 0 ? -0.25 : 0.06), null, 1.8);
    }
    c.fillStyle = '#2a4a7a'; c.fillRect(bc + 30, nb + 40, 3, 13); c.fillStyle = '#7a2a2a'; c.fillRect(bc + 36, nb + 42, 3, 11);
    c.beginPath(); c.rect(bc + 26, nb + 48, 24, 28); ink(c, 1.2, 0.7);
    if (top === 'coat') for (let i = 0; i < 2; i++) { ellP(c, bc - 6, nb + 60 + i * 26, 3, 3); c.fillStyle = T(coat, -0.4); c.fill(); ink(c, 0.9); }
    if (mk.includes('tape-patch')) {
      c.save(); c.translate(bc - sw * 0.72, nb + 52); c.rotate(-0.35);
      for (const a of [0, 1.15]) { c.save(); c.rotate(a); c.fillStyle = '#9b9b98'; c.fillRect(-14, -4.5, 28, 9); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-14, -4.5, 28, 2); c.strokeStyle = 'rgba(18,13,10,.6)'; c.lineWidth = 1; c.strokeRect(-14, -4.5, 28, 9); c.restore(); }
      c.restore();
    }
    return;
  }
  if (top === 'overall') {
    garment(shirt, 4, necks.v(26), 2, 'twill');
    // cuello de la camisa del mono
    for (const s of [-1, 1]) shape(c, path(c, [[s < 0 ? bc - nw - 6 : bc + nw * 0.9 + 5, nb - 6, 's'], [bc + s * 3 + 2, nb + 24, 's'], [s < 0 ? bc - nw - 16 : bc + nw + 18, nb + 12, 's']]), T(shirt, s < 0 ? -0.3 : 0.1), null, 1.6);
    if (mk.includes('hivis')) {
      const vc = MX('#cdb848', '#8e8a6a', 0.38);
      for (const s of [-1, 1]) {
        const o2 = s < 0 ? [[bc - nw - 12, nb - 2, 's'], [bc - sw * 0.8, nb + 16], [bc - sw - 1, nb + 36], [bc - sw - 6, 262, 's'], [bc - 10, 262, 's'], [bc - 8, nb + 36, 's']]
          : [[bc + nw + 12, nb - 2, 's'], [bc + SW * 0.8, nb + 16], [bc + SW + 1, nb + 36], [bc + SW + 6, 262, 's'], [bc + 20, 262, 's'], [bc + 16, nb + 36, 's']];
        const pf = path(c, o2);
        shape(c, pf, vc, () => {
          c.fillStyle = s < 0 ? clothShadow(vc) : A(T(vc, 0.25), 0.4); c.fillRect(s < 0 ? -20 : bc + SW * 0.4, nb - 10, s < 0 ? bc - sw * 0.38 + 20 : 80, 140);
          c.save(); c.globalAlpha = 0.6; c.fillStyle = c.createPattern(fabric('canvas'), 'repeat'); c.fillRect(0, nb - 10, 220, 140); c.restore();
          c.fillStyle = s < 0 ? '#8a8a86' : '#dcdcd4'; c.fillRect(-20, nb + 62, 240, 8);
          c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-20, nb + 62, 240, 2);
          c.save(); c.globalAlpha = 0.3; c.fillStyle = '#3a3020'; ellP(c, s < 0 ? bc - 50 : bc + 46, nb + 82, 12, 7); c.fill(); c.restore();
        }, 2.2);
        if (s < 0) heavy(c, pf, 4, bc - sw * 0.3);
      }
    }
    return;
  }
  if (top === 'hoodie') {
    // capucha recogida tras el cuello
    const hood = T(shirt, -0.18);
    shape(c, path(c, [[bc - nw - 30, nb + 14], [bc - nw - 26, nb - 22], [bc - 6, nb - 34], [bc + nw + 24, nb - 22], [bc + nw + 28, nb + 12]]), hood, () => {
      c.fillStyle = clothShadow(hood); c.fillRect(-20, nb - 40, bc - nw + 20, 60);
      c.fillStyle = A(INK, 0.55); ellP(c, bc, nb - 4, nw + 12, 14); c.fill();
    }, 2.2);
    if (mk.includes('torn-hood')) { c.fillStyle = A(INK, 0.9); c.beginPath(); c.moveTo(bc + nw + 6, nb - 26); c.lineTo(bc + nw + 14, nb - 16); c.lineTo(bc + nw + 9, nb - 13); c.lineTo(bc + nw + 18, nb - 4); c.lineTo(bc + nw + 12, nb - 2); c.lineTo(bc + nw + 4, nb - 16); c.closePath(); c.fill(); }
    garment(shirt, 6, necks.crew(12), 4, 'cotton');
    collarRib(shirt, 12, 6);
    for (const [x0, x1, y1] of [[bc - 8, bc - 11, nb + 48], [bc + 10, bc + 12, nb + 44]]) { c.beginPath(); c.moveTo(x0, nb + 12); c.quadraticCurveTo(x0 - 1, nb + 30, x1, y1); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke(); c.lineWidth = 1.8; c.strokeStyle = '#d8d0c0'; c.stroke(); }
    return;
  }
  if (top === 'cardigan') {
    garment(shirt, 0, necks.crew(12), 0);
    const cg = norm(L.coat || '#7b6a55');
    const pf = garment(cg, 5, necks.v(96), 4, 'knit');
    shape(c, () => { c.beginPath(); c.moveTo(bc - nw - 2, nb); c.lineTo(bc - 6, 262); c.lineTo(bc + 18, 262); c.lineTo(bc + nw * 0.9 + 2, nb - 2); c.lineTo(bc + 4, nb + 12); c.closePath(); }, shirt, () => { c.fillStyle = clothShadow(shirt); c.fillRect(0, nb, bc + 2, 140); }, 1.8);
    for (let i = 0; i < 3; i++) { ellP(c, bc - 10, nb + 62 + i * 22, 2.8, 2.8); c.fillStyle = '#d8c8a0'; c.fill(); ink(c, 0.9); }
    if (mk.includes('scarf-neck')) {
      const sc = norm(G.scarf || '#7a5a44');
      shape(c, path(c, [[bc - nw - 14, nb - 12], [bc + 2, nb + 12], [bc + nw + 14, nb - 12], [bc + nw + 18, nb + 4], [bc + 2, nb + 28], [bc - nw - 18, nb + 4]]), sc, () => {
        c.fillStyle = clothShadow(sc); c.fillRect(-20, nb - 20, bc - 4 + 20, 60);
        brush(c, [[bc - nw, nb + 4], [bc - 4, nb + 16], [bc + nw, nb + 4]], 1.4, A(INK, 0.5));
      }, 2);
      shape(c, path(c, [[bc + 4, nb + 18, 's'], [bc + 22, nb + 68], [bc + 12, nb + 74, 's'], [bc - 2, nb + 24]]), T(sc, -0.1), () => { c.fillStyle = A(clothShadow(sc), 0.8); c.fillRect(0, nb, bc + 8, 100); }, 1.8);
    }
    return;
  }
  if (top === 'shirt') {
    garment(shirt, 2, necks.v(22), 0, 'twill');
    for (const s of [-1, 1]) shape(c, path(c, [[s < 0 ? bc - nw - 6 : bc + nw * 0.9 + 5, nb - 8, 's'], [bc + s * 3 + 2, nb + 20, 's'], [s < 0 ? bc - nw - 18 : bc + nw + 18, nb + 14, 's']]), T(shirt, s < 0 ? -0.3 : 0.1), null, 1.6);
    c.beginPath(); c.moveTo(bc + 2, nb + 20); c.lineTo(bc + 4, 262); ink(c, 1.4, 0.8);
    for (let i = 0; i < 3; i++) { ellP(c, bc + 7, nb + 34 + i * 22, 2, 2); c.fillStyle = T(shirt, -0.45); c.fill(); }
    for (const s of [-1, 1]) {
      const px = s < 0 ? bc - sw * 0.58 : bc + 14, pw = s < 0 ? sw * 0.42 : SW * 0.42;
      c.beginPath(); c.rect(px, nb + 30, pw, 26); ink(c, 1.2, 0.6);
      shape(c, () => { c.beginPath(); c.moveTo(px - 1, nb + 28); c.lineTo(px + pw + 1, nb + 28); c.lineTo(px + pw + 1, nb + 36); c.lineTo(px + pw / 2, nb + 40); c.lineTo(px - 1, nb + 36); c.closePath(); }, T(shirt, s < 0 ? -0.25 : 0.05), null, 1.2);
      c.beginPath(); c.moveTo(bc + s * (s < 0 ? sw : SW) * 0.52, nb + 6); c.lineTo(bc + s * (s < 0 ? sw : SW) * 0.86, nb + 18); ink(c, 1.4, 0.7);
    }
    return;
  }
  if (top === 'chef') {
    garment(shirt, 4, necks.high(), 0, 'cotton');
    shape(c, path(c, [[bc - nw - 6, nb - 12, 's'], [bc + nw * 0.9 + 6, nb - 13, 's'], [bc + nw * 0.9 + 8, nb + 2, 's'], [bc - nw - 8, nb + 3, 's']]), T(shirt, -0.06), () => { c.fillStyle = clothShadow(shirt); c.fillRect(-20, nb - 20, bc - 4 + 20, 30); }, 1.8);
    c.beginPath(); c.moveTo(bc - nw - 4, nb + 3); c.quadraticCurveTo(bc + 10, nb + 40, bc + 22, 262); ink(c, 1.6, 0.85);
    for (let i = 0; i < 3; i++) for (const dx of [-8, 30]) { ellP(c, bc + dx, nb + 28 + i * 22, 3.2, 3.2); c.fillStyle = '#c8c0b0'; c.fill(); ink(c, 1); }
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(bc + s * 30 + 4, 262); c.lineTo(bc + s * (nw + 4) + 4, nb + 4); c.lineWidth = 4.4; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#cfc6b2'; c.stroke(); }
    return;
  }
  if (top === 'jacket') {
    const jc = norm(L.coat || shirt);
    garment(shirt, 0, necks.crew(10), 0);
    const pf = garment(jc, 9, necks.high(), 2, 'canvas');
    // cuello alto con cremallera
    for (const s of [-1, 1]) shape(c, path(c, [[s < 0 ? bc - nw - 8 : bc + nw * 0.9 + 8, nb - 20, 's'], [s < 0 ? bc - nw - 18 : bc + nw + 20, nb + 10, 's'], [bc + 2, nb + 18, 's'], [s < 0 ? bc - nw + 2 : bc + nw * 0.9 - 2, nb - 6, 's']]), T(jc, s < 0 ? -0.28 : 0.08), null, 1.8);
    c.beginPath(); c.moveTo(bc + 2, nb + 18); c.lineTo(bc + 6, 262); ink(c, 2.2);
    c.strokeStyle = A('#c8c0a8', 0.6); c.lineWidth = 1; c.setLineDash([1.5, 1.5]); c.beginPath(); c.moveTo(bc + 4, nb + 20); c.lineTo(bc + 8, 262); c.stroke(); c.setLineDash([]);
    for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s < 0 ? bc - sw * 0.6 : bc + 18, nb + 46, s < 0 ? sw * 0.4 : SW * 0.38, 30, 3); ink(c, 1.3, 0.6); }
    if (mk.includes('sling')) {
      shape(c, () => { c.beginPath(); c.moveTo(bc + SW * 0.6, nb + 6); c.lineTo(bc - sw * 0.6, 262); c.lineTo(bc - sw * 0.6 + 14, 262); c.lineTo(bc + SW * 0.7, nb + 14); c.closePath(); }, '#4a3622', () => { c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(0, 0, 220, 300); }, 1.8);
      // cañón del fusil asomando tras el hombro
      c.save(); c.translate(bc + SW * 0.66, nb + 8); c.rotate(-0.08);
      c.fillStyle = '#26241f'; c.fillRect(-4, -74, 8, 80); c.strokeStyle = INK; c.lineWidth = 1.8; c.strokeRect(-4, -74, 8, 80);
      c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(1, -72, 2, 76); c.fillStyle = '#1a1814'; c.fillRect(-5, -60, 10, 6); c.restore();
    }
    return;
  }
  // camiseta (por defecto)
  garment(shirt, 2, necks.crew(12), 0);
  collarRib(shirt, 12, 5);
  const acc = L.acc || [];
  if (acc.includes('apron')) {
    const ap = '#c9bf9e';
    shape(c, () => { c.beginPath(); c.moveTo(bc - 30, nb + 52); c.lineTo(bc + 34, nb + 52); c.lineTo(bc + 40, 262); c.lineTo(bc - 36, 262); c.closePath(); }, ap, () => {
      c.fillStyle = clothShadow(ap); c.fillRect(-20, nb, bc - 10 + 20, 140); c.save(); c.globalAlpha = 0.8; c.fillStyle = c.createPattern(fabric('canvas'), 'repeat'); c.fillRect(0, nb, 220, 140); c.restore();
    }, 2);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(bc + s * 28 + 2, nb + 54); c.lineTo(bc + s * (nw + 6) + 2, nb + 2); c.lineWidth = 4.8; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#a89a76'; c.stroke(); }
  }
}

/* ---- oreja cercana ---- */
function ear(c, f, sk) {
  const { cx, cy, hw } = f, x = cx - hw * f.cs + 4, SH = skinShadow(sk);
  const pf = path(c, [[x + 5, cy - 6], [x - 2, cy - 9], [x - 7, cy - 2], [x - 6, cy + 9], [x - 1, cy + 17], [x + 4, cy + 15]]);
  shape(c, pf, sk, () => { c.fillStyle = SH; c.fillRect(x - 10, cy - 12, 8, 32); soft(c, x, cy + 2, 4, 6, '#c05040', 0.25); }, 2);
  brush(c, [[x + 1, cy - 4], [x - 4, cy], [x - 3, cy + 7], [x + 1, cy + 11]], 1.6);
  c.fillStyle = A(skinDeep(sk), 0.9); ellP(c, x + 1, cy + 4, 2, 3); c.fill();
}

/* ---- cara ---- */
function face(c, f, L, G, sk, o) {
  const { cx, cy, hw, chinY, crown } = f;
  const SH = skinShadow(sk), DP = skinDeep(sk), HL = skinLight(sk), mood = o.mood || 'neutral';
  const pf = path(c, headPts(f));
  pf(); c.fillStyle = sk; c.fill();
  c.save(); pf(); c.clip();
  // gradiente suave de volumen
  const vg = c.createLinearGradient(cx - hw, 0, cx + hw, 0); vg.addColorStop(0, A(SH, 0.35)); vg.addColorStop(0.6, A(sk, 0)); vg.addColorStop(1, A(HL, 0.3));
  c.fillStyle = vg; c.fillRect(cx - hw - 10, crown - 10, hw * 2 + 20, chinY - crown + 20);
  // terminador: plano en sombra del lado ancho (izquierda), dejando el triángulo de Rembrandt
  const term = [[cx - 4, crown - 6], [cx - hw * 0.34, cy - 36], [X(f, -0.74) - 1, cy - 14], [X(f, -0.72), cy - 2], [X(f, -0.66), cy + 8],
    [X(f, -0.38), cy + 14], [X(f, -0.16, 1.05), cy + 8], [X(f, -0.08, 1.1), cy + 19], [X(f, -0.34), cy + 27], [X(f, -0.3), cy + 38], [X(f, -0.1, 1), chinY + 4]];
  c.beginPath(); spl(c, term, false); c.lineTo(cx - hw - 20, chinY + 10); c.lineTo(cx - hw - 20, crown - 10); c.closePath(); c.fillStyle = SH; c.fill();
  // núcleo de sombra junto al terminador
  c.save(); c.beginPath(); spl(c, term.map(([x, y]) => [x - 3.5, y]), false); c.lineTo(cx - hw - 20, chinY + 10); c.lineTo(cx - hw - 20, crown - 10); c.closePath(); c.clip();
  c.beginPath(); spl(c, term.map(([x, y]) => [x - 2, y]), false); c.lineWidth = 3; c.strokeStyle = A(DP, 0.28); c.stroke(); c.restore();
  brush(c, [[X(f, -0.82), cy + 8], [X(f, -0.66), cy + 16], [X(f, -0.5), cy + 19]], 1.2, A(INK, 0.3));
  brush(c, [[X(f, 0.86), cy + 10], [X(f, 0.8), cy + 22]], 1, A(INK, 0.25));
  // luz reflejada (rebote frío) en el borde de la mandíbula cercana
  c.beginPath(); c.moveTo(cx - hw * f.cs + 2, cy + 14); c.quadraticCurveTo(cx - hw * 0.7, cy + 30, X(f, -0.3), chinY); c.lineWidth = 4; c.strokeStyle = 'rgba(150,180,200,.22)'; c.stroke();
  // cuencas de los ojos, sombra de la nariz, bajo el labio
  const eN = X(f, -0.42), eF = X(f, 0.42);
  soft(c, eN, f.eyeY - 2, 12, 8, DP, 0.45); soft(c, eF, f.eyeY - 2, 8, 7, SH, 0.5);
  c.fillStyle = A(SH, 0.95); c.beginPath(); c.moveTo(X(f, 0.04, 1.02), cy - 4); c.quadraticCurveTo(X(f, -0.06, 1.12), cy + 8, X(f, -0.1, 1.2), cy + 18); c.lineTo(X(f, -0.22, 1), cy + 23); c.lineTo(X(f, -0.02, 1.05), cy + 23); c.quadraticCurveTo(X(f, 0.02, 1.15), cy + 8, X(f, 0.1, 1.02), cy - 4); c.closePath(); c.fill();
  c.fillStyle = A(DP, 0.6); ellP(c, X(f, 0.02, 1.06), cy + 25, 7, 2.2, 0.08); c.fill();
  c.fillStyle = A(SH, 0.8); ellP(c, X(f, 0.02, 1.05), cy + 38.5, 6.5, 2.4); c.fill();
  c.fillStyle = A(SH, 0.55); ellP(c, X(f, 0.62, 0.95), cy + 30, 5, 9, -0.3); c.fill();
  // luces
  soft(c, X(f, 0.3) + 4, cy - 34, 14, 9, HL, 0.9);
  soft(c, X(f, 0.7), cy + 8, 8, 6, HL, 0.85);
  soft(c, X(f, 0.04, 0.98), chinY - 5, 6, 3, HL, 0.7);
  c.beginPath(); c.moveTo(X(f, 0.08, 1.04), cy - 2); c.quadraticCurveTo(X(f, 0.1, 1.15), cy + 8, X(f, 0.1, 1.25), cy + 16); c.lineWidth = 2.2; c.strokeStyle = A(HL, 0.85); c.stroke();
  if (f.fem && !f.child) { soft(c, X(f, 0.6), cy + 16, 7, 5, '#c05040', 0.14); soft(c, X(f, -0.5), cy + 16, 8, 5, '#c05040', 0.1); }
  if (f.child) { soft(c, X(f, 0.6), cy + 14, 8, 6, '#d06050', 0.18); soft(c, X(f, -0.5), cy + 14, 9, 6, '#d06050', 0.14); }
  if (f.heavy) { brush(c, [[X(f, -0.5), chinY - 4], [X(f, 0, 0.9), chinY + 3], [X(f, 0.4, 0.9), chinY - 2]], 1.4, A(INK, 0.4)); }
  // barba de varios días
  if (!f.fem && !f.young && !(L.acc || []).includes('beard')) {
    const r = rng(hash(o.id + 'st')), bh = norm(L.hair && L.hair !== '#e8e4dc' ? L.hair : '#6a6560');
    c.fillStyle = A(T(bh, -0.1), 0.3);
    for (let i = 0; i < 340; i++) { const u = -0.95 + r() * 1.7, y = cy + 16 + r() * (chinY - cy - 14); if (Math.abs(u) < 0.32 && y < cy + 34 && y > cy + 22) continue; const x = X(f, u, 0.96); c.fillRect(x + (r() - 0.5) * 2, y, 0.9, 0.9); }
  }
  // arrugas según la edad
  const ageK = Math.max(0, Math.min(1, (f.age - 28) / 40)) + (G.marks.includes('lined') ? 0.25 : 0);
  if (ageK > 0) {
    const a = 0.2 + ageK * 0.45;
    brush(c, [[X(f, -0.2, 1.04), cy + 20], [X(f, -0.36), cy + 28], [X(f, -0.36), cy + 37]], 1.2 + ageK, A(INK, a));
    brush(c, [[X(f, 0.22, 1.04), cy + 21], [X(f, 0.4), cy + 28], [X(f, 0.4), cy + 35]], 0.9 + ageK * 0.6, A(INK, a * 0.7));
    if (ageK > 0.4) {
      for (let i = 0; i < 3; i++) brush(c, [[X(f, -0.4), cy - 28 - i * 5], [X(f, 0.05), cy - 30 - i * 5], [X(f, 0.5), cy - 28 - i * 5]], 1, A(INK, a * 0.75));
      for (let i = 0; i < 3; i++) brush(c, [[eN - 9, f.eyeY - 1 + i * 3], [eN - 14, f.eyeY - 3 + i * 4.5]], 0.9, A(INK, a));
      brush(c, [[eN - 5, f.eyeY + 7], [eN, f.eyeY + 9], [eN + 5, f.eyeY + 7]], 0.8, A(INK, a * 0.7));
    }
    if (ageK > 0.75) brush(c, [[X(f, -0.6), cy + 34], [X(f, -0.45), cy + 41], [X(f, -0.3), chinY - 2]], 1, A(INK, a * 0.8));
  }
  if (f.v2 && !f.sprite) {
    const F = f.v2;
    // claroscuro: el plano en sombra se hunde (multiplicar) y se trama a pluma
    c.save(); c.beginPath(); spl(c, term, false); c.lineTo(cx - hw - 20, chinY + 10); c.lineTo(cx - hw - 20, crown - 10); c.closePath(); c.clip();
    c.globalCompositeOperation = 'multiply'; c.filter = `blur(${(2.2 * Math.hypot(c.getTransform().a, c.getTransform().b)).toFixed(1)}px)`; c.fillStyle = 'rgba(120,108,140,.5)'; c.fillRect(cx - hw - 20, crown - 10, hw * 2, chinY - crown + 30);
    c.filter = 'none'; c.globalCompositeOperation = 'source-over';
    c.restore();
    // arco superciliar: las cuencas quedan en sombra y los ojos se hunden
    c.globalCompositeOperation = 'multiply';
    soft(c, X(f, -0.42), f.eyeY - 1, 15, 9, '#6a4048', 0.55 + 0.15 * F.brow);
    soft(c, X(f, 0.42), f.eyeY - 1, 11, 8, '#8a5a50', 0.35 + 0.15 * F.brow);
    c.globalCompositeOperation = 'source-over';
    brush(c, [[X(f, 0.12), f.eyeY - 12], [X(f, 0.4), f.eyeY - 14.5], [X(f, 0.72), f.eyeY - 11]], 1.4 + F.brow, A(HL, 0.55));
    // pómulo: luz dura encima, sombra cortada debajo (más honda si la cara está demacrada)
    const ck = F.cheek, gt = F.gaunt;
    c.fillStyle = A(DP, 0.25 + 0.35 * gt);
    c.beginPath(); c.moveTo(X(f, 0.82), cy + 10); c.quadraticCurveTo(X(f, 0.58), cy + 14 + 4 * ck, X(f, 0.36), cy + 22);
    c.quadraticCurveTo(X(f, 0.5), cy + 30 + 4 * gt, X(f, 0.78), cy + 30); c.closePath(); c.fill();
    brush(c, [[X(f, 0.84), cy + 4], [X(f, 0.66), cy + 9], [X(f, 0.48), cy + 12]], 2 + 2 * ck, A(HL, 0.7));
    brush(c, [[X(f, 0.78), cy + 12], [X(f, 0.6), cy + 16 + 3 * ck], [X(f, 0.44), cy + 21]], 1, A(INK, 0.45 + 0.3 * gt));
    // surco nasogeniano y mandíbula marcada
    brush(c, [[X(f, 0.22, 1.04), cy + 19], [X(f, 0.36), cy + 27], [X(f, 0.38), cy + 34]], 1.1, A(INK, 0.45));
    c.fillStyle = A(DP, 0.35); c.beginPath(); c.moveTo(X(f, 0.74, 0.96), cy + 23); c.lineTo(X(f, f.jaw * 0.6, 0.95), cy + 35); c.lineTo(X(f, f.chinW, 0.98), f.chinY - 2.5);
    c.lineTo(X(f, f.chinW, 0.98) - 2, f.chinY - 7); c.lineTo(X(f, f.jaw * 0.55, 0.95) - 2, cy + 31); c.closePath(); c.fill();
  }
  if (mood === 'hurt') {
    c.fillStyle = 'rgba(110,40,70,.3)'; ellP(c, X(f, 0.62), cy + 12, 6, 4.5, -0.3); c.fill();
    brush(c, [[X(f, 0.3) - 4, cy - 30], [X(f, 0.3) + 2, cy - 25], [X(f, 0.3) + 6, cy - 22]], 1.6, 'rgba(140,20,20,.85)');
  }
  c.restore();
  pf(); ink(c, 2.4);
  heavy(c, pf, 4.4, cx - hw * 0.25);
  // luz de contorno fría en la nuca/mandíbula cercana
  c.save(); pf(); c.clip(); c.beginPath(); spl(c, headPts(f).slice(11), false); c.translate(2.4, 0); c.lineWidth = 2.4; c.strokeStyle = RIM; c.stroke(); c.restore();

  eyes(c, f, L, G, sk, o, mood);
  nose(c, f, sk);
  mouth(c, f, L, G, sk, mood);
}
function eyes(c, f, L, G, sk, o, mood) {
  const y = f.eyeY, iris = norm(G.eyes || '#3a2a1e'), lidUp = mood === 'tired' || mood === 'hurt' ? 1.8 : 0;
  const hair = norm(L.hair || '#222222');
  const bc = L.hs === 'bald' || L.hair === '#e8e4dc' ? T(hair, -0.25) : T(hair, -0.2);
  for (const near of [true, false]) {
    const u = near ? -0.42 : 0.42, x = X(f, u), sx = near ? 0.98 : 0.7, Le = 6.7 * f.eyeK;
    const inX = x + (near ? Le * sx : -Le * sx), outX = x + (near ? -Le * sx : Le * sx), d = near ? -1 : 1; // d: hacia el rabillo
    const pf = () => { c.beginPath(); c.moveTo(inX, y + 0.6); c.bezierCurveTo(inX + d * 3 * sx, y - 5.4 + lidUp, outX - d * 3 * sx, y - 5.2 + lidUp, outX, y - 1); c.bezierCurveTo(outX - d * 3 * sx, y + 3.4, inX + d * 3 * sx, y + 3.8, inX, y + 0.6); c.closePath(); };
    if (o.blink) {
      pf(); c.fillStyle = T(sk, -0.15); c.fill();
      c.beginPath(); c.moveTo(inX, y + 0.6); c.quadraticCurveTo(x, y + 3.4, outX, y - 0.4); ink(c, 2.1);
    } else {
      pf(); c.fillStyle = near ? '#d8cebe' : '#e4dccd'; c.fill();
      c.save(); pf(); c.clip();
      const ix = x + 1.6 * sx + (o.gaze || 0), iy = y - 0.3;
      ellP(c, ix, iy, 3.4 * sx, 3.6); c.fillStyle = iris; c.fill();
      ellP(c, ix, iy, 3.4 * sx, 3.6); c.lineWidth = 0.9; c.strokeStyle = T(iris, -0.55); c.stroke();
      ellP(c, ix - 0.6 * sx, iy + 1, 2.2 * sx, 1.6); c.fillStyle = A(T(iris, 0.3), 0.6); c.fill();
      ellP(c, ix, iy, 1.7 * sx, 1.8); c.fillStyle = '#070504'; c.fill();
      c.fillStyle = 'rgba(0,0,0,.38)'; c.fillRect(x - 12, y - 9, 24, 5.2);
      c.restore();
      ellP(c, ix + 1.3 * sx, iy - 1.5, 0.95, 0.95); c.fillStyle = '#fff'; c.fill();
      // párpado superior grueso (pincel), pestañas, inferior fino
      const lid = [[inX, y + 0.4], [x + d * 0.2 * Le * sx, y - 5 + lidUp], [outX + d * (f.fem ? 2.4 : 0.8), y - (f.fem ? 2.6 : 1.2)]];
      brush(c, lid, f.fem ? 3.2 : 2.7);
      if (f.fem) brush(c, [[outX, y - 1.4], [outX + d * 3.2, y - 3.6]], 1.2);
      c.beginPath(); c.moveTo(outX - d * 1.5, y + 0.4); c.bezierCurveTo(outX - d * 3 * sx, y + 3.4, inX + d * 3 * sx, y + 3.8, inX + d * 1.2, y + 1.6); ink(c, 0.9, 0.55);
    }
    // pliegue del párpado
    brush(c, [[inX + d * 1.5 * sx, y - 6], [x, y - 8.6 + lidUp], [outX - d * 0.8, y - 5.4]], 1.1, A(INK, 0.5));
    if (G.marks.includes('eyebags') || mood === 'tired' || f.age > 55) {
      brush(c, [[inX + d * 2 * sx, y + 5.2], [x, y + 8.6], [outX - d * 1, y + 4]], 1.1, A(INK, G.marks.includes('eyebags') ? 0.75 : 0.45));
      if (G.marks.includes('eyebags')) { c.fillStyle = 'rgba(80,36,60,.2)'; ellP(c, x, y + 6.2, 6.5 * sx, 2.8); c.fill(); }
    }
    // ceja
    let innerY = y - 9, archY = y - 12.4;
    if (mood === 'tense') innerY = y - 7;
    if (mood === 'angry') { innerY = y - 5.2; archY = y - 11; }
    if (mood === 'afraid') { innerY = y - 13.6; archY = y - 13.2; }
    if (mood === 'happy') { archY = y - 13.2; }
    if (mood === 'sad' || mood === 'hurt') { innerY = y - 12.6; archY = y - 11.4; }
    const bi = near ? X(f, -0.12) : X(f, 0.14), bo = x + d * 10.5 * sx, bm = x + d * 2 * sx, bt = f.brow;
    shape(c, () => { c.beginPath(); c.moveTo(bi, innerY + bt * 0.45); c.quadraticCurveTo(bm, archY - bt * 0.3, bo, y - 8.6); c.quadraticCurveTo(bm, archY + bt * 0.9, bi, innerY + bt * 1.35); c.closePath(); }, bc, () => { if (f.detail) strandsFlat(c, bi, bo, innerY, archY, T(bc, 0.35)); }, 0.9);
  }
  if (mood === 'tense' || mood === 'angry' || f.age > 50) { brush(c, [[X(f, -0.02), f.eyeY - 7], [X(f, -0.03), f.eyeY - 14]], 1.1, A(INK, 0.5)); brush(c, [[X(f, 0.07), f.eyeY - 7], [X(f, 0.07), f.eyeY - 12]], 0.9, A(INK, 0.4)); }
}
function strandsFlat(c, x0, x1, y0, y1, col) { c.strokeStyle = col; c.lineWidth = 0.6; c.beginPath(); for (let i = 0; i < 8; i++) { const t = i / 8, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * Math.sin(t * 3); c.moveTo(x, y + 1); c.lineTo(x + (x1 - x0) * 0.1, y - 0.5); } c.stroke(); }
function nose(c, f, sk) {
  const { cy } = f, k = f.nose, tipX = X(f, 0, 1 + 0.3 * k), base = cy + 19 + 3 * k;
  // contorno del puente contra la mejilla lejana
  brush(c, [[X(f, 0.12, 1.02), cy - 6], [X(f, 0.06, 1 + 0.15 * k) + 1.4, cy + 6], [tipX + 2.4 * k, base - 3]], 1.4, A(INK, 0.8));
  // punta, ala cercana y orificios
  c.beginPath(); c.moveTo(tipX + 2.4 * k, base - 3); c.bezierCurveTo(tipX + 3.4 * k, base + 1, tipX - 1, base + 3.4, tipX - 4 * k, base + 2.2); ink(c, 1.7);
  brush(c, [[tipX - 5 * k, base - 4], [tipX - 9.5 * k, base - 1], [tipX - 8 * k, base + 2.6], [tipX - 4 * k, base + 2.4]], 2);
  ellP(c, tipX - 5 * k, base + 1.4, 2 * k, 1, 0.2); c.fillStyle = INK; c.fill();
  ellP(c, tipX + 1.2 * k, base + 1.8, 1.1 * k, 0.7, -0.2); c.fill();
  ellP(c, tipX + 0.4, base - 4, 2.2, 1.5); c.fillStyle = 'rgba(255,242,222,.55)'; c.fill();
  if (f.v2) {
    const t = f.v2.nose;
    if (t === 'hook') { brush(c, [[X(f, 0.1, 1.06), cy - 2], [X(f, 0.05, 1.12) + 2.4, cy + 5], [X(f, 0.04, 1.16) + 1, cy + 10]], 2, A(INK, 0.85)); ellP(c, X(f, 0.05, 1.12) + 1, cy + 4, 2, 1.4); c.fillStyle = 'rgba(255,242,222,.5)'; c.fill(); }
    if (t === 'broad') { brush(c, [[tipX - 11 * k, base - 2], [tipX - 12 * k, base + 2], [tipX - 8 * k, base + 4]], 2.2); brush(c, [[tipX + 4 * k, base - 2], [tipX + 5 * k, base + 2]], 1.6, A(INK, 0.8)); }
    // sombra proyectada de la nariz sobre la mejilla en sombra
    c.fillStyle = A(INK, 0.28); c.beginPath(); c.moveTo(tipX - 4 * k, base + 2.5); c.lineTo(tipX - 12 * k, base + 1); c.lineTo(tipX - 7 * k, base + 7); c.closePath(); c.fill();
  }
}
function mouth(c, f, L, G, sk, mood) {
  const mx = X(f, 0.02, 1.05), my = f.cy + 31 + f.nose, wN = f.mouthW, wF = f.mouthW * 0.6;
  const smile = mood === 'happy' || (G.marks.includes('smile') && !['sad', 'hurt', 'angry', 'afraid'].includes(mood));
  const cv = smile ? -2.8 : mood === 'sad' || mood === 'hurt' ? 1.9 : mood === 'angry' ? 1.2 : mood === 'afraid' ? 1.4 : mood === 'tense' ? 0.7 : 0.4;
  const lip = MX(T(sk, -0.2), '#8a3a3a', f.fem ? 0.34 : 0.14);
  // labio superior
  c.beginPath(); c.moveTo(mx - wN, my + cv); c.quadraticCurveTo(mx - wN * 0.5, my - 3, mx - 1.4, my - 2.4); c.lineTo(mx, my - 1.6); c.lineTo(mx + 1.4, my - 2.4); c.quadraticCurveTo(mx + wF * 0.5, my - 3, mx + wF, my + cv);
  c.quadraticCurveTo(mx, my + 0.4, mx - wN, my + cv); c.fillStyle = T(lip, -0.22); c.fill();
  if (smile) {
    c.beginPath(); c.moveTo(mx - wN, my + cv); c.quadraticCurveTo(mx, my + 0.6, mx + wF, my + cv); c.quadraticCurveTo(mx, my + 6.4, mx - wN, my + cv); c.fillStyle = '#ebe2d0'; c.fill(); ink(c, 1);
    brush(c, [[mx - wN - 2, my + cv - 5], [mx - wN - 3.4, my + cv], [mx - wN - 1, my + cv + 2.4]], 1.4, A(INK, 0.7));
  }
  brush(c, [[mx - wN - 0.6, my + cv], [mx - wN * 0.4, my + 0.8 + (smile ? 1.6 : 0)], [mx, my + 1 + (smile ? 1.8 : 0)], [mx + wF * 0.5, my + 0.8 + (smile ? 1.4 : 0)], [mx + wF + 0.4, my + cv]], 2.2);
  // labio inferior con brillo y sombra
  ellP(c, mx - 1, my + 4.2 + (smile ? 3 : 0), (wN + wF) * 0.32, f.fem ? 2.8 : 2); c.fillStyle = A(T(lip, 0.12), 0.95); c.fill();
  ellP(c, mx + 1.5, my + 3.6 + (smile ? 3 : 0), 2.6, 1); c.fillStyle = 'rgba(255,240,225,.4)'; c.fill();
  brush(c, [[mx - wN * 0.5, my + 7.4 + (smile ? 3 : 0)], [mx, my + 8.8 + (smile ? 3 : 0)], [mx + wF * 0.5, my + 7.2 + (smile ? 3 : 0)]], 1.2, A(INK, 0.5));
  brush(c, [[mx - 1.2, f.cy + 25 + f.nose], [mx - 1.6, my - 3]], 1, A(INK, 0.3));
}

/* ---- barba, bigote ---- */
function beard(c, f, L) {
  const acc = L.acc || [], { cx, cy, hw, chinY } = f, h = norm(L.hair || '#333333');
  const bh = L.hs === 'bald' && h === '#9a948a' ? '#8e8a82' : h;
  const my = cy + 31 + f.nose, mx = X(f, 0.02, 1.05);
  if (acc.includes('beard')) {
    const pts = [[cx - hw * f.cs + 3, cy + 4], [cx - hw * f.jaw * f.cs + 1, cy + 30], [X(f, -0.4, 0.95), chinY + 3], [X(f, 0.02, 0.98), chinY + 8], [X(f, 0.45, 0.94), chinY], [X(f, 0.72, 0.95), cy + 24],
      [X(f, 0.66), cy + 22], [mx + f.mouthW * 0.6 + 2, my + 1], [mx, my + 6, 's'], [mx - f.mouthW - 2, my + 1], [X(f, -0.5), cy + 20], [cx - hw * 0.7, cy + 6]];
    const pf = path(c, pts);
    shape(c, pf, bh, () => {
      c.fillStyle = A(T(bh, -0.5), 0.85); c.beginPath(); c.moveTo(cx - hw - 6, cy); c.lineTo(X(f, -0.3), cy); c.lineTo(X(f, -0.12), chinY + 10); c.lineTo(cx - hw - 6, chinY + 10); c.fill();
      const r = rng(hash(h + 'b')); c.lineWidth = 0.9;
      for (let i = 0; i < 170; i++) { const u = -1 + r() * 1.75, y = cy + 6 + r() * (chinY - cy + 6), x = X(f, u, 0.95); c.strokeStyle = r() < 0.5 ? A(T(bh, 0.4), 0.65) : A(T(bh, -0.45), 0.65); c.beginPath(); c.moveTo(x, y); c.lineTo(x + u * 1.2, y + 3 + r() * 3); c.stroke(); }
    }, 1.8);
    heavy(c, pf, 3.4, cx - hw * 0.25);
  }
  if (acc.includes('beard') || acc.includes('moustache')) {
    const mc = h === '#e8e4dc' ? '#d6d0c6' : bh;
    shape(c, path(c, [[mx - f.mouthW - 3.5, my + 2.6], [mx - 6, my - 6.5], [mx + 1, my - 5.6], [mx + f.mouthW * 0.6 + 3, my + 1.6], [mx + 2, my - 1.4], [mx - 5, my - 1]]), mc, () => {
      c.fillStyle = A(T(mc, -0.45), 0.8); c.fillRect(mx - f.mouthW - 6, my - 8, f.mouthW * 0.8, 12);
      c.strokeStyle = A(T(mc, -0.4), 0.8); c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 12; i++) { const x = mx - f.mouthW + i * 1.7; c.moveTo(x, my - 5); c.lineTo(x - 1.2, my + 1); } c.stroke();
    }, 1.5);
  }
}

/* ---- pelo ---- */
function skull(f, v = 0) {
  const { cx, cy, hw, crown } = f;
  return [[cx - hw * f.cs - 1 - v * 0.3, cy + 8], [cx - hw - 5 - v, cy - 14], [cx - hw - 6 - v, cy - 36 - v * 0.3], [cx - hw * 0.5 - v * 0.4, crown - 2 - v],
    [cx + hw * 0.2, crown - 3 - v], [cx + hw * 0.78 + v * 0.4, crown + 6 - v * 0.6], [cx + hw * 1.0 + v * 0.6, cy - 30], [X(f, 0.86) + v * 0.3, cy - 14]];
}
function hairline(f, lo = 0, fringe = false) {
  const { cx, cy, hw } = f;
  return fringe
    ? [[X(f, 0.86), cy - 14], [X(f, 0.62), cy - 20 + lo], [X(f, 0.3), cy - 12 + lo, 's'], [X(f, 0.12), cy - 22 + lo], [X(f, -0.1), cy - 9 + lo, 's'], [X(f, -0.3), cy - 20 + lo], [X(f, -0.52), cy - 10 + lo, 's'], [X(f, -0.72), cy - 22 + lo], [cx - hw * 0.72, cy - 6], [cx - hw * f.cs + 6, cy + 6]]
    : [[X(f, 0.86), cy - 14], [X(f, 0.6), cy - 32 + lo], [X(f, 0.18), cy - 37 + lo], [X(f, -0.36), cy - 34 + lo], [X(f, -0.7), cy - 24 + lo], [cx - hw * 0.72, cy - 10], [cx - hw * f.cs + 6, cy + 6]];
}
function hairRender(c, f, hair, pts, o, flow, streaks) {
  const { cx, cy, hw, crown } = f, pf = path(c, pts);
  const dk = MX(T(hair, -0.62), '#0a0608', 0.2), hl = T(hair, lum(hair) > 0.6 ? -0.15 : 0.45), mid = T(hair, lum(hair) > 0.6 ? -0.3 : -0.25);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  shape(c, pf, hair, () => {
    const r = rng(hash(hair + flow + pts.length));
    // masa en sombra (lado izquierdo y capa inferior)
    c.fillStyle = A(dk, 0.9); c.beginPath(); c.moveTo(x0 - 10, y0 - 10); c.lineTo(cx - hw * 0.2, y0 - 10); c.bezierCurveTo(cx - hw * 0.5, cy - 30, cx - hw * 0.45, cy, cx - hw * 0.55, y1 + 10); c.lineTo(x0 - 10, y1 + 10); c.fill();
    // mechones: hojas alargadas que siguen la dirección del pelo
    const lock = (sx, sy, ex, ey, w, col) => {
      const mx = (sx + ex) / 2 + (r() - 0.5) * 8, my = (sy + ey) / 2 + (r() - 0.5) * 6, nx = -(ey - sy), ny = ex - sx, d = Math.hypot(nx, ny) || 1;
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mx + nx / d * w, my + ny / d * w, ex, ey); c.quadraticCurveTo(mx - nx / d * w * 0.4, my - ny / d * w * 0.4, sx, sy); c.fillStyle = col; c.fill();
    };
    const N = o.detail ? 14 : 7;
    for (let i = 0; i < N; i++) {
      let sx, sy, ex, ey;
      if (flow === 'down') { sx = x0 + (x1 - x0) * (0.15 + 0.75 * r()); sy = y0 + 4 + r() * 12; ex = sx + (sx - cx) * 0.25 + (r() - 0.5) * 6; ey = sy + (y1 - y0) * (0.4 + r() * 0.5); }
      else { sx = cx - hw * 0.4 + r() * hw * 1.5; sy = cy - 34 - r() * 6; ex = sx - 14 - r() * 22; ey = y0 + 2 + r() * 10; }
      lock(sx, sy, ex, ey, 2 + r() * 3, i % 3 === 0 ? A(mid, 0.8) : A(hl, sx > cx ? 0.5 : 0.18));
    }
    // brillo en banda en el lado de la luz
    c.beginPath(); c.ellipse(cx + hw * 0.32, y0 + 13, hw * 0.62, 9, -0.25, Math.PI * 1.08, Math.PI * 1.92); c.lineWidth = 5; c.strokeStyle = A(hl, 0.5); c.stroke();
    // líneas de tinta del peinado
    const L2 = o.detail ? 16 : 6;
    for (let i = 0; i < L2; i++) {
      let sx, sy, ex, ey;
      if (flow === 'down') { sx = x0 + (x1 - x0) * r(); sy = y0 + r() * 10; ex = sx + (sx - cx) * 0.2; ey = sy + (y1 - y0) * (0.3 + r() * 0.6); }
      else { sx = cx - hw * 0.5 + r() * hw * 1.6; sy = cy - 36 + r() * 4; ex = sx - 16 - r() * 24; ey = y0 + 4 + r() * 12; }
      brush(c, [[sx, sy], [(sx + ex) / 2 + (r() - 0.5) * 5, (sy + ey) / 2 + (r() - 0.5) * 4], [ex, ey]], 1 + r() * 1.1, A(INK, 0.55 + r() * 0.3));
    }
    if (streaks) for (let i = 0; i < 14; i++) { const sx = x0 + (x1 - x0) * r(); brush(c, [[sx, y0 + r() * 10], [sx + 2, (y0 + y1) / 2], [sx + (sx - cx) * 0.15, y1 - r() * 20]], 1.3, 'rgba(216,212,202,.85)'); }
  }, 2.2);
  heavy(c, pf, 4, cx - hw * 0.3);
  return pf;
}
function hairBack(c, f, L, G, hair) {
  const { cx, cy, hw, crown } = f;
  const mk = G.marks;
  if (mk.includes('straw-hat') && !f.sprite) {
    // sombrero de paja colgado a la espalda, con su cordón
    c.save(); ellP(c, cx - 22, cy + 70, hw + 46, 26, -0.08); c.fillStyle = '#b8954e'; c.fill(); ink(c, 2.2);
    c.clip(); c.strokeStyle = 'rgba(80,52,18,.5)'; c.lineWidth = 0.9; for (let i = 0; i < 40; i++) { c.beginPath(); c.moveTo(cx - 100 + i * 5, cy + 30); c.lineTo(cx - 110 + i * 5, cy + 110); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(cx - 120, cy + 30, 70, 90); c.restore();
  }
  const mass = (pts, flow = 'down') => hairRender(c, f, hair, pts, { detail: f.detail }, flow);
  switch (L.hs) {
    case 'long': hairRender(c, f, hair, [[cx - hw - 6, crown + 8], [cx + hw * 0.4, crown - 4], [cx + hw + 6, cy - 20], [X(f, 0.9) + 6, cy + 40], [X(f, 0.8) + 4, cy + 104], [cx + 6, cy + 112], [cx - hw - 20, cy + 112], [cx - hw - 18, cy + 40]], { detail: f.detail }, 'down', G.marks.includes('streaks')); break;
    case 'bob': mass([[cx - hw - 6, crown + 8], [cx + hw * 0.4, crown - 4], [cx + hw + 6, cy - 20], [X(f, 0.88) + 5, cy + 28], [cx - hw * 0.2, cy + 46], [cx - hw - 12, cy + 38]]); break;
    case 'afro': mass([[cx - hw - 22, cy + 10], [cx - hw - 28, cy - 30], [cx - hw * 0.4, crown - 26], [cx + hw * 0.6, crown - 22], [cx + hw + 20, cy - 30], [cx + hw + 16, cy + 6]], 'back'); break;
    case 'bun': mass([[cx - hw - 6, crown + 2], [cx - hw * 0.9, crown - 18], [cx - hw * 0.2, crown - 20], [cx - hw * 0.1, crown + 2]], 'back'); break;
    case 'ponytail': mass([[cx - hw - 2, cy - 30], [cx - hw - 22, cy - 6], [cx - hw - 20, cy + 50], [cx - hw - 6, cy + 96], [cx - hw + 2, cy + 50], [cx - hw + 2, cy - 4]]); break;
    case 'scarf': {
      const sc = '#4e3f5a';
      shape(c, path(c, [[cx - hw - 12, cy - 30], [cx - hw * 0.4, crown - 10], [cx + hw * 0.6, crown - 6], [cx + hw + 10, cy - 24], [X(f, 0.9) + 8, cy + 30], [X(f, 0.4) + 10, f.chinY + 20], [f.bc + 30, f.nb + 30], [f.bc - 40, f.nb + 40], [cx - hw - 26, cy + 60]]), sc, () => {
        c.fillStyle = clothShadow(sc); c.fillRect(cx - hw - 40, crown - 20, hw + 20, 200);
        for (let i = 0; i < 7; i++) brush(c, [[cx - hw - 10 + i * 4, cy + 10 + i * 9], [cx + i * 2, cy + 40 + i * 7], [cx + hw + 10 - i * 2, cy + 16 + i * 9]], 1.4, A(INK, 0.45));
      }, 2.2);
      break;
    }
    case 'hood':
      shape(c, path(c, [[cx - hw - 16, cy + 60], [cx - hw - 20, cy - 30], [cx - hw * 0.3, crown - 18], [cx + hw * 0.7, crown - 12], [cx + hw + 16, cy - 20], [X(f, 0.9) + 14, cy + 50]]), '#26302a', () => { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(cx - hw - 30, crown - 30, hw + 10, 200); }, 2.2);
      break;
  }
}
function hairFront(c, f, L, G, hair, o) {
  const { cx, cy, hw, crown } = f, mk = G.marks;
  const mass = (v, lo, fringe, flow = 'back') => hairRender(c, f, hair, [...skull(f, v), ...hairline(f, lo, fringe)], o, flow);
  switch (L.hs) {
    case 'short': mass(4.5, 2); break;
    case 'bun': case 'ponytail': mass(2.4, 0); break;
    case 'messy': {
      const r = rng(51), sk = skull(f, 8).map(([x, y], i) => (i > 1 && i < 7 ? [x + (r() - 0.5) * 6, y - r() * 7, 's'] : [x, y]));
      const jag = []; for (let i = 0; i < sk.length - 1; i++) { jag.push(sk[i]); if (i > 0 && i < 7) jag.push([(sk[i][0] + sk[i + 1][0]) / 2 + (r() - 0.5) * 4, (sk[i][1] + sk[i + 1][1]) / 2 + 4, 's']); } jag.push(sk[sk.length - 1]);
      hairRender(c, f, hair, [...jag, ...hairline(f, 6, mk.includes('fringe') || true)], o, 'down');
      break;
    }
    case 'long': hairRender(c, f, hair, [...skull(f, 5), [X(f, 0.9) + 4, cy + 14], [X(f, 0.82) + 2, cy + 44], [X(f, 0.76), cy + 30], [X(f, 0.8), cy - 6], [X(f, 0.4), cy - 34], [X(f, -0.2), cy - 36], [X(f, -0.66), cy - 22], [cx - hw * 0.8, cy + 10], [cx - hw * f.cs - 2, cy + 40], [cx - hw - 8, cy + 30]], o, 'down', mk.includes('streaks')); break;
    case 'bob': hairRender(c, f, hair, [...skull(f, 6), [X(f, 0.92) + 6, cy + 24], [X(f, 0.8), cy + 22], [X(f, 0.82), cy - 8], [X(f, 0.5), cy - 28], [X(f, 0.0), cy - 32], [X(f, -0.5), cy - 26], [cx - hw * 0.76, cy], [cx - hw * f.cs - 1, cy + 30], [cx - hw - 10, cy + 24]], o, 'down'); break;
    case 'buzz': {
      const pts = [...skull(f, 1.4), ...hairline(f, 2)];
      c.save(); c.beginPath(); spl(c, pts); c.globalAlpha = 0.55; c.fillStyle = hair; c.fill(); c.globalAlpha = 1; c.clip();
      const r = rng(61); c.fillStyle = A(T(hair, -0.3), 0.8); for (let i = 0; i < 700; i++) c.fillRect(cx - hw - 8 + r() * (hw * 2 + 16), crown - 6 + r() * 70, 1, 1);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(cx - hw - 10, crown - 10, hw * 0.7, 90); c.restore();
      c.beginPath(); spl(c, pts); ink(c, 1.4, 0.75); break;
    }
    case 'bald': {
      hairRender(c, f, hair, [[cx - hw * f.cs - 1, cy + 8], [cx - hw - 5, cy - 14], [cx - hw - 4, cy - 28], [cx - hw + 4, cy - 26], [cx - hw * 0.78, cy - 8], [cx - hw * 0.76, cy + 6]], { detail: o.detail }, 'down');
      hairRender(c, f, hair, [[X(f, 0.98) + 1, cy - 26], [X(f, 0.94) + 1, cy - 8], [X(f, 0.84), cy - 10], [X(f, 0.86), cy - 24]], { detail: false }, 'down');
      soft(c, cx + hw * 0.3, crown + 12, 12, 6, '#fff4e0', 0.55); break;
    }
    case 'afro': {
      const pts = [[cx - hw - 22, cy + 6], [cx - hw - 26, cy - 34], [cx - hw * 0.4, crown - 24], [cx + hw * 0.6, crown - 20], [cx + hw + 18, cy - 32], [X(f, 0.88) + 4, cy - 12], [X(f, 0.5), cy - 30], [X(f, -0.3), cy - 32], [X(f, -0.7), cy - 18], [cx - hw * 0.8, cy + 6]];
      shape(c, path(c, pts), hair, () => {
        const r = rng(5); c.lineWidth = 1;
        for (let i = 0; i < 260; i++) { const x = cx - hw - 26 + r() * (hw * 2 + 50), y = crown - 26 + r() * 80; c.strokeStyle = x > cx ? A(T(hair, 0.35), 0.6) : A(T(hair, -0.5), 0.7); c.beginPath(); c.arc(x, y, 1.5 + r() * 2, r() * 6, r() * 6 + 3); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(cx - hw - 40, crown - 40, hw, 140);
      }, 2.2);
      break;
    }
    case 'cap': {
      mass(2.4, 4);
      const cc = '#3a3430', capPts = [[cx - hw - 7, cy - 22], [cx - hw - 6, cy - 44], [cx - hw * 0.4, crown - 6], [cx + hw * 0.5, crown - 5], [cx + hw + 4, cy - 34], [X(f, 0.88) + 2, cy - 22]];
      shape(c, path(c, capPts), cc, () => {
        c.fillStyle = A(T(cc, -0.5), 0.85); c.fillRect(cx - hw - 20, crown - 20, hw * 0.9, 60);
        soft(c, cx + hw * 0.4, crown + 10, 18, 9, T(cc, 0.5), 0.5);
        if (mk.includes('grease')) { c.fillStyle = 'rgba(8,6,2,.5)'; ellP(c, cx + 10, cy - 40, 10, 5, 0.3); c.fill(); ellP(c, cx - 14, cy - 32, 6, 3); c.fill(); ellP(c, cx + 22, cy - 28, 4, 2); c.fill(); }
        brush(c, [[cx + 2, crown - 4], [cx + 1, cy - 34], [cx + 2, cy - 22]], 1, A(INK, 0.5));
      }, 2.2);
      // visera hacia donde mira, con sombra sobre la frente
      c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.moveTo(cx - hw, cy - 22); c.lineTo(X(f, 0.9) + 2, cy - 22); c.quadraticCurveTo(X(f, 0.5), cy - 8, X(f, -0.5), cy - 12); c.closePath(); c.fill();
      shape(c, path(c, [[X(f, -0.3), cy - 24, 's'], [X(f, 0.6) + 14, cy - 26], [X(f, 0.9) + 22, cy - 18], [X(f, 0.6) + 10, cy - 15], [X(f, -0.2), cy - 19]]), T(cc, -0.15), null, 2);
      break;
    }
    case 'beanie': {
      mass(2.4, 6);
      const bc2 = '#3d4a3a', bp = [[cx - hw - 7, cy - 18], [cx - hw - 7, cy - 48], [cx - hw * 0.4, crown - 16], [cx + hw * 0.5, crown - 14], [cx + hw + 5, cy - 40], [X(f, 0.88) + 3, cy - 20]];
      shape(c, path(c, bp), bc2, () => {
        c.save(); c.globalAlpha = 1; c.fillStyle = c.createPattern(fabric('knit'), 'repeat'); c.fillRect(cx - hw - 20, crown - 30, hw * 2 + 40, 80); c.restore();
        c.fillStyle = A(T(bc2, -0.5), 0.8); c.fillRect(cx - hw - 20, crown - 30, hw * 0.9, 80);
      }, 2.2);
      shape(c, path(c, [[cx - hw - 8, cy - 32, 's'], [cx + hw * 0.2, cy - 38], [X(f, 0.9) + 4, cy - 34, 's'], [X(f, 0.9) + 4, cy - 20, 's'], [cx + hw * 0.2, cy - 24], [cx - hw - 8, cy - 18, 's']]), T(bc2, -0.1), () => { c.fillStyle = c.createPattern(fabric('knit'), 'repeat'); c.fillRect(cx - hw - 20, cy - 40, hw * 2 + 40, 30); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(cx - hw - 20, cy - 40, hw * 0.9, 30); }, 2);
      break;
    }
    case 'helmet': {
      mass(2.4, 4);
      const hc = '#c9a43a';
      shape(c, path(c, [[cx - hw - 9, cy - 24], [cx - hw - 8, cy - 50], [cx - hw * 0.3, crown - 18], [cx + hw * 0.6, crown - 14], [cx + hw + 6, cy - 42], [X(f, 0.9) + 6, cy - 24]]), hc, () => {
        c.fillStyle = A(T(hc, -0.45), 0.85); c.fillRect(cx - hw - 20, crown - 30, hw, 80); soft(c, cx + hw * 0.3, crown, 16, 8, '#fff6d0', 0.6);
        c.fillStyle = 'rgba(40,30,10,.35)'; ellP(c, cx - 4, cy - 46, 8, 4); c.fill();
      }, 2.2);
      shape(c, () => { c.beginPath(); c.ellipse(cx + 4, cy - 24, hw + 16, 5, -0.04, 0, Math.PI * 2); }, T(hc, -0.2), null, 2);
      c.beginPath(); c.roundRect(X(f, 0.4) - 7, cy - 54, 16, 13, 3); c.fillStyle = '#3a3630'; c.fill(); ink(c, 1.6);
      ellP(c, X(f, 0.4) + 1, cy - 47.5, 5, 4.4); c.fillStyle = '#fff1b0'; c.fill(); ink(c, 1);
      soft(c, X(f, 0.4) + 1, cy - 47, 26, 26, '#fff0aa', 0.5);
      break;
    }
    case 'scarf': {
      const sc = '#4e3f5a';
      shape(c, path(c, [[cx - hw - 10, cy + 40], [cx - hw - 12, cy - 30], [cx - hw * 0.3, crown - 12], [cx + hw * 0.6, crown - 8], [cx + hw + 8, cy - 26], [X(f, 0.92) + 6, cy + 20], [X(f, 0.6), f.chinY + 10], [X(f, 0.66) - 2, cy + 18], [X(f, 0.7), cy - 18], [X(f, 0.2), cy - 34], [X(f, -0.5), cy - 30], [cx - hw * 0.8, cy + 2], [cx - hw * 0.84, cy + 30]]), sc, () => {
        c.fillStyle = clothShadow(sc); c.fillRect(cx - hw - 30, crown - 20, hw + 10, 200);
        for (let i = 0; i < 5; i++) brush(c, [[cx - hw + i * 3, cy - 44 + i * 5], [cx + 4, cy - 56 + i * 4], [cx + hw - i * 3, cy - 44 + i * 5]], 1.3, A(T(sc, 0.4), 0.6));
      }, 2.2);
      break;
    }
    case 'hood':
      shape(c, path(c, [[cx - hw - 14, cy + 50], [cx - hw - 16, cy - 30], [cx - hw * 0.3, crown - 14], [cx + hw * 0.7, crown - 8], [cx + hw + 12, cy - 22], [X(f, 0.9) + 10, cy + 40], [X(f, 0.7) + 2, cy + 30], [X(f, 0.6), cy - 24], [X(f, 0), cy - 34], [X(f, -0.6), cy - 20], [cx - hw * 0.84, cy + 40]]), '#26302a', () => { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(cx - hw - 30, crown - 30, hw + 10, 200); }, 2.2);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.moveTo(X(f, -0.7), cy - 20); c.quadraticCurveTo(X(f, 0), cy - 36, X(f, 0.7), cy - 22); c.lineTo(X(f, 0.7), cy - 6); c.quadraticCurveTo(X(f, 0), cy - 18, X(f, -0.7), cy - 4); c.fill();
      break;
  }
}
function headGear(c, f, L, G) {
  const acc = L.acc || [], { cx, cy, hw } = f, y = f.eyeY;
  if (acc.includes('glasses')) {
    const xN = X(f, -0.42), xF = X(f, 0.42), wN = 10, wF = 6.6;
    c.beginPath(); c.roundRect(xN - wN, y - 7, wN * 2, 13.5, 4.5); c.fillStyle = 'rgba(200,225,235,.12)'; c.fill(); ink(c, 2.2);
    c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(xN + 2, y - 9); c.lineTo(xN - 6, y + 3); c.moveTo(xN + 7, y - 8); c.lineTo(xN - 1, y + 4); c.stroke(); c.restore();
    c.beginPath(); c.roundRect(xF - wF, y - 7, wF * 2, 13.5, 4); c.fillStyle = 'rgba(200,225,235,.14)'; c.fill(); ink(c, 2);
    c.beginPath(); c.moveTo(xN + wN, y - 2); c.quadraticCurveTo((xN + xF) / 2 + 2, y - 5, xF - wF, y - 2); ink(c, 2);
    c.beginPath(); c.moveTo(xN - wN, y - 3); c.lineTo(cx - hw * f.cs + 6, y - 2); ink(c, 2.2);
    if (G.marks.includes('tape-glasses')) { c.save(); c.translate((xN + wN + xF - wF) / 2, y - 3.5); c.rotate(0.25); c.fillStyle = '#ece6d6'; c.fillRect(-4.5, -4, 9, 8); c.strokeStyle = 'rgba(18,13,10,.6)'; c.lineWidth = 0.9; c.strokeRect(-4.5, -4, 9, 8); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(-4.5, 1, 9, 3); c.restore(); }
  }
  if (acc.includes('bandage')) {
    shape(c, path(c, [[cx - hw - 5, cy - 34], [cx + 4, cy - 42], [X(f, 0.9) + 4, cy - 30], [X(f, 0.9) + 4, cy - 20], [cx + 4, cy - 31], [cx - hw - 4, cy - 23]]), '#e6e0d2', () => {
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(cx - hw - 10, cy - 50, hw * 0.8, 40);
      c.fillStyle = 'rgba(150,30,25,.75)'; ellP(c, X(f, 0.5), cy - 31, 5, 3); c.fill();
      c.strokeStyle = 'rgba(18,13,10,.3)'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(cx - hw + i * 12, cy - 36); c.lineTo(cx - hw + 6 + i * 12, cy - 26); } c.stroke();
    }, 1.8);
  }
  if (acc.includes('headset')) {
    c.beginPath(); c.ellipse(cx - 4, cy - 14, hw + 6, hw + 18, -0.15, Math.PI * 1.02, Math.PI * 1.95); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#3a3a3a'; c.stroke();
    const ex = cx - hw * f.cs + 2;
    c.beginPath(); c.roundRect(ex - 9, cy - 10, 16, 26, 6); c.fillStyle = '#262626'; c.fill(); ink(c, 2.2); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(ex + 1, cy - 6, 3, 18);
    c.beginPath(); c.moveTo(ex - 2, cy + 12); c.quadraticCurveTo(ex + 4, cy + 34, X(f, -0.1, 1), cy + 34); ink(c, 3.6); c.strokeStyle = '#3a3a3a'; c.lineWidth = 1.8; c.stroke();
    ellP(c, X(f, -0.1, 1), cy + 34, 3.4, 2.8); c.fillStyle = '#222'; c.fill(); ink(c, 1);
  }
}

/* ---- perro ---- */
function dogBust(c, o) {
  bg(c, o, null);
  const cx = 100, cy = 120, col = '#2a2420', mz = '#5a4634';
  c.beginPath(); c.moveTo(30, 250); c.bezierCurveTo(40, 190, 70, 170, 100, 168); c.bezierCurveTo(130, 170, 160, 190, 170, 250); c.closePath(); c.fillStyle = col; c.fill(); ink(c, 2.4);
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 22, cy - 40); c.lineTo(cx + s * 40, cy - 84); c.lineTo(cx + s * 46, cy - 30); c.closePath(); c.fillStyle = col; c.fill(); ink(c, 2.2); c.beginPath(); c.moveTo(cx + s * 30, cy - 40); c.lineTo(cx + s * 39, cy - 70); c.lineTo(cx + s * 41, cy - 38); c.fillStyle = '#5a3c2c'; c.fill(); }
  ellP(c, cx, cy - 18, 44, 40); c.fillStyle = col; c.fill(); ink(c, 2.4);
  c.save(); ellP(c, cx, cy - 18, 44, 40); c.clip(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(cx - 50, cy - 60, 30, 90);
  const r = rng(3); for (let i = 0; i < 40; i++) { const x = cx - 40 + r() * 80, y = cy - 50 + r() * 50; brush(c, [[x, y], [x + 2, y + 8], [x + 1, y + 16]], 1.2, '#4a3e34'); } c.restore();
  c.beginPath(); c.moveTo(cx - 22, cy - 4); c.bezierCurveTo(cx - 26, cy + 34, cx + 26, cy + 34, cx + 22, cy - 4); c.bezierCurveTo(cx + 12, cy - 16, cx - 12, cy - 16, cx - 22, cy - 4); c.fillStyle = mz; c.fill(); ink(c, 2);
  ellP(c, cx, cy + 4, 11, 7.5); c.fillStyle = '#121010'; c.fill(); ink(c, 1.4); ellP(c, cx + 3, cy + 1.5, 3.5, 2); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
  c.beginPath(); c.moveTo(cx, cy + 11); c.lineTo(cx, cy + 18); c.moveTo(cx - 12, cy + 20); c.quadraticCurveTo(cx, cy + 26, cx + 12, cy + 20); ink(c, 1.6);
  for (const s of [-1, 1]) { ellP(c, cx + s * 17, cy - 28, 6, 5); c.fillStyle = '#b07a2a'; c.fill(); ink(c, 1.6); ellP(c, cx + s * 17, cy - 28, 2.8, 3.2); c.fillStyle = '#0a0806'; c.fill(); ellP(c, cx + s * 17 + 1.5, cy - 30, 1.1, 1.1); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(cx + s * 9, cy - 37); c.lineTo(cx + s * 24, cy - 36); ink(c, 1.4, 0.8); }
}

function finish(c, o) {
  // Acabado de novela gráfica: luz cálida focal, viñeta más profunda y grano impreso.
  // Se mantiene procedural para no introducir imágenes ni dependencias externas.
  const lg = c.createRadialGradient(154, 54, 8, 100, 132, 196);
  lg.addColorStop(0, 'rgba(255,211,158,.10)');
  lg.addColorStop(.42, 'rgba(190,145,91,.035)');
  lg.addColorStop(1, 'rgba(0,0,0,.64)');
  c.fillStyle = lg; c.fillRect(-60, -60, 320, 380);
  // Sutil trama de impresión en las sombras; no debe competir con el rostro.
  c.save(); c.globalAlpha = 0.22; c.globalCompositeOperation = 'multiply';
  c.fillStyle = c.createPattern(texture(), 'repeat'); c.fillRect(-60, -60, 320, 380); c.restore();
  // Rebote frío en el borde izquierdo para separar la silueta del hormigón.
  const rim = c.createLinearGradient(-35, 0, 72, 0);
  rim.addColorStop(0, 'rgba(111,151,165,.13)'); rim.addColorStop(1, 'rgba(111,151,165,0)');
  c.fillStyle = rim; c.fillRect(-60, -60, 150, 380);
  if (o.hurt) { c.fillStyle = 'rgba(160,20,20,.16)'; c.fillRect(-60, -60, 320, 380); }
}

const garbOf = (id, L) => {
  const G = Object.assign({ marks: [] }, (BK.GARB || {})[id] || { top: (L.acc || []).includes('hoodie') ? 'hoodie' : L.coat ? 'jacket' : 'tee' });
  G.marks = G.marks || []; return G;
};
BK.garbOf = garbOf;
function drawBust(c, o) {
  const d = BK.PERSON ? BK.PERSON[o.id] : null;
  if (o.dog || (d && d.id === 'tizon')) { dogBust(c, o); finish(c, o); return; }
  const L = o.look || (d && d.look) || {};
  const G = garbOf(o.id, L);
  const dd = d || { id: o.id || 'x', gender: '', age: 30 };
  const f = spec(dd, L, G); f.detail = o.detail;
  const sk = norm(L.skin || '#c8a080'), hair = norm(L.hair || '#2a2a2a');
  const longish = ['long', 'bob', 'scarf', 'hood'].includes(L.hs);
  bg(c, o, f);
  hairBack(c, f, L, G, hair);
  neck(c, f, sk);
  SOFT = f.v2 ? 2.2 : 0; torso(c, f, L, G, sk); SOFT = 0;
  if (!longish) { face(c, f, L, G, sk, o); beard(c, f, L); hairFront(c, f, L, G, hair, o); ear(c, f, sk); }
  else { ear(c, f, sk); face(c, f, L, G, sk, o); beard(c, f, L); hairFront(c, f, L, G, hair, o); }
  headGear(c, f, L, G);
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
  // encuadre: busto en retratos verticales; cara y hombros en miniaturas casi cuadradas
  const sq = W / H > 0.86;
  const v2 = V2(id) && !o.dog && id !== 'tizon';
  if (sq) { const k = Math.min(W / 128, H / 140) * r * (v2 ? 1.12 : 1); c.setTransform(k, 0, 0, k, W * r / 2 - (v2 ? 102 : 100) * k, H * r / 2 - (v2 ? 106 : 112) * k); }
  else if (v2) { const k = Math.max(W / 176, H / 250) * r * 1.22; c.setTransform(k, 0, 0, k, W * r / 2 - 104 * k, H * r * 0.5 - 134 * k); }
  else { const k = Math.max(W / 176, H / 250) * r; c.setTransform(k, 0, 0, k, W * r / 2 - 100 * k, H * r - 250 * k); }
  INKK = v2 ? 0.6 : 1;
  drawBust(c, Object.assign({}, o, { id, look, detail: W * r > 110 }));
  INKK = 1;
  if (v2) grade(c, cv.width, cv.height);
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
/* gradación de color del estilo v0.15: desatura, contrasta y separa en tono
   (sombras frías verdosas, luces ámbar), como una novela gráfica impresa */
function grade(c, w, h) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  const img = c.getImageData(0, 0, w, h), px = img.data; let sd = 12345;
  for (let i = 0; i < px.length; i += 4) {
    sd = (sd * 1103515245 + 12345) & 0x7fffffff; const n = ((sd >> 16) & 15) - 7.5;
    let r = px[i] + n, g = px[i + 1] + n, b = px[i + 2] + n;
    const l = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    r = r + (l * 255 - r) * 0.32; g = g + (l * 255 - g) * 0.32; b = b + (l * 255 - b) * 0.32;
    const s = (v) => { v /= 255; v = v < 0.5 ? 0.5 * Math.pow(2 * v, 1.32) : 1 - 0.5 * Math.pow(2 * (1 - v), 1.12); return v * 255; };
    r = s(r); g = s(g); b = s(b);
    const sh = Math.max(0, 1 - l * 2), hl = Math.max(0, l * 2 - 1);
    px[i] = r - 10 * sh + 16 * hl; px[i + 1] = g + 3 * sh + 6 * hl; px[i + 2] = b + 8 * sh - 14 * hl;
  }
  c.putImageData(img, 0, 0);
}
BK.moodOf = (p) => {
  if (!p) return 'neutral';
  const n = p.needs || {};
  if (n.salud < 40) return 'hurt';
  /* emoción del momento, decidida por la vida diaria (sim-life.js): alegría, enojo, miedo, tristeza */
  const em = p.emo && p.emo.until > ((BK.S && BK.S.time) || 0) ? p.emo.k : null;
  if (em) return { joy: 'happy', anger: 'angry', fear: 'afraid', sad: 'sad', tired: 'tired' }[em] || 'neutral';
  if (p.grief > ((BK.S && BK.S.time) || 0)) return 'sad';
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

/* cabeza del retrato como sprite para las figuras del mundo: misma cara, pelo y accesorios */
const heads = new Map();
const SIZES = [12, 16, 22, 30, 40, 54, 72, 96];
function headSprite(id, L, o, px) {
  const size = SIZES.find((v) => v >= px) || 96;
  const key = [id, L.skin, L.hair, L.hs, o.mood || '', o.blink ? 1 : 0, o.zombie ? 1 : 0, size].join('|');
  let e = heads.get(key); if (e) return e;
  const d = (BK.PERSON && BK.PERSON[id]) || { id: id || 'x', gender: o.gender || '', age: o.age == null ? 30 : o.age };
  const G = garbOf(id, L), f = spec(d, L, G); f.detail = size >= 54; f.sprite = true;
  const k = size / (f.chinY - f.crown);
  const x0 = f.cx - f.hw - 36, x1 = f.cx + f.hw + 44, y0 = f.crown - 34, y1 = f.cy + 122;
  const cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * k); cv.height = Math.ceil((y1 - y0) * k);
  const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  INKK = Math.max(1, 0.95 / (2.4 * k));
  const sk = norm(L.skin || '#c8a080'), hair = norm(L.hair || '#2a2a2a'), oo = Object.assign({ id, detail: f.detail }, o);
  const longish = ['long', 'bob', 'scarf', 'hood'].includes(L.hs);
  hairBack(c, f, L, G, hair);
  if (!longish) { face(c, f, L, G, sk, oo); beard(c, f, L); hairFront(c, f, L, G, hair, oo); ear(c, f, sk); }
  else { ear(c, f, sk); face(c, f, L, G, sk, oo); beard(c, f, L); hairFront(c, f, L, G, hair, oo); }
  headGear(c, f, L, G);
  if (o.zombie) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(60,90,40,.28)'; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.globalCompositeOperation = 'source-over'; for (const u of [-0.42, 0.42]) { soft(c, X(f, u), f.eyeY, 6, 4, '#e6f08a', 0.9); } }
  INKK = 1;
  // ancla: bajo la mandíbula, donde nace el cuello
  e = { cv, ax: (f.cx - f.hw * 0.3 - x0) * k, ay: (f.chinY - 6 - y0) * k, size };
  if (heads.size > 600) heads.clear();
  heads.set(key, e); return e;
}

/* utilidades compartidas con art-figure.js */
BK.ART = { headSprite, INK, T, MX, A, norm, lum, hash, rng, ink, ellP, spl, shape, brush, soft, skinShadow, skinDeep, skinLight, clothShadow, RIM, fabric };
})();
