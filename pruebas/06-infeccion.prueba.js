// Infección: una mordida genera el evento de decisión, la carga viral evoluciona con el tiempo y,
// si el infectado muere, se convierte en errante (amenaza dentro del refugio) que el refugio resuelve.
const { prueba, MOVIL } = require('./lib');
module.exports = prueba('infección', async ({ ev, ok, nota }) => {
  const r = await ev(() => {
    const S = BK.S; S.res.food = 999; S.res.water = 999;
    const id = S.people.find((p) => !BK.isChild(p.id) && p.id !== 'tomasz').id;
    BK.expose(id, 'corredor', 'en una prueba', 'mordida', true);
    const evt = BK.eventQueue().find((e) => e.id.startsWith('infeccion'));
    const opciones = evt ? evt.choices.map((c) => c.id) : [];
    const res = evt ? BK.resolveEvent(evt.id, 'vigilar') : null;
    S.speed = 2; let crisis = false, cargaMax = 0, etapas = new Set(), t0 = S.time;
    for (let i = 0; i < 20000 && BK.person(id); i++) {
      BK.step(0.1); const q = BK.person(id);
      if (q && q.inf) { cargaMax = Math.max(cargaMax, q.inf.load); etapas.add(BK.infStageText(q)); }
      const c = BK.eventQueue().find((e) => e.id.startsWith('crisis'));
      if (c && !crisis) { crisis = true; BK.resolveEvent(c.id, 'acompanar'); }
    }
    const murio = !BK.person(id), errantes = S.walkers.length;
    for (let i = 0; i < 6000 && S.walkers.length; i++) BK.step(0.1);
    return { id, evt: !!evt, opciones, res, crisis, cargaMax, etapas: [...etapas], murio, errantes, errantesDespues: S.walkers.length, horas: Math.round((S.time - t0) / 60) };
  });
  ok(r.evt, 'la mordida genera un evento de infección');
  ok(r.opciones.includes('vigilar'), 'el evento ofrece la opción «vigilar» (' + r.opciones.join(',') + ')');
  ok(r.cargaMax > 0, 'la carga viral sube (máx. ' + Math.round(r.cargaMax) + ')');
  ok(r.etapas.length >= 2, 'el infectado pasa por varias etapas (' + r.etapas.join(' → ') + ')');
  if (r.murio) { ok(r.errantes > 0, 'al morir infectado aparece un errante'); ok(r.errantesDespues === 0, 'el refugio acaba con el errante'); }
  nota(r.id + ': ' + (r.murio ? 'muere y se convierte' : 'sobrevive') + ' tras ' + r.horas + ' h; crisis: ' + r.crisis);
}, { dispositivo: MOVIL });
