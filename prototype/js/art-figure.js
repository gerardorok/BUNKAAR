/* BUNKAAR — arte v0.5: figuras de los supervivientes dentro del búnker.
   Misma estética que los retratos: tinta de grosor variable, sombreado en dos tonos y luz de contorno.
   La cabeza es el propio retrato (vista 3/4) renderizado en pequeño, así que cara, pelo, barba,
   lentes y tocados coinciden con la ficha. Cuerpo articulado (cinemática inversa en piernas) con
   ropa por prenda (BK.GARB) y animaciones: de pie, caminar, correr, trabajar (según la sala),
   sentarse, tumbarse, conversar y trepar por la escalera de mano.
   Sustituye BK.drawPerson y BK.drawZombie de art.js con la misma firma. */
(() => {
const BK = window.BK, AR = BK.ART;
const { INK, T, MX, A, norm, hash, ellP, skinShadow, clothShadow } = AR;
const LW = 0.7; // tinta (unidades del mundo)

/* ---------- geometría ---------- */
/* segmento de miembro: cápsula afilada con abultamiento delantero/trasero (músculo, tela) */
function segPath(c, a, b, wa, wb, front = 0, back = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, wm = (wa + wb) / 2, th = Math.atan2(ny, nx);
  c.beginPath();
  c.moveTo(a[0] + nx * wa / 2, a[1] + ny * wa / 2);
  c.quadraticCurveTo(mx + nx * (wm / 2 + back), my + ny * (wm / 2 + back), b[0] + nx * wb / 2, b[1] + ny * wb / 2);
  c.arc(b[0], b[1], wb / 2, th, th - Math.PI, true);
  c.quadraticCurveTo(mx - nx * (wm / 2 + front), my - ny * (wm / 2 + front), a[0] - nx * wa / 2, a[1] - ny * wa / 2);
  c.arc(a[0], a[1], wa / 2, th + Math.PI, th, true);
  c.closePath();
}
function band(c, a, b, wa, wb, n0, n1, col) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  c.beginPath(); c.moveTo(a[0] + nx * wa * n0, a[1] + ny * wa * n0); c.lineTo(a[0] + nx * wa * n1, a[1] + ny * wa * n1); c.lineTo(b[0] + nx * wb * n1, b[1] + ny * wb * n1); c.lineTo(b[0] + nx * wb * n0, b[1] + ny * wb * n0); c.closePath();
  c.fillStyle = col; c.fill();
}
const shCache = new Map(), hlCache = new Map();
const shOf = (col) => { let v = shCache.get(col); if (!v) { v = clothShadow(col); shCache.set(col, v); } return v; };
const hlOf = (col) => { let v = hlCache.get(col); if (!v) { v = A(T(col, 0.35), 0.5); hlCache.set(col, v); } return v; };
function seg(c, a, b, wa, wb, col, o = {}) {
  segPath(c, a, b, wa, wb, o.front || 0, o.back || 0);
  c.fillStyle = col; c.fill();
  if (!o.flat) { band(c, a, b, wa, wb, 0.04, 0.47 + (o.back || 0) * 0.15, o.sh || shOf(col)); band(c, a, b, wa, wb, -0.36, -0.22, hlOf(col)); }
  segPath(c, a, b, wa, wb, o.front || 0, o.back || 0);
  c.lineWidth = LW; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
}
const lerp = (a, b, t) => a + (b - a) * t;
function ik(h, f, l1, l2) {
  let dx = f[0] - h[0], dy = f[1] - h[1], d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.05; if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const base = Math.atan2(dy, dx), a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [[h[0] + Math.cos(base - a) * l1, h[1] + Math.sin(base - a) * l1], [h[0] + dx, h[1] + dy]];
}
const fk = (s, len, ang) => [s[0] + Math.sin(ang) * len, s[1] + Math.cos(ang) * len];

/* ---------- estilo de trabajo según la sala (solo visual) ---------- */
BK.WORKSTYLE = {
  mando: 'console', comunicaciones: 'console', investigacion: 'console', laboratorio: 'console', entrada: 'guard',
  generador: 'tool', planta: 'tool', taller: 'tool', pozo: 'tool', purificacion: 'tool', ventilacion: 'tool', baterias: 'tool', esclusa: 'tool',
  cocina: 'cook', comedor: 'cook', invernadero: 'plant', almacen_s: 'carry', almacen_g: 'carry', enfermeria: 'med',
  gimnasio: 'train', armeria: 'guard', defensa: 'guard', biblioteca: 'read', reuniones: 'talk'
};
const IDLES = ['relaxed', 'crossed', 'pockets', 'hips', 'relaxed'];

/* ---------- pose ----------
   Cada animación usa una sola frecuencia base (FREQ) y armónicos enteros, para poder cuantizar la fase
   en N fotogramas y guardarlos en caché. */
const TAU = Math.PI * 2;
function animOf(o) {
  const p = o.pose || 'stand';
  if (o.zombie) return o.zrun ? [0.95, 12] : [0.55, 12];
  if (p === 'walk') return [1, 14];
  if (p === 'run') return [0.62, 12];
  if (p === 'climb') return [1.4, 12];
  if (p === 'sit') return [o.work === 'eat' ? 0.9 : 0.35, 10];
  if (p === 'stand' && o.work === 'eat') return [0.9, 10];
  if (p === 'lie') return [0.5, 8];
  if (p === 'talk') return [o.emo === 'anger' ? 0.8 : 0.45, 16];
  if (p === 'cheer') return [1.6, 10];
  if (p === 'comfort') return [0.3, 8];
  if (p === 'work') return ({ console: [5, 6], cook: [2, 10], plant: [1, 10], carry: [0.7, 12], med: [1.2, 8], train: [2.2, 8], guard: [0.3, 8], read: [0.5, 6], talk: [0.45, 16] })[o.work] || [1.6, 10];
  return [0.25, 10];
}
/* lenguaje corporal: la emoción del momento modifica cualquier postura */
function pose(o, ph, B) {
  const R = poseBase(o, ph, B), e = o.emo, p = o.pose || 'stand';
  if (!e || o.zombie || p === 'lie' || p === 'climb' || p === 'cheer') return R;
  const q = ph * animOf(o)[0], walk = p === 'walk' || p === 'run', still = p === 'stand' || p === 'sit';
  if (e === 'sad') { R.lean += 0.06; R.tilt += 0.3; if (still) R.arms = p === 'sit' ? [[0.55, 1.25], [0.5, 1.3]] : [[0.02, 0.1], [0.06, 0.12]]; R.breathe *= 0.6; }
  else if (e === 'tired') { R.lean += 0.09; R.tilt += 0.2; R.hip[1] += walk ? 0.6 : 1.1; if (still && p === 'stand') R.arms = [[0.0, 0.08], [0.04, 0.1]]; R.breathe *= 1.8; }
  else if (e === 'fear') { R.lean += 0.06; R.tilt += 0.16; R.hip[0] += Math.sin(q * 9) * 0.35; if (still) R.arms = p === 'sit' ? [[0.9, 2.2], [0.8, 2.25]] : [[0.36, 2.3], [0.26, 2.35]]; R.hip[1] += 0.8; }
  else if (e === 'anger') { R.lean += 0.05; R.tilt -= 0.06; if (p === 'stand') R.arms = [[-0.32, 1.6], [-0.2, 1.5]]; if (p === 'talk') { const g = Math.max(0, Math.sin(2 * q)); R.arms = [[0.55 + g * 0.9, 0.7 + g * 0.6], [0.3, 1.4]]; } }
  else if (e === 'joy') { R.tilt -= 0.07; R.lean -= 0.02; R.hip[1] -= Math.max(0, Math.sin(2 * q)) * (walk ? 0.8 : 0.4); }
  return R;
}
function poseBase(o, ph, B) {
  const p = o.pose || 'stand', walkLike = p === 'walk' || p === 'run' || o.zombie, q = ph * animOf(o)[0];
  const R = { lean: 0, hip: [0, -B.legH], tilt: 0, feet: [[2.6, 0], [-2.2, 0]], lift: [0, 0], arms: [[-0.06, 0.18], [0.08, 0.2]], breathe: Math.sin(q) * 0.012, prop: null };
  const legL = B.legH, sn = Math.sin, cs = Math.cos;
  if (walkLike) {
    const run = p === 'run' && (!o.zombie || o.zrun), z = !!o.zombie;
    const S = run ? 12 : z ? 6.5 : 8.6, H = run ? 7 : z ? 1.4 : 3.2;
    R.breathe = 0;
    for (let i = 0; i < 2; i++) {
      const phi = q + (i ? Math.PI : 0);
      let x = S * cs(phi), lift = Math.max(0, -sn(phi)) * H;
      if (run) { const u = ((phi % TAU) + TAU) % TAU; if (u < 0.85 * Math.PI) { x = S * (1 - 2 * u / (0.85 * Math.PI)); lift = 0; } else { const v = (u - 0.85 * Math.PI) / (1.15 * Math.PI); x = -S + 2 * S * (0.5 - 0.5 * cs(v * Math.PI)); lift = sn(v * Math.PI) * H; } }
      R.feet[i] = [x + (i ? -0.8 : 0.8), -lift]; R.lift[i] = lift;
    }
    const dip = run ? 2.2 + Math.abs(sn(q)) * 1.6 : z ? 1.6 + Math.abs(cs(q)) : 0.4 + cs(q) * cs(q) * 1.5;
    R.hip = [run ? 1.5 : 0.4, -legL + dip];
    R.lean = run ? 0.24 : z ? 0.16 : 0.05;
    if (z) { R.arms = [[1.25 + sn(q) * 0.08, 0.15], [1.1 - sn(q) * 0.08, 0.2]]; R.tilt = 0.32; }
    else if (run) { R.arms = [[-0.9 * cs(q), 1.6], [0.9 * cs(q), 1.6]]; R.tilt = -0.06; }
    else { R.arms = [[-0.42 * cs(q), 0.22 + Math.max(0, -cs(q)) * 0.3], [0.42 * cs(q), 0.22 + Math.max(0, cs(q)) * 0.3]]; R.tilt = 0.03; }
    // cojera (Ramiro cojea de la pierna derecha: es la cercana cuando mira a la derecha)
    if (o.limp && !run) { const bad = o.dir > 0 ? 0 : 1, st = cs(q + (bad ? Math.PI : 0)); R.hip[1] += Math.max(0, st) * 1.4; R.lean += Math.max(0, st) * 0.05; R.feet[bad][1] *= 0.5; }
    return R;
  }
  if (p === 'climb') {
    R.hip = [0, -legL - 2];
    R.feet = [[2.2, -Math.max(0, sn(q)) * 7 - 1], [-2.2, -Math.max(0, sn(q + Math.PI)) * 7 - 1]];
    R.arms = [[Math.PI - 0.25 + sn(q + Math.PI) * 0.18, 0.5], [Math.PI + 0.25 + sn(q) * 0.18, 0.5]];
    return R;
  }
  if (p === 'sit') {
    R.hip = [-1, -15.5]; R.feet = [[9.5, 0], [7.5, 0]]; R.lean = -0.04;
    if (o.work === 'eat') { const eat = Math.max(0, sn(q)); R.arms = [[0.85 + eat * 0.15, 0.75 + eat * 0.7], [0.8, 0.8]]; R.tilt = 0.08 + eat * 0.05; }
    else { R.arms = [[0.62, 1.0], [0.55, 1.05]]; R.tilt = 0.04 + sn(q) * 0.03; R.lean = -0.08 + sn(q) * 0.01; }
    return R;
  }
  if (p === 'cheer') {
    const k = Math.max(0, sn(q));
    R.hip = [0, -legL - k * 2.6]; R.feet = [[2.4, -k * 2.6], [-2, -k * 2.6]];
    R.arms = [[2.75 + sn(q) * 0.15, 0.35], [2.55 - sn(q) * 0.15, 0.4]]; R.tilt = -0.12; R.lean = -0.03;
    return R;
  }
  if (p === 'comfort') {
    R.lean = 0.06; R.tilt = 0.12 + sn(q) * 0.03; R.arms = [[1.35 + sn(q) * 0.05, 0.25], [0.1, 0.25]];
    return R;
  }
  if (p === 'lie') { R.hip = [0, -legL]; R.feet = [[1.4, 0], [-1, 0]]; R.arms = [[0.05, 0.12], [0.1, 0.12]]; R.breathe = sn(q) * 0.025; return R; }
  if (p === 'talk' || (p === 'work' && o.work === 'talk')) {
    const g = Math.max(0, sn(2 * q));
    R.arms = [[0.35 + g * 0.55, 0.9 + sn(3 * q) * 0.35], [0.12, 0.35]]; R.tilt = sn(4 * q) * 0.05; R.lean = 0.03;
    return R;
  }
  if (p === 'work') {
    switch (o.work) {
      case 'console': R.lean = 0.1; R.tilt = 0.12; R.arms = [[0.5 + sn(q) * 0.05, 1.15], [0.42 + sn(q + 2) * 0.05, 1.2]]; break;
      case 'cook': R.lean = 0.1; R.tilt = 0.14; R.arms = [[0.75 + sn(q) * 0.16, 0.9 + cs(q) * 0.25], [0.55, 1.3]]; R.prop = 'ladle'; break;
      case 'plant': R.hip = [-1.5, -legL + 11]; R.feet = [[5.5, 0], [-3.5, 0]]; R.lean = 0.42; R.tilt = 0.18; R.arms = [[0.55 + sn(q) * 0.2, 0.25], [0.35, 0.9]]; break;
      case 'carry': { const k = (sn(q) + 1) / 2; R.hip = [-0.5, -legL + 8 * k]; R.feet = [[4.2, 0], [-3.2, 0]]; R.lean = 0.12 + 0.3 * k; R.arms = [[0.6 + 0.2 * k, 0.9], [0.55 + 0.2 * k, 1]]; R.prop = 'crate'; break; }
      case 'med': R.lean = 0.32; R.tilt = 0.2; R.arms = [[0.75 + sn(q) * 0.12, 0.35], [0.65, 0.5]]; break;
      case 'train': { const k = sn(q); R.feet = [[4.5, 0], [-4, 0]]; R.hip = [0, -legL + 1.5]; R.arms = [[1.45, k > 0 ? 0.15 : 1.9], [1.3, k > 0 ? 1.9 : 0.3]]; R.lean = 0.08; break; }
      case 'guard': R.arms = [[0.62, 1.5], [0.85, 1.05]]; R.tilt = sn(q) * 0.08; R.prop = 'rifle'; break;
      case 'read': R.arms = [[0.55, 1.45], [0.5, 1.5]]; R.tilt = 0.28; R.prop = 'book'; break;
      default: { const k = Math.max(0, sn(q)); R.feet = [[4, 0], [-3, 0]]; R.hip = [0, -legL + 1.2]; R.lean = 0.22; R.tilt = 0.15; R.arms = [[0.55 + k * 1.1, 0.8 - k * 0.4], [0.75, 0.5]]; R.prop = 'wrench'; }
    }
    return R;
  }
  // de pie: variante de reposo propia de cada persona, respiración y balanceo lentos
  const v = IDLES[hash(o.id || 'x') % IDLES.length];
  R.hip = [sn(q) * 0.7, -legL]; R.tilt = sn(q + 1.3) * 0.05; R.breathe = sn(2 * q) * 0.012;
  if (o.work === 'eat') { const k = Math.max(0, sn(q)); R.arms = [[0.7 + k * 0.25, 1.2 + k * 0.75], [0.6, 1.35]]; R.tilt = 0.06 + k * 0.05; return R; }
  if (v === 'crossed') R.arms = [[0.42, 2.0], [0.32, 2.05]];
  else if (v === 'pockets') R.arms = [[-0.18, 0.45], [-0.05, 0.5]];
  else if (v === 'hips') R.arms = [[-0.4, 1.55], [-0.25, 1.4]];
  return R;
}

/* ---------- cuerpo ---------- */
function bodyOf(o, G, L) {
  const d = (BK.PERSON && BK.PERSON[o.id]) || {};
  const fem = /Mujer|Niña/.test(d.gender || ''), child = !!o.child;
  const b = G.build;
  // Proporciones revisadas: silueta adulta menos filiforme, hombros con más presencia,
  // caja torácica más larga y cabeza ligeramente mayor para conservar legibilidad en móvil.
  // Se mantienen las variaciones de complexión y la escala infantil originales.
  const W = (b === 'heavy' ? 14.2 : b === 'slim' ? 10.7 : b === 'petite' ? 9.6 : 12.1) - (fem ? 0.45 : 0);
  const k = child ? 0.78 : b === 'petite' ? 0.93 : 1;
  // v0.15 (rediseño, por personaje mientras se aprueba): cabeza mayor (≈1/6,5 de la altura), tronco y
  // extremidades con más masa y piernas algo más cortas: silueta de novela gráfica, legible en móvil.
  const v2 = BK.ART_V2 === true || (BK.ART_V2 instanceof Set && BK.ART_V2.has(o.id));
  if (v2) {
    const kk = k, Wv = W * (child ? 0.86 : 1) * 1.26;
    return { fem, child, v2, W: Wv, belly: b === 'heavy' ? 3.4 : (L.acc || []).includes('pregnant') ? 3.8 : 0, bust: fem && !child ? 1.4 : 0,
      legH: 32.5 * kk + 3.5, thigh: 16.4 * kk, shin: 16.1 * kk, torso: 23.6 * kk, upper: 12.4 * kk, fore: 11 * kk, head: child ? 14.6 : 14.4 * (b === 'petite' ? 0.97 : 1), k: kk, wk: kk * 1.22 };
  }
  return { fem, child, wk: k, W: W * (child ? 0.86 : 1), belly: b === 'heavy' ? 2.5 : (L.acc || []).includes('pregnant') ? 3.8 : 0, bust: fem && !child ? 1.25 : 0,
    legH: 34.5 * k + 3.7, thigh: 17.4 * k, shin: 17.1 * k, torso: 22.8 * k, upper: 12.2 * k, fore: 10.8 * k, head: child ? 12.8 : 12.2 * (b === 'petite' ? 0.98 : 1), k };
}
function frontX(B, y, ext) {
  const fx = B.W / 2 + ext, t = B.torso / 21;
  const K = [[-22 * t, 2.2], [-19.5 * t, fx + 0.5], [-15.5 * t, fx + 0.9 + B.bust], [-9 * t, fx + B.belly], [-4 * t, fx - 0.5 + B.belly * 0.5], [1, fx + 0.2], [3.6, fx - 1]];
  return interp(K, y);
}
function backX(B, y, ext) {
  const bx = B.W / 2 + ext, t = B.torso / 21;
  const K = [[-22.6 * t, -1.6], [-20.5 * t, -bx + 0.9], [-15 * t, -bx - 0.4], [-6 * t, -bx + 0.7], [0, -bx - 0.5], [3.6, -bx + 1.2]];
  return interp(K, y);
}
function interp(K, y) { if (y <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (y <= K[i][0]) { const t = (y - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lerp(K[i - 1][1], K[i][1], t); } return K[K.length - 1][1]; }
function torsoPath(c, B, top, hem, ext = 0) {
  const ys = []; for (let y = top; y < hem; y += 3.5) ys.push(y); ys.push(hem);
  c.beginPath();
  ys.forEach((y, i) => (i ? c.lineTo(frontX(B, y, ext), y) : c.moveTo(frontX(B, y, ext), y)));
  for (let i = ys.length - 1; i >= 0; i--) c.lineTo(backX(B, ys[i], ext), ys[i]);
  c.closePath();
}
const gCache = new Map();
function torsoGrad(c, col, W) {
  const key = col + '|' + W.toFixed(1); let g = gCache.get(key);
  if (!g) {
    g = c.createLinearGradient(-W / 2, 0, W / 2, 0);
    g.addColorStop(0, A(clothShadow(col), 0.95)); g.addColorStop(0.42, A(clothShadow(col), 0.85)); g.addColorStop(0.5, A(col, 0)); g.addColorStop(0.85, A(T(col, 0.25), 0.35)); g.addColorStop(1, A(col, 0));
    if (gCache.size > 300) gCache.clear(); gCache.set(key, g);
  }
  return g;
}
function torsoFill(c, B, top, hem, col, ext = 0, flat = false) {
  torsoPath(c, B, top, hem, ext); c.fillStyle = col; c.fill();
  if (!flat) { c.fillStyle = torsoGrad(c, col, B.W + ext * 2); c.fill(); }
  c.lineWidth = LW; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
}
const line = (c, pts, w, col = INK) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };

/* ---------- utilería ---------- */
function prop(c, kind, hand, ang) {
  c.save(); c.translate(hand[0], hand[1]); c.rotate(-ang);
  c.lineWidth = LW; c.strokeStyle = INK;
  if (kind === 'wrench') { c.fillStyle = '#8a8d90'; c.beginPath(); c.rect(-0.7, -1, 1.4, 8); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 8, 1.8, 0, 6.3); c.fill(); c.stroke(); c.fillStyle = '#2a2a2a'; c.fillRect(-0.5, 7.2, 1, 2.4); }
  if (kind === 'ladle') { c.fillStyle = '#b0b2b4'; c.beginPath(); c.rect(-0.45, -1, 0.9, 9); c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, 9.5, 1.8, 1.1, 0, 0, 6.3); c.fill(); c.stroke(); }
  c.restore();
}

