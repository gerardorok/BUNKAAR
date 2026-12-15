/* BUNKAAR — arte ilustrado (v0.15, prototipo).
   Si un personaje tiene ilustraciones en img/personajes/<id>/, se usan en lugar del dibujo procedural:
     retrato.svg            busto grande (proporción 4:5), para la ficha y los diálogos
     neutral|preocupada|enojada|cansada.webp   primer plano de la cara por expresión (opcional)
     figura.svg              cuerpo entero con fondo transparente, para el refugio y la escena en directo
   Lo que no tenga ilustración sigue con el arte procedural, así se puede ir sustituyendo personaje a personaje.
   La lista está en BK.ARTIMG; cada entrada dice dónde está la cara (para encuadrar miniaturas)
   y hacia dónde mira la figura (para voltearla según la dirección de la marcha). */
(() => {
const BK = window.BK;
const DIR = 'img/personajes/';
BK.ARTIMG = {
  // Única ilustración nueva con aprobación artística.
  // El resto conserva el render procedural anterior hasta tener arte individual aprobado.
  irene: {
    face: { x: 0.50, y: 0.43, h: 0.64 },
    expr: ['neutral', 'preocupada', 'enojada', 'cansada'],
    ext: 'webp',
    fig: { faces: 1, h: 1.0 }
  }
};
// estado de ánimo del juego -> expresión ilustrada
const MOOD2EXPR = { neutral: 'neutral', happy: 'neutral', sad: 'preocupada', afraid: 'preocupada', tense: 'preocupada', angry: 'enojada', tired: 'cansada', hurt: 'cansada' };

/* ---------- carga perezosa de imágenes ---------- */
const IMGS = new Map(), WAIT = new Map();
function img(src, cb) {
  let e = IMGS.get(src);
  if (e && e.ok) return e.im;
  if (!e) {
    const im = new Image(); e = { im, ok: false, bad: false }; IMGS.set(src, e);
    im.onload = () => {
      // onload no garantiza que el decodificador pueda dibujar el archivo.
      const decoded = typeof im.decode === 'function' ? im.decode() : Promise.resolve();
      Promise.resolve(decoded).then(() => {
        if (!(im.naturalWidth > 0 && im.naturalHeight > 0)) throw new Error('Imagen sin dimensiones');
        e.ok = true;
        for (const f of WAIT.get(src) || []) try { f(); } catch (er) { /* lienzo retirado */ }
        WAIT.delete(src);
      }).catch(() => { e.bad = true; WAIT.delete(src); });
    };
    im.onerror = () => { e.bad = true; WAIT.delete(src); };
    im.src = src;
  }
  if (cb && !e.bad) { const w = WAIT.get(src) || []; w.push(cb); WAIT.set(src, w); }
  return null;
}
BK.artImgReady = (id) => { const a = BK.ARTIMG[id]; if (!a) return false; const e = IMGS.get(DIR + id + '/retrato.' + (a.ext || 'svg')); return !!(e && e.ok); };
// precarga de lo que exista, para que la primera pantalla ya salga ilustrada
for (const id in BK.ARTIMG) { const ext = BK.ARTIMG[id].ext || 'svg'; img(DIR + id + '/retrato.' + ext); img(DIR + id + '/figura.' + ext); for (const x of BK.ARTIMG[id].expr || []) img(DIR + id + '/' + x + '.' + ext); }

/* ---------- retratos ---------- */
const basePortrait = BK.portrait;
function drawCover(cv, im, opt, a, isExpr) {
  const r = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
  const W = cv.clientWidth || cv.width / r, H = cv.clientHeight || cv.height / r;
  cv.width = Math.round(W * r); cv.height = Math.round(H * r);
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high';
  const iw = im.naturalWidth, ih = im.naturalHeight, ar = W / H;
  let sw, sh, sx, sy;
  if (isExpr || ar <= 0.86) { // busto: llenar el lienzo conservando la proporción
    if (iw / ih > ar) { sh = ih; sw = ih * ar; } else { sw = iw; sh = iw / ar; }
    const fx = isExpr ? 0.5 : a.face.x; sx = Math.max(0, Math.min(iw - sw, fx * iw - sw / 2)); sy = isExpr ? (ih - sh) / 2 : 0;
  } else { // miniatura casi cuadrada: encuadre de la cara
    sh = Math.min(ih, a.face.h * ih * 1.15); sw = Math.min(iw, sh * ar); sh = sw / ar;
    sx = Math.max(0, Math.min(iw - sw, a.face.x * iw - sw / 2)); sy = Math.max(0, Math.min(ih - sh, a.face.y * ih - sh / 2));
  }
  if (opt.dead) c.filter = 'grayscale(1) brightness(.62)';
  c.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  c.filter = 'none';
  if (opt.hurt) { c.fillStyle = 'rgba(150,20,20,.16)'; c.fillRect(0, 0, cv.width, cv.height); }
}
BK.portrait = function (cv, L, opt = {}) {
  const id = opt.id, a = id && BK.ARTIMG[id];
  if (!a || BK.ART_IMAGES === false) return basePortrait(cv, L, opt);
  const W = cv.clientWidth || cv.width, H = cv.clientHeight || cv.height; if (!W || !H) return;
  const ex = MOOD2EXPR[opt.mood || 'neutral'];
  const small = Math.max(W, H) < 150;
  // la expresión ilustrada se usa si existe y el ánimo no es neutro, o en miniaturas (es un primer plano)
  const useExpr = (a.expr || []).includes(ex) && (ex !== 'neutral' || small);
  const src = DIR + id + '/' + (useExpr ? ex + '.' + (a.ext || 'svg') : 'retrato.' + (a.ext || 'svg'));
  const redraw = () => { if (cv.isConnected) BK.portrait(cv, L, opt); };
  const im = img(src, redraw);
  if (im) { drawCover(cv, im, opt, a, useExpr); return; }
  const e = IMGS.get(src); if (e && e.bad && useExpr) { const im2 = img(DIR + id + '/retrato.' + (a.ext || 'svg'), redraw); if (im2) { drawCover(cv, im2, opt, a, false); return; } }
  basePortrait(cv, L, opt); // mientras carga
};

/* ---------- figuras del refugio ---------- */
const baseDraw = BK.drawPerson;
const ADULT_H = 76; // alto de una figura adulta procedural, en unidades del mundo
BK.drawPerson = function (c, x, y, L, o = {}) {
  const id = o.id, a = id && BK.ARTIMG[id];
  if (!a || !a.fig || o.zombie || BK.ART_IMAGES === false || (o.pose || 'stand') !== 'stand' || o.infected || o.infection || o.pale) return baseDraw(c, x, y, L, o);
  const im = img(DIR + id + '/figura.' + (a.ext || 'svg'));
  if (!im) return baseDraw(c, x, y, L, o);
  const s = o.s || 1, pz = o.pose || 'stand', ph = o.ph || 0, dir = o.dir || 1;
  const H = ADULT_H * (a.fig.h || 1) * (o.child ? 0.78 : 1), W = H * im.naturalWidth / im.naturalHeight;
  // movimiento: balanceo al andar o correr, respiración en reposo, inclinación al trabajar
  let bob = 0, tilt = 0, sy = 1;
  if (pz === 'walk' || pz === 'run') { const k = pz === 'run' ? 1.8 : 1; bob = -Math.abs(Math.sin(ph * 2)) * 1.6 * k; tilt = Math.sin(ph * 2) * 0.03 * k + 0.04 * k; }
  else if (pz === 'work') { tilt = 0.08 + Math.sin(ph * 3) * 0.04; }
  else if (pz === 'cheer') { bob = -Math.abs(Math.sin(ph * 4)) * 3; }
  else if (pz === 'sit') { sy = 0.82; }
  else sy = 1 + Math.sin(ph * 1.6) * 0.006;
  c.save(); c.translate(x, y);
  if (pz === 'lie') c.rotate(-Math.PI / 2 * (dir > 0 ? 1 : -1));
  c.scale(s, s);
  // sombra en el suelo
  if (pz !== 'lie' && pz !== 'climb') { c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(0, 0, W * 0.42, 2.4, 0, 0, 7); c.fill(); }
  c.translate(0, bob); c.rotate(tilt * dir); c.scale((dir * (a.fig.faces || 1)) < 0 ? -1 : 1, sy);
  c.imageSmoothingQuality = 'high';
  c.drawImage(im, -W / 2, -H, W, H);
  c.restore();
};


})();
