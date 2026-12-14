// Interfaz en PC y móvil: se abren todos los paneles de la barra, la ficha de cada habitante y de
// cada sala, el archivo, la preparación de una expedición, una comunidad y el menú. Sin errores y con
// contenido visible. Es la prueba principal para cambios de presentación de la interfaz.
const { prueba, MOVIL } = require('./lib');
const comprobar = async ({ p, ev, ok, nota, paso }) => {
  const paneles = await ev(() => [...document.querySelectorAll('#bar [data-p]')].map((b) => b.dataset.p));
  ok(paneles.length >= 8, 'la barra tiene al menos 8 paneles (' + paneles.join(',') + ')');
  const vacios = [];
  for (const k of paneles) {
    paso('panel ' + k);
    const n = await ev((k) => { BK.UI.closeSheet && BK.UI.closeSheet(); for (let i = 0; i < 4; i++) BK.UI.closeModal(); BK.UI.openSheet(k); const s = document.querySelector('#sheetB') || document.querySelector('#sheet'); return s ? s.innerText.trim().length : -1; }, k);
    await p.waitForTimeout(120);
    if (!(n > 0)) vacios.push(k);
  }
  ok(!vacios.length, 'todos los paneles muestran contenido (vacíos: ' + vacios.join(',') + ')');
  paso('fichas');
  const f = await ev(() => {
    const vac = [];
    for (const q of BK.S.people) { BK.UI.openSheet('person', q.id); const s = document.querySelector('#sheetB'); if (!s || !s.innerText.includes(BK.PERSON[q.id].name)) vac.push(q.id); }
    for (const r of BK.S.rooms) { BK.UI.openSheet('room', r.id); const s = document.querySelector('#sheetB'); if (!s || s.innerText.trim().length < 5) vac.push('sala ' + r.type); }
    BK.UI.closeSheet(); return vac;
  });
  ok(!f.length, 'las fichas de habitantes y salas se abren con su contenido (fallan: ' + f.join(',') + ')');
  paso('ventanas');
  const v = await ev(() => {
    const out = {}, txt = () => { const w = document.querySelector('#win'); return w && !document.querySelector('#modal').hidden ? w.innerText.trim().length : 0; };
    BK.UI.openArchive(); out.archivo = txt(); BK.UI.closeModal();
    const m = BK.EXPEDITIONS.find((x) => BK.expStatus(x).state === 'available'); if (m) { BK.UI.openExpedition(m.id); out.expedicion = txt(); BK.UI.closeModal(); }
    const c = BK.comms()[0]; if (c && BK.UI.openComm) { c.known = true; BK.UI.openComm(c.id); out.comunidad = txt(); BK.UI.closeModal(); }
    BK.UI.openSheet('menu'); const s = document.querySelector('#sheetB'); out.menu = s ? s.innerText.trim().length : 0; BK.UI.closeSheet();
    return out;
  });
  for (const [k, n] of Object.entries(v)) ok(n > 0, 'se abre la ventana ' + k);
  nota(paneles.length + ' paneles, ventanas: ' + Object.keys(v).join(','));
};
const pc = prueba('interfaz PC', comprobar);
const movil = prueba('interfaz móvil', comprobar, { dispositivo: MOVIL });
module.exports = async (b) => { const a = await pc(b), m = await movil(b); return { nombre: 'interfaz', comprobaciones: a.comprobaciones + m.comprobaciones, fallos: [...a.fallos, ...m.fallos.map((f) => 'móvil: ' + f)], notas: a.notas }; };
