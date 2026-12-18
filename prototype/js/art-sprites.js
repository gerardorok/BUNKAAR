/* BUNKAAR — marioneta ilustrada (prueba de concepto, solo Irene).
   Dibuja la figura en el búnker con piezas PNG pintadas a mano (perfil mirando a la derecha) en lugar
   del dibujo por código, reutilizando el motor de art-figure.js: misma pose(), misma IK de piernas,
   mismos ángulos de brazos, inclinación, respiración, ánimo y utilería. Cada pieza se ancla en su
   pivote, se gira hacia la articulación siguiente y se escala para que su hueso mida lo que mide en
   bodyOf (B.thigh, B.shin, B.upper, B.fore, B.torso).
   Poses sin piezas (sentada, tumbada, trepando) y cualquier fallo de carga → dibujo procedural.
   Sin creación de canvas por fotograma: las piezas se reducen a varios tamaños (mip) y se oscurecen
   para el lado lejano una sola vez al cargar. */
(() => {
const BK = window.BK;
if (!BK) return;

/* Pivotes en píxeles de cada PNG tal como llegaron (los recibidos miden: antebrazo 126×477,
   cabeza 285×320, muslo 165×595, brazo 145×332, torso 255×605, espinilla 213×492).
   No llegó pivots.json: estos puntos se midieron sobre la transparencia de cada pieza
   (centro de la sección en cada articulación). Cuando llegue el archivo original, sustituirlos aquí.
   a = articulación proximal, b = distal. */
const RIGS = {
  irene: {
    dir: 'img/personajes/irene/rig/',
    parts: {
      torso:     { file: 'torso.png',     a: [125, 545], b: [104, 15], shoulder: [88, 165], neck: [108, 30] },
      head:      { file: 'head.png',      a: [150, 300], scaleOf: 'torso', k: 1 },
      thigh:     { file: 'thigh.png',     a: [78, 48],   b: [62, 575] },
      shin:      { file: 'shin.png',      a: [67, 30],   b: [58, 420] },
      upper_arm: { file: 'upper_arm.png', a: [70, 40],   b: [74, 305] },
      forearm:   { file: 'forearm.png',   a: [51, 25],   b: [64, 335] }
    }
  }
};
/* poses que las piezas de perfil pueden cubrir; el resto usa el dibujo por código */
const POSES = new Set(['stand', 'walk', 'run', 'work', 'talk', 'cheer', 'comfort']);
const FAR = 0.62;          // brillo del lado lejano
const LEVELS = 6;          // mip: 1/2, 1/4 … 1/64 (la pieza completa solo si hace falta más)
const state = {};          // id → { ready, failed, parts }

function mk(w, h) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; }
function darken(src) {
  const cv = mk(src.width, src.height), g = cv.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,' + (1 - FAR) + ')'; g.fillRect(0, 0, cv.width, cv.height);
  return cv;
}
/* reducciones sucesivas a la mitad: evita el parpadeo de reducir 500 px a 20 px de golpe */
function mips(img) {
  const out = [{ f: 1, cv: img, dk: darken(img) }];
  let prev = img, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  for (let i = 1; i <= LEVELS; i++) {
    w /= 2; h /= 2; if (w < 2 || h < 2) break;
    const cv = mk(w, h), g = cv.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(prev, 0, 0, cv.width, cv.height);
    out.push({ f: cv.width / (img.naturalWidth || img.width), cv, dk: darken(cv) });
    prev = cv;
  }
  return out;
}
function load(id) {
  const R = RIGS[id], st = state[id] = { ready: false, failed: false, parts: {} };
  const names = Object.keys(R.parts); let left = names.length;
  const fail = (why) => { if (st.failed) return; st.failed = true; console.warn('[BUNKAAR] marioneta de ' + id + ' desactivada: ' + why); };
  for (const n of names) {
    const P = R.parts[n];
    if (!P || !P.file || !P.a) { fail('pieza mal definida: ' + n); return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (st.failed) return;
      try {
        const w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) throw new Error('pieza vacía ' + P.file);
        const part = Object.assign({ w, h, lv: mips(img) }, P);
        if (P.b) part.len = Math.hypot(P.b[0] - P.a[0], P.b[1] - P.a[1]), part.ang = Math.atan2(P.b[1] - P.a[1], P.b[0] - P.a[0]);
        st.parts[n] = part;
      } catch (e) { fail(e.message); return; }
      if (--left === 0) { st.ready = true; BK.FIG && BK.FIG.flush(); }
    };
    img.onerror = () => fail('no se pudo cargar ' + P.file);
    img.src = R.dir + P.file;
  }
}

BK.SPRITE_RIG = true; // interruptor global (las comparativas lo apagan para ver el dibujo anterior)
BK.spriteRigFor = (L, o) => {
  if (BK.SPRITE_RIG === false || !o || o.zombie || !BK.FIG) return false;
  const st = state[o.id];
  return !!(st && st.ready && !st.failed && POSES.has(o.pose || 'stand'));
};
BK.spriteRigFail = (id, e) => {
  const st = state[id]; if (!st || st.failed) return;
  st.failed = true; console.warn('[BUNKAAR] marioneta de ' + id + ' desactivada:', e && e.message);
  BK.FIG && BK.FIG.flush();
};
BK.spriteRigReady = (id) => !!(state[id] && state[id].ready && !state[id].failed);
/* para pruebas: registro de piezas y recarga (permite simular piezas ausentes o dañadas) */
BK.SPRITE_RIGS = RIGS; BK.spriteRigLoad = (id) => RIGS[id] && load(id);

