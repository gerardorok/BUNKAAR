/* BUNKAAR — retratos ilustrados aprobados por el director creativo.
   Solo cambia BK.portrait de los personajes de BK.ARTIMG. Las figuras del refugio, Tizón y el resto
   del elenco siguen con el dibujo del motor.

   Para añadir un retrato aprobado:
     1. guardar la imagen en img/personajes/<id>/retrato.webp (o .png), 960×1200, cara en el tercio superior;
     2. añadir una entrada en RETRATOS con la ruta y el centro de la cara (para encuadrar las miniaturas);
     3. ejecutar node pruebas/ejecutar.js (17-retratos comprueba que el retrato se ve y no se cambia de estilo).

   Comportamiento:
   - La imagen se precarga al arrancar. Hasta que está lista, y si no se puede usar, se dibuja el retrato del motor.
   - Una imagen solo se acepta si se decodifica y además pinta píxeles en una prueba de 24×24.
     Un WebP truncado puede «cargar» sin dibujar nada; así se evita un retrato vacío.
   - El mismo retrato se usa con cualquier ánimo y al parpadear, para no mezclar dos estilos del mismo
     personaje. El ánimo sigue visible en la interfaz (texto de estado). Muerto: gris. Herido: velo rojo. */
(() => {
const BK = window.BK;
if (!BK || typeof BK.portrait !== 'function') return;

// Irene vuelve a su dibujo de cómic original por decisión del director creativo.
// La ilustración se conserva en img/personajes/irene/retrato.webp por si se recupera:
//   irene: { src: 'img/personajes/irene/retrato.webp', face: { x: 0.50, y: 0.43, h: 0.64 } }
const RETRATOS = {};
BK.ARTIMG = RETRATOS;

/* ---------- carga y validación ---------- */
const IMGS = {}; // id -> { im, estado: 'cargando' | 'lista' | 'rota', espera: [funciones] }
function pinta(im) {
  try {
    const k = document.createElement('canvas'); k.width = k.height = 24;
    const g = k.getContext('2d'); g.drawImage(im, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 8) return true;
    return false;
  } catch (e) { return true; } // si el navegador no deja comprobarlo, no se descarta
}
function cargar(id) {
  let e = IMGS[id];
  if (e) return e;
  e = IMGS[id] = { im: new Image(), estado: 'cargando', espera: [] };
  const lista = () => { e.estado = 'lista'; for (const f of e.espera.splice(0)) { try { f(); } catch (er) { /* lienzo retirado */ } } };
  const rota = () => { e.estado = 'rota'; e.espera.length = 0; };
  e.im.onload = () => { (e.im.decode ? e.im.decode() : Promise.resolve()).then(() => (e.im.naturalWidth && pinta(e.im) ? lista() : rota()), rota); };
  e.im.onerror = rota;
  e.im.src = RETRATOS[id].src;
  return e;
}
for (const id in RETRATOS) cargar(id); // precarga
BK.artImgReady = (id) => !!(IMGS[id] && IMGS[id].estado === 'lista');

/* ---------- dibujo ---------- */
const basePortrait = BK.portrait;
BK.portrait = function (cv, L, opt = {}) {
  const id = opt.id, a = id && RETRATOS[id];
  if (!a || BK.ART_IMAGES === false) return basePortrait(cv, L, opt);
  const e = cargar(id);
  if (e.estado === 'cargando') {
    if (cv && !e.espera.some((f) => f.cv === cv)) { const f = () => { if (cv.isConnected) BK.portrait(cv, L, opt); }; f.cv = cv; e.espera.push(f); }
    return basePortrait(cv, L, opt);
  }
  if (e.estado !== 'lista') return basePortrait(cv, L, opt);
  const r = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
  const W = cv.clientWidth || cv.width / r, H = cv.clientHeight || cv.height / r;
  if (!W || !H) return basePortrait(cv, L, opt);
  cv.width = Math.round(W * r); cv.height = Math.round(H * r);
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high';
  const im = e.im, iw = im.naturalWidth, ih = im.naturalHeight, ar = W / H, f = a.face;
  let sw, sh, sx, sy;
  if (ar <= 0.86) { // busto: llenar el lienzo conservando la proporción
    if (iw / ih > ar) { sh = ih; sw = ih * ar; } else { sw = iw; sh = iw / ar; }
    sx = Math.max(0, Math.min(iw - sw, f.x * iw - sw / 2)); sy = 0;
  } else { // miniatura casi cuadrada: encuadre de la cara
    sh = Math.min(ih, f.h * ih * 1.15); sw = Math.min(iw, sh * ar); sh = sw / ar;
    sx = Math.max(0, Math.min(iw - sw, f.x * iw - sw / 2)); sy = Math.max(0, Math.min(ih - sh, f.y * ih - sh / 2));
  }
  if (opt.dead) c.filter = 'grayscale(1) brightness(.62)';
  c.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  c.filter = 'none';
  if (opt.hurt || opt.mood === 'hurt') { c.fillStyle = 'rgba(150,20,20,.16)'; c.fillRect(0, 0, cv.width, cv.height); }
};
})();
