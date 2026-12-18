// Marioneta ilustrada de Irene (art-sprites.js): las piezas se precargan y sustituyen al dibujo por código
// solo en las poses de perfil; sentada, tumbada y trepando siguen con el dibujo por código; los demás
// personajes no cambian; piezas ausentes, dañadas o un fallo al dibujar vuelven al dibujo por código
// sin romper el juego; no se crean lienzos por fotograma.
const { prueba } = require('./lib');
module.exports = prueba('marioneta', async ({ ev, ok, nota, p }) => {
  await p.waitForFunction(() => BK.spriteRigReady && BK.spriteRigReady('irene'), null, { timeout: 8000 }).catch(() => {});
  const r = await ev(async () => {
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 220;
    const c = cv.getContext('2d');
    const firma = (id, o) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 160, 220); BK.drawPerson(c, 80, 200, BK.PERSON[id].look, Object.assign({ id, s: 1.8, ph: 0.6, dir: 1, live: true }, o)); return cv.toDataURL(); };
    const pix = () => { const d = c.getImageData(0, 0, 160, 220).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n; };
    const comparar = (id, o) => { BK.SPRITE_RIG = true; BK.FIG.flush(); const a = firma(id, o), pa = pix(); BK.SPRITE_RIG = false; BK.FIG.flush(); const b = firma(id, o); BK.SPRITE_RIG = true; BK.FIG.flush(); return { distinto: a !== b, pix: pa }; };
    const out = { lista: BK.spriteRigReady('irene') };
    out.poses = {};
    for (const [pose, work] of [['stand'], ['walk'], ['run'], ['work', 'tool'], ['work', 'carry'], ['talk']]) out.poses[pose + (work ? ':' + work : '')] = comparar('irene', { pose, work });
    out.sinPiezas = {};
    for (const pose of ['sit', 'lie', 'climb']) out.sinPiezas[pose] = comparar('irene', { pose });
    out.otros = ['tomasz', 'lucia', 'ramiro'].filter((id) => comparar(id, { pose: 'walk' }).distinto);
    out.izquierda = (BK.SPRITE_RIG = true, firma('irene', { pose: 'walk', dir: -1 })) !== firma('irene', { pose: 'walk', dir: 1 }) && pix() > 1500;
    out.emociones = ['tired', 'fear', 'joy'].filter((emo) => firma('irene', { pose: 'stand', emo }) !== firma('irene', { pose: 'stand' }));
    // sin lienzos nuevos por fotograma
    const orig = document.createElement.bind(document); let n = 0;
    document.createElement = (t, ...a) => { if (String(t).toLowerCase() === 'canvas') n++; return orig(t, ...a); };
    for (let i = 0; i < 60; i++) BK.drawPerson(c, 80, 200, BK.PERSON.irene.look, { id: 'irene', s: 1.8, ph: i * 0.1, pose: 'walk', live: true });
    document.createElement = orig; out.lienzosPorFotograma = n;
    // piezas ausentes y dañadas para otros personajes → dibujo por código
    const base = BK.SPRITE_RIGS.irene;
    // archivo ausente: se simula el error de carga sin pedirlo al servidor (un 404 real ensucia la consola)
    BK.SPRITE_RIGS.lucia = { dir: 'img/personajes/lucia/rig/', parts: base.parts };
    BK.SPRITE_RIGS.yusuf = { dir: 'data:image/png;base64,', parts: { torso: Object.assign({}, base.parts.torso, { file: 'AAAAAAAA' }) } };
    const antesL = comparar('lucia', { pose: 'walk' }), antesY = comparar('yusuf', { pose: 'walk' });
    const Img = window.Image;
    window.Image = function () { const im = new Img(); Object.defineProperty(im, 'src', { set(v) { setTimeout(() => im.onerror && im.onerror(new Event('error')), 10); }, get() { return ''; } }); return im; };
    BK.spriteRigLoad('lucia'); window.Image = Img; BK.spriteRigLoad('yusuf');
    await new Promise((res) => setTimeout(res, 1500));
    out.ausente = { lista: BK.spriteRigReady('lucia'), igual: !comparar('lucia', { pose: 'walk' }).distinto && !antesL.distinto };
    out.danada = { lista: BK.spriteRigReady('yusuf'), igual: !comparar('yusuf', { pose: 'walk' }).distinto && !antesY.distinto };
    delete BK.SPRITE_RIGS.lucia; delete BK.SPRITE_RIGS.yusuf;
    // un fallo al cargar (registro corrupto) y un fallo al dibujar no rompen la figura: se dibuja por código
    const warn = console.warn; console.warn = () => {};
    const t = base.parts.torso; base.parts.torso = null; BK.spriteRigLoad('irene'); base.parts.torso = t;
    out.falloCarga = { desactivada: !BK.spriteRigReady('irene'), igual: !comparar('irene', { pose: 'walk' }).distinto };
    BK.spriteRigLoad('irene'); await new Promise((res) => setTimeout(res, 1500));
    const sano = BK.spriteRigReady('irene'), hp = BK.FIG.heldProps;
    BK.FIG.heldProps = () => { throw new Error('fallo simulado'); };
    let roto = null; try { firma('irene', { pose: 'walk' }); roto = pix(); } catch (e) { roto = 'excepción: ' + e.message; }
    const mt = c.getTransform(); BK.FIG.heldProps = hp; console.warn = warn;
    out.fallo = { antes: sano, pix: roto, desactivada: !BK.spriteRigReady('irene'), lienzoIntacto: mt.a === 1 && mt.d === 1 && mt.e === 0 && mt.f === 0 };
    BK.spriteRigLoad('irene');
    await new Promise((res) => setTimeout(res, 1500));
    out.recuperada = BK.spriteRigReady('irene');
    return out;
  });
  ok(r.lista, 'las piezas de Irene se precargan al arrancar');
  const malas = Object.entries(r.poses).filter(([, v]) => !v.distinto || v.pix < 1500).map(([k]) => k);
  ok(!malas.length, 'de pie, caminando, corriendo, trabajando y hablando se dibuja con las piezas (fallan: ' + malas.join(',') + ')');
  const sp = Object.entries(r.sinPiezas).filter(([, v]) => v.distinto).map(([k]) => k);
  ok(!sp.length, 'sentada, tumbada y trepando siguen con el dibujo por código (cambian: ' + sp.join(',') + ')');
  ok(!r.otros.length, 'los demás personajes no cambian (cambian: ' + r.otros.join(',') + ')');
  ok(r.izquierda, 'mirando a la izquierda la figura se voltea y se dibuja');
  ok(r.emociones.length === 3, 'cansancio, miedo y alegría cambian la postura de la marioneta (' + r.emociones.join(',') + ')');
  ok(r.lienzosPorFotograma === 0, 'no se crean lienzos por fotograma (' + r.lienzosPorFotograma + ')');
  ok(!r.ausente.lista && r.ausente.igual, 'piezas ausentes: se queda el dibujo por código (' + JSON.stringify(r.ausente) + ')');
  ok(!r.danada.lista && r.danada.igual, 'piezas dañadas: se queda el dibujo por código (' + JSON.stringify(r.danada) + ')');
  ok(r.falloCarga.desactivada && r.falloCarga.igual, 'una pieza mal definida desactiva la marioneta y queda el dibujo por código (' + JSON.stringify(r.falloCarga) + ')');
  ok(r.fallo.antes && typeof r.fallo.pix === 'number' && r.fallo.pix > 1500 && r.fallo.desactivada && r.fallo.lienzoIntacto, 'un fallo al dibujar desactiva la marioneta, la figura sigue dibujándose y el lienzo queda intacto (' + JSON.stringify(r.fallo) + ')');
  ok(r.recuperada, 'al recargar las piezas la marioneta vuelve');
  nota('poses con piezas: ' + Object.keys(r.poses).join(', '));
});
