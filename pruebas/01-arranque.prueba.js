// Arranque en PC y móvil: el juego carga, existen los fundadores y las interfaces compartidas.
const { prueba, abrir, MOVIL } = require('./lib');
const comprobar = async ({ ev, ok }) => {
  const r = await ev(() => ({
    gente: BK.S.people.map((q) => q.id),
    salas: BK.S.rooms.length,
    api: {
      portrait: typeof BK.portrait, drawPerson: typeof BK.drawPerson, drawZombie: typeof BK.drawZombie,
      moodOf: typeof BK.moodOf, workstyle: typeof BK.WORKSTYLE, centerOn: typeof (BK.world && BK.world.centerOn),
      openSheet: typeof BK.UI.openSheet, closeModal: typeof BK.UI.closeModal, on: typeof BK.on, emit: typeof BK.emit,
      save: typeof BK.save, load: typeof BK.load, step: typeof BK.step,
    },
    personajes: BK.PEOPLE.length,
  }));
  ok(r.gente.length >= 5, 'hay al menos 5 habitantes al empezar (hay ' + r.gente.length + ')');
  for (const id of ['tomasz', 'lucia', 'mateo']) ok(r.gente.includes(id), id + ' está en el refugio al empezar');
  ok(r.salas > 0, 'el refugio tiene salas');
  ok(r.personajes === 28, 'hay 28 personajes definidos (hay ' + r.personajes + ')');
  for (const [k, t] of Object.entries(r.api)) ok(t === 'function' || (k === 'workstyle' && t === 'object'), 'existe la interfaz ' + k);
};
const pc = prueba('arranque PC', comprobar);
const movil = prueba('arranque móvil', comprobar, { dispositivo: MOVIL });
module.exports = async (b) => { const a = await pc(b), m = await movil(b); return { nombre: 'arranque', comprobaciones: a.comprobaciones + m.comprobaciones, fallos: [...a.fallos, ...m.fallos.map((f) => 'móvil: ' + f)], notas: [] }; };