/* ---------- figura ---------- */
function drawLive(c, x, y, L, o) {
  L = L || {};
  const s = o.s || 1, dir = o.dir || 1, ph = o.ph || 0, pz = o.pose || 'stand';
  const G = BK.garbOf ? BK.garbOf(o.id, L) : { marks: [] };
  const acc = L.acc || [], mk = G.marks, top = G.top || 'tee';
  if (o.id === 'ramiro') o.limp = true;
  const B = bodyOf(o, G, L), P = pose(o, ph, B);
  const sk = norm(L.skin || '#c8a080'), skS = skinShadow(sk);
  const shirt = norm(L.shirt || '#666666');
  const pants = top === 'overall' ? T(shirt, -0.08) : norm(L.pants || '#333333');
  const coat = L.coat ? norm(L.coat) : null;
  const sleeve = top === 'tank' ? null : top === 'sweater' ? norm(G.color || '#6b6357') : coat && top !== 'cardigan' ? coat : top === 'cardigan' ? norm(coat || '#7b6a55') : shirt;
  const longSleeve = top !== 'tee' && top !== 'tank';
  const boot = '#1f1a15', climb = pz === 'climb', lie = pz === 'lie';

  c.save(); c.translate(x, y);
  if (lie) c.rotate(-Math.PI / 2);
  c.scale(s * (climb ? 1 : dir), s);
  const m = c.getTransform(), pxs = Math.hypot(m.a, m.b);
  if (!lie && !climb && !o.noShadow) { c.fillStyle = 'rgba(0,0,0,.42)'; ellP(c, P.hip[0] * 0.5, 0, 11, 2.4); c.fill(); }

  const hip = P.hip, legs = [];
  for (let i = 0; i < 2; i++) {
    const h = [hip[0] + (i ? -1.2 : 1.2), hip[1] + 1.5];
    const foot = [P.feet[i][0], P.feet[i][1] - 2.6];
    const [knee, ank] = ik(h, foot, B.thigh, B.shin);
    legs.push({ h, knee, ank, lift: P.lift[i] });
  }
  const leg = (i) => {
    const { h, knee, ank } = legs[i], far = i === 1, pc = far ? T(pants, -0.3) : pants;
    seg(c, h, knee, 6.6 * B.wk, 4.8 * B.wk, pc, { front: 0.6, back: 0.2 });
    seg(c, knee, ank, 4.6 * B.wk, 3.4 * B.wk, pc, { back: 0.7 });
    // bota
    const sa = Math.atan2(ank[1] - knee[1], ank[0] - knee[0]) - Math.PI / 2, toe = climb ? 2.6 : 6.4;
    c.save(); c.translate(ank[0], ank[1]); c.rotate(sa * 0.35);
    c.beginPath(); c.moveTo(-2, -3.6); c.lineTo(1.8, -3.6); c.quadraticCurveTo(2.2, -1.2, toe - 0.4, -0.6); c.quadraticCurveTo(toe + 0.6, 0.6, toe - 0.3, 2.4); c.lineTo(-2.4, 2.4); c.quadraticCurveTo(-2.8, 0, -2, -3.6); c.closePath();
    c.fillStyle = far ? '#16120e' : boot; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
    c.fillStyle = '#0c0a08'; c.fillRect(-2.4, 1.4, toe + 1, 1); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, -3.2, 1.2, 3);
    c.restore();
    if (!far && Math.abs(knee[0] - h[0]) > 1.5) line(c, [[knee[0] - 1.2, knee[1] - 0.6], [knee[0] + 0.6, knee[1] + 1]], 0.45, A(INK, 0.6));
  };

  // ---- torso (marco girado alrededor de la cadera)
  const shY = -B.torso, hemOf = { tee: 1.6, tank: 1.4, sweater: 3.4, labcoat: -3, coat: -3, overall: -3, hoodie: 2.6, cardigan: -2.5, shirt: -2.5, chef: 1.4, jacket: 1.8 };
  const arm = (i) => {
    const far = i === 1, [a1, e1] = P.arms[i];
    const sh = [far ? -1.4 : 1, shY + 2];
    const el = fk(sh, B.upper, a1), wr = fk(el, B.fore, a1 + e1);
    const sc = sleeve ? (far ? T(sleeve, -0.32) : sleeve) : null, skc = far ? T(sk, -0.28) : sk;
    if (sc) seg(c, sh, el, 5.0 * B.wk + (top === 'sweater' || top === 'jacket' ? 0.9 : 0), 3.8 * B.wk, sc, { front: 0.3, back: 0.4 });
    else seg(c, sh, el, 4.7 * B.wk, 3.6 * B.wk, skc, { front: 0.5, back: 0.3, sh: skS });
    if (sc && !longSleeve) { // manga corta: el antebrazo y parte del brazo son piel
      const mid = [lerp(sh[0], el[0], 0.55), lerp(sh[1], el[1], 0.55)];
      seg(c, mid, el, 3.3 * B.wk, 3.1 * B.wk, skc, { sh: skS });
      seg(c, sh, mid, 4.5 * B.wk, 3.8 * B.wk, sc);
    }
    seg(c, el, wr, longSleeve ? 3.7 * B.wk : 3.3 * B.wk, 2.9 * B.wk, longSleeve ? sc : skc, { back: 0.35, sh: longSleeve ? undefined : skS });
    if (top === 'tank' && (mk.includes('tattoo-arms') || acc.includes('tattoo'))) { c.save(); segPath(c, sh, wr, 3.6, 3, 0, 0); c.clip(); c.strokeStyle = 'rgba(24,38,64,.8)'; c.lineWidth = 0.5; for (let k = 0.2; k < 0.95; k += 0.16) { const pt = [lerp(sh[0], wr[0], k), lerp(sh[1], wr[1], k)]; c.beginPath(); c.arc(pt[0], pt[1], 0.9, 0, 6.3); c.stroke(); } c.restore(); }
    if (longSleeve) { const cuff = [lerp(el[0], wr[0], 0.86), lerp(el[1], wr[1], 0.86)]; seg(c, cuff, wr, 3.3, 3.1, T(sc, -0.15)); }
    // mano
    const ang = a1 + e1, hd = fk(wr, 1.8, ang);
    ellP(c, hd[0], hd[1], 1.45 * B.wk + 0.2, 1.9 * B.wk + 0.2, -ang); c.fillStyle = far ? T(sk, -0.3) : sk; c.fill(); c.lineWidth = LW * 0.9; c.strokeStyle = INK; c.stroke();
    if (!far && acc.includes('bandage')) { const mm = [lerp(el[0], wr[0], 0.5), lerp(el[1], wr[1], 0.5)]; seg(c, [mm[0] - 0.3, mm[1] - 1.2], [mm[0] + 0.3, mm[1] + 1.2], 3.4, 3.4, '#e6e0d2', { flat: true }); }
    if (!far && P.prop && P.prop !== 'crate' && P.prop !== 'rifle' && P.prop !== 'book') prop(c, P.prop, hd, ang - 0.4);
    return { sh, el, wr, hd };
  };
  const torso = () => {
    const hem = hemOf[top] == null ? 1.6 : hemOf[top];
    // pelvis y pantalón
    torsoFill(c, B, -6 * B.wk, 3.6, pants);
    if (hem < 0) { c.fillStyle = '#1c1712'; torsoPath(c, B, hem - 0.2, hem + 1.3); c.fill(); c.fillStyle = '#8a7a50'; c.fillRect(B.W / 2 - 2.2, hem - 0.1, 1.4, 1.2); }
    if (acc.includes('holster')) { c.beginPath(); c.roundRect(-B.W / 2 + 1, hem + 0.6, 3.4, 5.4, 0.8); c.fillStyle = '#211c16'; c.fill(); c.lineWidth = LW * 0.8; c.strokeStyle = INK; c.stroke(); }
    const ext = top === 'sweater' ? 1.1 : top === 'jacket' ? 0.9 : top === 'hoodie' ? 0.6 : 0;
    if (top === 'tank') {
      torsoFill(c, B, shY - 1, hem, sk);
      c.save(); torsoPath(c, B, shY - 1, hem); c.clip();
      torsoFill(c, B, shY + 3.5, hem, shirt);
      c.fillStyle = shirt; c.beginPath(); c.moveTo(-2.6, shY - 1); c.lineTo(-1, shY + 4); c.lineTo(-4, shY + 4); c.fill();
      c.fillStyle = 'rgba(40,30,18,.4)'; ellP(c, 2.5, -8, 2, 1.3, 0.4); c.fill();
      c.restore();
    } else torsoFill(c, B, shY - 1, hem, top === 'sweater' ? norm(G.color || '#6b6357') : shirt, ext);
    if (climb) return;
    const T0 = shY - 1;
    if (top === 'sweater') { c.fillStyle = G.under || '#6f8f93'; c.beginPath(); c.moveTo(0.2, T0 + 0.3); c.lineTo(2.2, T0 + 3.4); c.lineTo(3.8, T0 + 0.3); c.fill(); line(c, [[-B.W / 2 - 0.8, hem - 1.6], [B.W / 2 + 1, hem - 1.6]], 0.4, A(INK, 0.5)); for (let xx = -4; xx < 6; xx += 1.6) line(c, [[xx, T0 + 3], [xx + 0.2, hem - 2]], 0.25, A(INK, 0.22)); }
    if (top === 'tee' || top === 'hoodie' || top === 'sweater') line(c, [[0, T0 + 0.4], [1.6, T0 + 1.6], [3.4, T0 + 0.4]], 0.5, A(INK, 0.7));
    if (top === 'shirt' || top === 'overall' || top === 'jacket') {
      c.beginPath(); c.moveTo(0, T0 - 0.6); c.lineTo(2.6, T0 + 3.2); c.lineTo(4.2, T0 + 0.2); c.closePath(); c.fillStyle = T(top === 'jacket' && coat ? coat : shirt, 0.08); c.fill(); c.lineWidth = LW * 0.8; c.strokeStyle = INK; c.stroke();
      line(c, [[2.6, T0 + 3.2], [2.9, hem]], 0.45, A(INK, 0.65));
      if (top !== 'overall') { c.lineWidth = 0.45; c.strokeStyle = A(INK, 0.6); c.strokeRect(1.2, shY + 4.5, 2.6, 2.6); }
    }
    if (top === 'hoodie' || acc.includes('hoodie')) { ellP(c, -2.2, T0 + 0.6, 3.4, 2.2, -0.2); c.fillStyle = T(shirt, -0.25); c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke(); line(c, [[2.2, T0 + 1.2], [2.4, T0 + 6]], 0.4, '#d8d0c0'); if (mk.includes('torn-hood')) line(c, [[-4.4, T0 - 0.4], [-3.4, T0 + 0.6], [-4, T0 + 1.2]], 0.45); c.lineWidth = 0.45; c.strokeStyle = A(INK, 0.6); c.beginPath(); c.moveTo(-0.5, hem - 5.4); c.lineTo(B.W / 2, hem - 5.4); c.stroke(); }
    if (top === 'chef') { for (let i = 0; i < 3; i++) for (const xx of [1.4, 3.8]) { ellP(c, xx, T0 + 3 + i * 3.4, 0.45, 0.45); c.fillStyle = '#9a9080'; c.fill(); } c.fillStyle = T(shirt, -0.06); c.fillRect(-1.6, T0 - 1.2, 5.4, 1.6); }
    if (mk.includes('hivis') || acc.includes('vest')) {
      c.save(); torsoPath(c, B, T0, -3); c.clip();
      const vc = MX('#cdb848', '#8e8a6a', 0.38);
      torsoFill(c, B, T0, -3.2, vc, 0.2);
      c.fillStyle = shirt; c.beginPath(); c.moveTo(0.4, T0); c.lineTo(2.4, T0 + 6); c.lineTo(4.4, T0); c.fill();
      c.fillStyle = '#dcdcd4'; c.fillRect(-8, -9, 16, 1.4); c.fillRect(-8, -13.5, 16, 1.4); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-8, -9, 5, 1.4); c.fillRect(-8, -13.5, 5, 1.4);
      c.restore();
    }
    if (coat && (top === 'labcoat' || top === 'coat' || top === 'cardigan' || top === 'jacket')) {
      const cc = top === 'cardigan' ? norm(coat) : coat, cHem = top === 'jacket' ? 2.4 : top === 'cardigan' ? 2.6 : 3.6;
      torsoFill(c, B, T0 - 0.2, cHem, cc, 0.7);
      // abertura delantera con la prenda interior
      c.beginPath(); c.moveTo(1.4, T0); c.lineTo(frontX(B, T0 + 1, 0) - 0.2, T0 + 1); c.lineTo(frontX(B, cHem - 3, 0) - 0.6, cHem - 3); c.lineTo(frontX(B, cHem - 3, 0) - 2.2, cHem - 3); c.closePath(); c.fillStyle = shirt; c.fill(); c.lineWidth = LW * 0.8; c.strokeStyle = INK; c.stroke();
      if (top === 'labcoat' || top === 'coat') {
        // faldón largo hasta la rodilla, sigue a las piernas
        const kn = legs[0].knee, kf = legs[1].knee, sw2 = (kn[0] + kf[0]) / 2 - hip[0], fx = frontX(B, 3, 0.7) + 1.2 + Math.max(0, sw2) * 0.4, bx = backX(B, 3, 0.7) - 1 + Math.min(0, sw2) * 0.4, ky = Math.max(kn[1], kf[1]) - hip[1] + (top === 'coat' ? 4 : 1.5);
        c.beginPath(); c.moveTo(frontX(B, 3, 0.7), 3); c.lineTo(fx, ky); c.lineTo(bx, ky + 0.6); c.lineTo(backX(B, 3, 0.7), 3); c.closePath();
        c.fillStyle = cc; c.fill(); c.fillStyle = torsoGrad(c, cc, fx - bx); c.fill();
        c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
        line(c, [[B.W / 2 - 1.4, 3], [lerp(bx, fx, 0.72), ky]], 0.45, A(INK, 0.7));
        c.lineWidth = 0.45; c.strokeStyle = A(INK, 0.6); c.strokeRect(1.4, -6, 2.8, 3);
        if (mk.includes('tape-patch')) { c.fillStyle = '#9b9b98'; c.save(); c.translate(-3, -14); c.rotate(-0.4); c.fillRect(-1.8, -0.6, 3.6, 1.2); c.rotate(1.1); c.fillRect(-1.6, -0.6, 3.2, 1.2); c.restore(); }
      }
      if (top === 'cardigan') { for (let i = 0; i < 3; i++) { ellP(c, B.W / 2 - 1.2, T0 + 5 + i * 4, 0.45, 0.45); c.fillStyle = '#d8c8a0'; c.fill(); } }
    }
    if (top === 'cardigan' && mk.includes('scarf-neck')) { const sc = norm(G.scarf || '#7a5a44'); c.beginPath(); c.roundRect(-2.4, T0 - 1.4, 6.6, 2.6, 1.2); c.fillStyle = sc; c.fill(); c.lineWidth = LW * 0.8; c.strokeStyle = INK; c.stroke(); seg(c, [2.8, T0 + 0.6], [3.6, T0 + 6.5], 1.8, 1.4, T(sc, -0.12)); }
    if (acc.includes('apron') || top === 'chef') {
      const ap = '#d5ccb8';
      c.beginPath(); c.moveTo(0.6, T0 + 3.4); c.lineTo(frontX(B, T0 + 3.4, 0.4), T0 + 3.4); c.lineTo(frontX(B, 0, 0.6) + 0.4, 0); c.lineTo(frontX(B, 0, 0.6) + 1.8, legs[0].knee[1] - 1); c.lineTo(-1.2, legs[0].knee[1] - 1); c.lineTo(-0.6, 0); c.closePath();
      c.fillStyle = ap; c.fill(); c.fillStyle = torsoGrad(c, ap, B.W); c.fill(); c.lineWidth = LW * 0.9; c.strokeStyle = INK; c.stroke();
      line(c, [[0.6, T0 + 3.4], [-0.2, T0 - 0.6]], 0.6, '#a89a76');
    }
    if (mk.includes('sling') || acc.includes('rifle')) {
      line(c, [[B.W / 2 - 0.6, T0 + 0.6], [-B.W / 2 + 0.4, hem - 1]], 1.1, '#4a3622');
      if (P.prop !== 'rifle') { c.save(); c.translate(-B.W / 2 - 0.4, T0 + 4); c.rotate(0.22); c.fillStyle = '#26241f'; c.fillRect(-0.9, -6, 1.8, 20); c.lineWidth = LW * 0.8; c.strokeStyle = INK; c.strokeRect(-0.9, -6, 1.8, 20); c.fillStyle = '#4a3622'; c.fillRect(-1.3, 8, 2.6, 6); c.restore(); }
    }
    if (mk.includes('straw-hat')) { ellP(c, -B.W / 2 - 0.8, T0 + 5.5, 2.6, 6.8, 0.1); c.fillStyle = '#b8954e'; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke(); line(c, [[-B.W / 2, T0 + 1], [2, T0 + 0.4]], 0.35, '#6a4a2a'); }
    if (o.zombie) { c.fillStyle = 'rgba(110,20,15,.75)'; c.fillRect(-1, shY + 6, 2.4, 4); c.fillRect(2, shY + 12, 1.6, 2.6); line(c, [[-B.W / 2, hem - 1], [-B.W / 2 + 1.4, hem + 0.8], [-B.W / 2 + 2.6, hem - 0.6]], 0.5); }
  };
  const head = (back) => {
    const nk0 = [0.4, shY - 0.4], nk1 = [0.9, shY - 3.2];
    seg(c, nk0, nk1, 3.6 * B.k + 0.4, 3.2 * B.k + 0.4, sk, { sh: skS });
    c.save(); c.translate(nk1[0], nk1[1]); c.rotate(P.tilt);
    if (back) {
      // de espaldas (trepando): cráneo y pelo vistos por detrás
      const hr = B.head * 0.46, hc = norm(L.hair || '#222222');
      ellP(c, 0, -hr * 1.05, hr * 0.95, hr * 1.1); c.fillStyle = L.hs === 'bald' || L.hs === 'buzz' ? sk : hc; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
      if (L.hs === 'bald') { c.save(); c.clip(); c.fillStyle = hc; c.fillRect(-hr, -hr * 0.9, hr * 2, hr); c.restore(); }
      if (L.hs === 'buzz') { c.save(); c.clip(); c.fillStyle = A(hc, 0.6); c.fillRect(-hr, -hr * 2.3, hr * 2, hr * 2); c.restore(); }
      const hat = { cap: '#3a3430', beanie: '#3d4a3a', helmet: '#c9a43a', scarf: '#4e3f5a', hood: '#26302a' }[L.hs];
      if (hat) { c.beginPath(); c.ellipse(0, -hr * 1.25, hr * 1.02, hr * 0.95, 0, Math.PI, 0); c.closePath(); c.fillStyle = hat; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke(); }
      if (L.hs === 'long' || L.hs === 'ponytail' || L.hs === 'scarf') seg(c, [0, -hr * 0.4], [0, hr * 1.6], hr * 1.2, hr * 0.7, L.hs === 'scarf' ? '#4e3f5a' : hc);
      if (L.hs === 'bun') { ellP(c, 0, -hr * 2, hr * 0.45, hr * 0.4); c.fillStyle = hc; c.fill(); c.stroke(); }
      for (const sx of [-1, 1]) { ellP(c, sx * hr * 0.98, -hr * 0.9, hr * 0.2, hr * 0.32); c.fillStyle = skS; c.fill(); }
    } else {
      const px = B.head * pxs;
      const sp = AR.headSprite(o.id || ('z' + (o.zk || 0)), L, { mood: o.mood, blink: lie && o.sleep, zombie: o.zombie, gender: o.gender, age: o.age }, px);
      const u = B.head / sp.size;
      c.scale(u, u); c.drawImage(sp.cv, -sp.ax, -sp.ay);
    }
    c.restore();
  };

  const lean = (fn) => { c.save(); c.translate(hip[0], hip[1]); c.rotate(P.lean); c.scale(1, 1 + P.breathe); fn(); c.restore(); };
  if (climb) {
    leg(1); leg(0);
    lean(() => { torso(); arm(1); arm(0); head(true); });
    c.restore(); return;
  }
  let armsF = null;
  lean(() => { armsF = arm(1); });
  leg(1);
  leg(0);
  lean(() => {
    torso();
    // microdetalle de confección: costuras, pliegues y desgaste según la prenda.
    // Se dibuja dentro de la silueta y escala con el personaje, sin alterar su anatomía.
    c.save();
    const hem = ({ tee: 1.6, tank: 1.4, sweater: 3.4, labcoat: -3, coat: -3, overall: -3, hoodie: 2.6, cardigan: -2.5, shirt: -2.5, chef: 1.4, jacket: 1.8 })[top] ?? 1.6;
    torsoPath(c, B, shY - 1, hem, top === 'sweater' ? 1.1 : top === 'jacket' ? 0.9 : 0);
    c.clip();
    c.strokeStyle = 'rgba(12,11,10,.30)'; c.lineWidth = 0.42;
    if (['shirt', 'overall', 'jacket', 'labcoat', 'coat', 'cardigan'].includes(top)) {
      c.beginPath(); c.moveTo(2.7, shY + 2); c.lineTo(2.9, hem - 1); c.stroke();
      for (let yy = shY + 5; yy < hem - 2; yy += 5.5) { c.beginPath(); c.moveTo(2.1, yy); c.lineTo(3.5, yy + 0.3); c.stroke(); }
    }
    if (['tee', 'hoodie', 'sweater', 'tank'].includes(top)) {
      c.beginPath(); c.moveTo(-B.W * 0.34, shY + 7); c.quadraticCurveTo(-B.W * 0.2, shY + 9, -B.W * 0.28, shY + 12); c.stroke();
      c.beginPath(); c.moveTo(B.W * 0.25, hem - 7); c.quadraticCurveTo(B.W * 0.1, hem - 5, B.W * 0.2, hem - 2); c.stroke();
    }
    c.restore();
    head(false);
    const an = arm(0);
    if (P.prop === 'crate') { const cx2 = (an.hd[0] + armsF.hd[0]) / 2 + 1, cy2 = (an.hd[1] + armsF.hd[1]) / 2; c.beginPath(); c.rect(cx2 - 4.5, cy2 - 4, 9, 7); c.fillStyle = '#7a5a36'; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke(); line(c, [[cx2 - 4.5, cy2 - 0.5], [cx2 + 4.5, cy2 - 0.5]], 0.4, A(INK, 0.6)); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(cx2 - 4.5, cy2 - 4, 3, 7); }
    if (P.prop === 'book') { const cx2 = (an.hd[0] + armsF.hd[0]) / 2, cy2 = (an.hd[1] + armsF.hd[1]) / 2 - 1; c.save(); c.translate(cx2, cy2); c.rotate(-0.5); c.fillStyle = '#e8e0cc'; c.fillRect(-3, -2.2, 6, 4); c.fillStyle = '#6a2a24'; c.fillRect(-3.4, 1.6, 6.8, 0.8); c.lineWidth = LW * 0.7; c.strokeStyle = INK; c.strokeRect(-3, -2.2, 6, 4); c.restore(); }
    if (P.prop === 'rifle') { const a = an.hd, b = armsF.hd; const dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1; c.save(); c.translate(b[0], b[1]); c.rotate(Math.atan2(dy, dx)); c.fillStyle = '#26241f'; c.fillRect(-6, -0.9, d + 12, 1.8); c.fillStyle = '#4a3622'; c.fillRect(-7, -1.3, 5, 2.6); c.lineWidth = LW * 0.8; c.strokeStyle = INK; c.strokeRect(-7, -1.3, d + 13, 2.6); c.restore(); }
  });
  c.restore();
};

