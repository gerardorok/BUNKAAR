// Retratos ilustrados (art-images.js): el retrato aprobado se precarga y se ve; el mismo personaje no
// cambia de estilo al parpadear ni con el ánimo; una imagen dañada o ausente vuelve al retrato del motor
// en lugar de dejar el lienzo vacío; Irene está en la partida desde el inicio.
// Irene usa ahora su dibujo de cómic (decisión del director creativo); el mecanismo se prueba registrando
// su ilustración guardada solo durante la prueba.
const { prueba } = require('./lib');
module.exports = prueba('retratos', async ({ ev, ok, nota, p }) => {
  await p.waitForTimeout(1200); // precarga
  const r = await ev(async () => {
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; document.body.append(host);
    const lienzo = (w, h) => { const cv = document.createElement('canvas'); cv.style.cssText = `width:${w}px;height:${h}px`; host.append(cv); return cv; };
    const pix = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n; };
    const firma = (cv) => cv.toDataURL();
    const dib = (id, o = {}) => { const cv = lienzo(160, 200); BK.portrait(cv, BK.PERSON[id].look, Object.assign({ id }, o)); return cv; };
    const out = { ids: Object.keys(BK.ARTIMG || {}) };
    out.ireneInicio = !!BK.person('irene');
    // por defecto Irene se dibuja con el motor (estilo cómic, como el resto del elenco)
    { const a = dib('irene'); BK.ART_IMAGES = false; const m = dib('irene'); BK.ART_IMAGES = true; out.ireneComic = firma(a) === firma(m) && pix(a) > 10000; }
    // mecanismo: se registra la ilustración guardada solo para esta prueba
    BK.ARTIMG.irene = { src: 'img/personajes/irene/retrato.webp', face: { x: 0.50, y: 0.43, h: 0.64 } };
    dib('irene'); await new Promise((res) => setTimeout(res, 1200));
    out.lista = BK.artImgReady && BK.artImgReady('irene');
    // ilustrado frente al motor: con ART_IMAGES=false se dibuja el retrato del motor
    const ilu = dib('irene'); BK.ART_IMAGES = false; const motor = dib('irene'); BK.ART_IMAGES = true;
    out.distintoDelMotor = firma(ilu) !== firma(motor); out.pixIlu = pix(ilu);
    // mismo estilo con parpadeo y con cualquier ánimo (herida solo añade un velo: se compara sin él)
    const base = firma(ilu);
    out.parpadeoIgual = firma(dib('irene', { blink: true })) === base;
    out.animosDistintos = ['happy', 'sad', 'afraid', 'tense', 'angry', 'tired'].filter((m) => firma(dib('irene', { mood: m })) !== base);
    out.muertoConContenido = pix(dib('irene', { dead: true })) > 1000;
    const mini = lienzo(44, 44); BK.portrait(mini, BK.PERSON.irene.look, { id: 'irene' }); out.miniPix = pix(mini);
    // respaldo: un retrato registrado con una imagen truncada y otro con datos que no son una imagen
    const bytes = new Uint8Array(await (await fetch(BK.ARTIMG.irene.src)).arrayBuffer());
    const roto = URL.createObjectURL(new Blob([bytes.slice(0, Math.floor(bytes.length * 0.6))], { type: 'image/webp' }));
    BK.ARTIMG.lucia = { src: roto, face: { x: 0.5, y: 0.4, h: 0.6 } };
    BK.ARTIMG.yusuf = { src: 'data:image/webp;base64,AAAAAAAA', face: { x: 0.5, y: 0.4, h: 0.6 } };
    for (const id of ['lucia', 'yusuf']) dib(id); // dispara la carga
    await new Promise((res) => setTimeout(res, 1200));
    out.respaldo = {};
    for (const id of ['lucia', 'yusuf']) {
      const cv = dib(id); BK.ART_IMAGES = false; const m = dib(id); BK.ART_IMAGES = true;
      out.respaldo[id] = { pix: pix(cv), igualAlMotor: firma(cv) === firma(m) };
    }
    delete BK.ARTIMG.lucia; delete BK.ARTIMG.yusuf; delete BK.ARTIMG.irene;
    return out;
  });
  ok(r.ireneInicio, 'Irene está en el refugio desde el inicio de la partida');
  ok(!r.ids.includes('irene') && r.ireneComic, 'Irene usa su dibujo de cómic original (sin retrato ilustrado registrado)');
  ok(r.lista, 'un retrato ilustrado registrado se carga y queda listo');
  ok(r.distintoDelMotor && r.pixIlu > 10000, 'el retrato ilustrado se dibuja (distinto del dibujo del motor, ' + r.pixIlu + ' píxeles)');
  ok(r.parpadeoIgual, 'al parpadear no aparece la cara del motor');
  ok(!r.animosDistintos.length, 'con cualquier ánimo se mantiene el retrato ilustrado (cambian: ' + r.animosDistintos.join(',') + ')');
  ok(r.muertoConContenido && r.miniPix > 500, 'retrato de muerta y miniatura con contenido');
  ok(r.respaldo.lucia.pix > 1000 && r.respaldo.lucia.igualAlMotor, 'una imagen dañada vuelve al retrato del motor, no queda vacío (' + JSON.stringify(r.respaldo.lucia) + ')');
  ok(r.respaldo.yusuf.pix > 1000 && r.respaldo.yusuf.igualAlMotor, 'un archivo que no es una imagen vuelve al retrato del motor (' + JSON.stringify(r.respaldo.yusuf) + ')');
  nota('retratos ilustrados registrados: ' + r.ids.join(', '));
});