/* elige el nivel mip cuyo tamaño cubre el que se verá en pantalla */
function level(part, r) {
  const lv = part.lv; let pick = lv[0];
  for (let i = 1; i < lv.length; i++) { if (lv[i].f >= r) pick = lv[i]; else break; }
  return pick;
}
/* dibuja una pieza con su pivote a en A, girada y escalada para que a→b vaya de A a Bp */
function bone(c, part, A, Bp, far, pxs) {
  const dx = Bp[0] - A[0], dy = Bp[1] - A[1], len = Math.hypot(dx, dy) || 1e-3;
  const k = len / part.len, l = level(part, pxs * k);
  sv(c); c.translate(A[0], A[1]); c.rotate(Math.atan2(dy, dx) - part.ang); c.scale(k, k);
  c.drawImage(far ? l.dk : l.cv, -part.a[0], -part.a[1], part.w, part.h);
  rs(c);
}
/* pila de save/restore contada: si algo falla a mitad de dibujo, el lienzo vuelve a su estado */
let depth = 0;
const sv = (c) => { c.save(); depth++; }, rs = (c) => { c.restore(); depth--; };

BK.drawSpriteRig = function (c, x, y, L, o) {
  const F = BK.FIG, st = state[o.id], Pt = st.parts;
  L = L || {};
  const s = o.s || 1, dir = o.dir || 1, ph = o.ph || 0;
  // 1) geometría completa antes de tocar el lienzo (pose, IK y articulaciones del motor)
  const G = BK.garbOf ? BK.garbOf(o.id, L) : { marks: [] };
  const B = F.bodyOf(o, G, L), P = F.pose(o, ph, B);
  const hip = P.hip, legs = [];
  for (let i = 0; i < 2; i++) {
    const h = [hip[0] + (i ? -1.2 : 1.2), hip[1] + 1.5];
    const foot = [P.feet[i][0], P.feet[i][1] - 2.6];
    const [knee, ank] = F.ik(h, foot, B.thigh, B.shin);
    legs.push({ h, knee, ank });
  }
  // torso: de la cadera (pivote a) al cuello (pivote b), dentro del marco de inclinación y respiración
  const tp = Pt.torso, hp = Pt.head, neckT = [0.5, -(B.torso + 1)];
  const tk = Math.hypot(neckT[0], neckT[1]) / tp.len, trot = Math.atan2(neckT[1], neckT[0]) - tp.ang;
  const toT = (p) => { const u = (p[0] - tp.a[0]) * tk, v = (p[1] - tp.a[1]) * tk; return [u * Math.cos(trot) - v * Math.sin(trot), u * Math.sin(trot) + v * Math.cos(trot)]; };
  const shN = toT(tp.shoulder), shF = [shN[0] - 0.6, shN[1] + 0.3];
  const arms = [0, 1].map((i) => {
    const [a1, e1] = P.arms[i], sh = i ? shF : shN;
    const el = F.fk(sh, B.upper, a1), wr = F.fk(el, B.fore, a1 + e1), ang = a1 + e1;
    return { sh, el, wr, ang, hd: F.fk(wr, 1.8, ang) };
  });
  // 2) dibujo
  const d0 = depth;
  try {
    sv(c); c.translate(x, y); c.scale(s * dir, s);
    const m = c.getTransform(), pxs = Math.hypot(m.a, m.b), pxb = pxs * (1 + P.breathe);
    c.fillStyle = 'rgba(0,0,0,.42)'; F.ellP(c, P.hip[0] * 0.5, 0, 11, 2.4); c.fill();
    const arm = (i) => {
      const a = arms[i], far = i === 1;
      bone(c, Pt.forearm, a.el, a.wr, far, pxb);
      bone(c, Pt.upper_arm, a.sh, a.el, far, pxb);
      if (!far && P.prop && P.prop !== 'crate' && P.prop !== 'rifle' && P.prop !== 'book') F.prop(c, P.prop, a.hd, a.ang - 0.4);
    };
    const lean = (fn) => { sv(c); c.translate(hip[0], hip[1]); c.rotate(P.lean); c.scale(1, 1 + P.breathe); fn(); rs(c); };
    // muslo encima de la espinilla: tapa mejor el escalón de la rodilla (problema 1 del paquete)
    const leg = (i) => { const g = legs[i], far = i === 1; bone(c, Pt.shin, g.knee, g.ank, far, pxs); bone(c, Pt.thigh, g.h, g.knee, far, pxs); };
    // orden de atrás adelante: brazo lejano, pierna lejana, pierna cercana, torso, cabeza, brazo cercano
    lean(() => arm(1));
    leg(1);
    leg(0);
    lean(() => {
      sv(c); c.rotate(trot); c.scale(tk, tk);
      c.drawImage(level(tp, pxb * tk).cv, -tp.a[0], -tp.a[1], tp.w, tp.h);
      // cabeza: en el cuello del torso, con la inclinación de la pose (P.tilt)
      const hk = hp.k || 1;
      c.translate(tp.neck[0] - tp.a[0], tp.neck[1] - tp.a[1]); c.rotate(P.tilt); c.scale(hk, hk);
      c.drawImage(level(hp, pxb * tk * hk).cv, -hp.a[0], -hp.a[1], hp.w, hp.h);
      rs(c);
      // brazo cercano por encima de la sisa oscura del torso
      arm(0);
      F.heldProps(c, P, arms[0], arms[1]);
    });
    rs(c);
  } catch (e) {
    while (depth > d0) rs(c);
    throw e;
  }
};

for (const id in RIGS) { try { load(id); } catch (e) { console.warn('[BUNKAAR] marioneta de ' + id + ' desactivada:', e.message); } }
})();