/* ---------- caché de fotogramas: cada pose se pre-renderiza en N fotogramas por tamaño ---------- */
/* v0.15: volumen de novela gráfica sobre el fotograma aislado. Luz dura desde arriba a la derecha:
   la espalda y las piernas caen en sombra fría y el borde que mira a la luz recibe un filo cálido. */
let VT = null;
function volume(cv, b) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), d = Math.max(1, Math.round(b * 0.6));
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const x0 = -BOX[0] * b; // eje del cuerpo
  const lg = g.createLinearGradient(x0 - 9 * b, 0, x0 + 7 * b, 0);
  lg.addColorStop(0, 'rgba(24,26,44,.55)'); lg.addColorStop(0.5, 'rgba(24,26,44,.18)'); lg.addColorStop(1, 'rgba(24,26,44,0)');
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  const vg = g.createLinearGradient(0, h * 0.35, 0, h); vg.addColorStop(0, 'rgba(14,14,24,0)'); vg.addColorStop(1, 'rgba(14,14,24,.4)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
  g.restore();
  if (!VT) VT = document.createElement('canvas');
  VT.width = w; VT.height = h; const t = VT.getContext('2d');
  // filo por dentro de la tinta: píxeles a «d» del borde iluminado (la línea negra exterior se conserva)
  t.drawImage(cv, -d, d); t.globalCompositeOperation = 'source-in'; t.fillStyle = '#f2cf98'; t.fillRect(0, 0, w, h);
  t.globalCompositeOperation = 'destination-out'; t.drawImage(cv, -2.2 * d, 2.2 * d); t.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.38; g.globalCompositeOperation = 'source-atop'; g.drawImage(VT, 0, 0); g.restore();
}
const frames = new Map(); let framePx = 0;
const FRAME_CAP = 9e6, BOX = [-26, -100, 52, 108]; // x, y, ancho, alto en unidades
function frameOf(L, o, b) {
  const [fr, N] = animOf(o), k = Math.floor((((o.ph || 0) * fr) / TAU) * N + 1e-6), idx = ((k % N) + N) % N;
  const key = [o.id || o.zk, L.skin, o.pose, o.work || '', o.emo || '', idx, o.mood || '', b.toFixed(3), o.child ? 1 : 0, o.limp ? o.dir : 0].join('|');
  let e = frames.get(key);
  if (e) { frames.delete(key); frames.set(key, e); return e; }
  const cv = document.createElement('canvas'); cv.width = Math.ceil(BOX[2] * b); cv.height = Math.ceil(BOX[3] * b);
  const g = cv.getContext('2d'); g.setTransform(b, 0, 0, b, -BOX[0] * b, -BOX[1] * b);
  const v2 = !o.zombie && (BK.ART_V2 === true || (BK.ART_V2 instanceof Set && BK.ART_V2.has(o.id)));
  drawLive(g, 0, 0, L, Object.assign({}, o, { s: 1, dir: o.limp ? o.dir : 1, ph: (idx / N) * TAU / fr, noShadow: v2 }));
  if (v2) { volume(cv, b); g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgba(0,0,0,.45)'; ellP(g, 0, 0, 12, 2.6); g.fill(); g.globalCompositeOperation = 'source-over'; }
  e = { cv, b }; frames.set(key, e); framePx += cv.width * cv.height;
  while (framePx > FRAME_CAP && frames.size > 1) { const [k0, v0] = frames.entries().next().value; frames.delete(k0); framePx -= v0.cv.width * v0.cv.height; }
  return e;
}
BK.drawPerson = function (c, x, y, L, o = {}) {
  L = L || {};
  if (o.id === 'ramiro') o.limp = true;
  const m = c.getTransform(), sc = Math.hypot(m.a, m.b) * (o.s || 1);
  if (o.pose === 'lie' || o.pose === 'climb' || sc > 6 || o.live) { drawLive(c, x, y, L, o); return; }
  const b = Math.pow(1.18, Math.round(Math.log(sc) / Math.log(1.18)));
  const e = frameOf(L, o, b), s = o.s || 1, dir = o.limp ? 1 : (o.dir || 1);
  c.save(); c.translate(x, y); c.scale(s * dir / b, s / b); c.drawImage(e.cv, BOX[0] * b, BOX[1] * b); c.restore();
};
/* v0.8: variantes (config.js BK.VARIANTS). Cada una con su silueta, color y forma de moverse. */
const ZV = { errante: 0, corredor: 1, ahogado: 2, bilis: 3, susurrante: 4 };
BK.drawZombie = function (c, x, y, dir, ph, k, v = 'errante', s = 0.9) {
  const vi = ZV[v] || 0;
  const skin = { errante: k % 2 ? '#8a9a7a' : '#7d8a6c', corredor: k % 2 ? '#a39684' : '#978b78', ahogado: k % 2 ? '#7d939a' : '#71878f', bilis: k % 2 ? '#a7a45e' : '#9a9a55', susurrante: '#b2afa3' }[v] || '#8a9a7a';
  const shirt = v === 'ahogado' ? ['#26343a', '#2c3c36'][k % 2] : v === 'bilis' ? ['#5a5232', '#4f4a36'][k % 2] : v === 'susurrante' ? '#24282a' : ['#3c3530', '#40463e', '#4b3a34', '#2f3438'][k % 4];
  const L = { skin, hair: '#1e1c18', hs: v === 'susurrante' ? 'hood' : k % 3 ? 'short' : 'bald', shirt, pants: v === 'ahogado' ? '#1f2a2e' : '#26231f', acc: [] };
  c.save(); c.translate(x, y);
  if (v === 'bilis') c.scale(1.32, 1.02);
  else if (v === 'susurrante') c.scale(0.78, 1.14);
  else if (v === 'ahogado') c.scale(1.16, 1.04);
  else if (v === 'corredor') c.scale(0.91, 1.04);
  BK.drawPerson(c, 0, 0, L, { dir, ph, pose: v === 'corredor' ? 'run' : 'walk', zrun: v === 'corredor', s, zombie: true, zk: vi * 10 + (k % 6), mood: 'hurt', gender: k % 2 ? 'Mujer' : 'Hombre', age: 30 + (k % 5) * 8 });
  if (v === 'bilis') { // pústulas y una neblina verdosa
    c.fillStyle = 'rgba(190,200,80,.75)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(((i * 7) % 11 - 5) * s, (-48 - i * 7) * s, (1.6 + (i % 2)) * s, 0, 7); c.fill(); }
    const g = c.createRadialGradient(0, -40 * s, 2, 0, -40 * s, 34 * s); g.addColorStop(0, 'rgba(160,180,60,.16)'); g.addColorStop(1, 'rgba(160,180,60,0)');
    c.fillStyle = g; c.fillRect(-36 * s, -80 * s, 72 * s, 80 * s);
  } else if (v === 'ahogado') { // agua que gotea
    c.strokeStyle = 'rgba(150,190,210,.55)'; c.lineWidth = 1;
    for (let i = 0; i < 3; i++) { const q = ((ph * 0.4 + i / 3) % 1); c.beginPath(); c.moveTo((i * 6 - 6) * s, (-30 + q * 26) * s); c.lineTo((i * 6 - 6) * s, (-27 + q * 26) * s); c.stroke(); }
  }
  c.restore();
};
})();
