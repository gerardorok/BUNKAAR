/* BUNKAAR — integración segura del retrato aprobado de Irene.
   Ninguna figura del refugio se sustituye: el motor conserva sus animaciones y estados. */
(() => {
  const BK = window.BK;
  if (!BK || typeof BK.portrait !== 'function') return;

  const basePortrait = BK.portrait;
  const src = 'img/personajes/irene/retrato.webp';
  let image = null, state = 'idle', pending = [];

  function load() {
    if (state === 'ready') return image;
    if (state === 'failed' || state === 'loading') return null;
    state = 'loading';
    const im = new Image();
    image = im;
    im.onload = () => {
      const decoded = typeof im.decode === 'function' ? im.decode() : Promise.resolve();
      Promise.resolve(decoded).then(() => {
        if (!(im.naturalWidth > 0 && im.naturalHeight > 0)) throw new Error('Retrato inválido');
        state = 'ready';
        for (const fn of pending.splice(0)) { try { fn(); } catch (_) {} }
      }).catch(() => { state = 'failed'; pending.length = 0; image = null; });
    };
    im.onerror = () => { state = 'failed'; pending.length = 0; image = null; };
    im.src = src;
    return null;
  }

  BK.ARTIMG = Object.freeze({ irene: { portrait: src, face: { x: 0.50, y: 0.43, h: 0.64 } } });

  BK.portrait = function (cv, look, opt = {}) {
    if (opt.id !== 'irene' || BK.ART_IMAGES === false || opt.blink || (opt.mood && opt.mood !== 'neutral' && opt.mood !== 'happy')) return basePortrait(cv, look, opt);
    const im = load();
    if (!im) {
      if (state === 'loading' && cv && !pending.some(fn => fn.cv === cv)) {
        const redraw = () => { if (cv.isConnected) BK.portrait(cv, look, opt); };
        redraw.cv = cv;
        pending.push(redraw);
      }
      return basePortrait(cv, look, opt);
    }
    const ratio = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
    const W = cv.clientWidth || cv.width / ratio;
    const H = cv.clientHeight || cv.height / ratio;
    if (!W || !H) return basePortrait(cv, look, opt);
    cv.width = Math.round(W * ratio);
    cv.height = Math.round(H * ratio);
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingQuality = 'high';
    const iw = im.naturalWidth, ih = im.naturalHeight, ar = W / H;
    let sw, sh, sx, sy;
    if (ar <= 0.86) {
      if (iw / ih > ar) { sh = ih; sw = ih * ar; }
      else { sw = iw; sh = iw / ar; }
      sx = Math.max(0, Math.min(iw - sw, 0.50 * iw - sw / 2));
      sy = 0;
    } else {
      sh = Math.min(ih, 0.64 * ih * 1.15);
      sw = Math.min(iw, sh * ar);
      sh = sw / ar;
      sx = Math.max(0, Math.min(iw - sw, 0.50 * iw - sw / 2));
      sy = Math.max(0, Math.min(ih - sh, 0.43 * ih - sh / 2));
    }
    if (opt.dead) c.filter = 'grayscale(1) brightness(.62)';
    c.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    c.filter = 'none';
    if (opt.hurt) { c.fillStyle = 'rgba(150,20,20,.16)'; c.fillRect(0, 0, cv.width, cv.height); }
  };
})();
