// Figuras en el refugio: cada personaje se ve de cuerpo entero y apoyado en el suelo.
// Cubre lo que 02-render no ve: una imagen que «carga» pero no dibuja nada (solo queda la sombra)
// y una figura encogida o flotando porque su lienzo no coincide con su contenido.
const { prueba } = require('./lib');
module.exports = prueba('figuras', async ({ ev, ok, nota, p }) => {
  await p.waitForTimeout(1500); // da tiempo a cargar y comprobar las ilustraciones
  const r = await ev(() => {
    const out = { invisibles: [], bajas: [], flotan: [], medidas: [] };
    const Y = 180, X = 80;
    for (const P of BK.PEOPLE) {
      if (P.id === 'tizon') continue; // el perro tiene su propio dibujo
      const cv = document.createElement('canvas'); cv.width = 160; cv.height = 200; const c = cv.getContext('2d');
      BK.drawPerson(c, X, Y, P.look || {}, { id: P.id, s: 1, dir: 1, pose: 'stand', ph: 0, child: BK.isChild ? BK.isChild(P.id) : false });
      const d = c.getImageData(0, 0, 160, 200).data, a = (x, y) => d[(y * 160 + x) * 4 + 3];
      let top = -1; for (let y = 0; y < Y - 4 && top < 0; y++) for (let x = 0; x < 160; x++) if (a(x, y) > 60) { top = y; break; }
      const alto = top < 0 ? 0 : Y - top;
      // por encima de la sombra (que ocupa unos 2,4 px alrededor de los pies) tiene que haber pies o calzado
      let apoya = false; for (let y = Y - 7; y <= Y - 3 && !apoya; y++) for (let x = X - 22; x <= X + 22; x++) if (a(x, y) > 60) { apoya = true; break; }
      out.medidas.push(P.id + ' ' + alto);
      if (alto < 8) out.invisibles.push(P.id); else if (alto < 45) out.bajas.push(P.id + ' (' + alto + ')');
      if (alto >= 8 && !apoya) out.flotan.push(P.id);
    }
    return out;
  });
  ok(!r.invisibles.length, 'todas las figuras tienen cuerpo, no solo sombra (invisibles: ' + r.invisibles.join(',') + ')');
  ok(!r.bajas.length, 'ninguna figura sale encogida (bajo 45 unidades: ' + r.bajas.join(', ') + ')');
  ok(!r.flotan.length, 'todas las figuras pisan el suelo (flotan: ' + r.flotan.join(',') + ')');
  nota('alto de pie en unidades: ' + r.medidas.join(', '));
});
