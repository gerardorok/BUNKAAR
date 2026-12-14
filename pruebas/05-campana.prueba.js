// Campaña, bloque 0, jugado con la interfaz táctil en móvil: las 5 misiones, la construcción del
// pozo, la expedición a la gasolinera, la llegada de Irene y la decisión, que se conserva al recargar.
const { prueba, MOVIL } = require('./lib');
module.exports = prueba('campaña', async ({ p, ev, ok, nota, paso }) => {
  const nav = async (k) => { const sel = '#bar [data-p="' + k + '"]'; if (!(await p.isVisible(sel))) await p.tap('#navT'); await p.tap(sel); };
  const run = (min) => ev((m) => { BK.S.speed = 2; let t = 0; while (t < m) { BK.step(0.1); t += 0.1 * BK.G.MIN_PER_SEC * 3; } BK.storyTick(); }, min);
  const ms = () => ev(() => Object.fromEntries(Object.entries(BK.S.story.missions).map(([k, v]) => [k, v.state])));
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const drag = async (x0, y0, x1, y1) => { await touch('touchStart', [[x0, y0]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8]]); await p.waitForTimeout(16); } await touch('touchEnd', []); };
  await p.waitForTimeout(1200);
  await p.tap('#bsOk');
  paso('misión 1'); // m1: mirar el refugio y los recursos
  for (let i = 0; i < 4; i++) { await drag(600, 200, 450, 160); await drag(450, 160, 600, 220); }
  await p.tap('#res .chip[data-k="water"]'); await p.waitForTimeout(300); await p.tap('#sheetX');
  await run(3); const m1 = await ms(); ok(m1.b0m1 === 'done', 'misión 1 completada (' + m1.b0m1 + ')');
  paso('misión 2'); // m2: construir el pozo con la interfaz
  await nav('build'); await p.waitForTimeout(200); await p.tap('#cat .cb[data-k="pozo"]');
  const [x, y] = await ev(() => { const x = BK.CX(3) + BK.G.CW / 2, y = BK.LY(1) + BK.G.RH / 2; BK.world.centerOn(x, y); return BK.world.screenOf(x, y); });
  await p.waitForTimeout(80); await p.touchscreen.tap(x, y); await p.waitForTimeout(200);
  await p.tap('#cOk'); await p.waitForTimeout(300); await p.tap('#sheetX').catch(() => {});
  await p.tap('#speed [data-s="2"]');
  await run(150);
  const pozo = await ev(() => BK.S.rooms.find((r) => r.type === 'pozo'));
  ok(pozo && pozo.state === 'ok', 'el pozo se construye (' + (pozo && pozo.state) + ')');
  await ev((id) => BK.UI.openSheet('room', id), pozo.id); await p.waitForTimeout(200);
  const as = await p.$('#sheetB [data-as]'); nota('botón asignar en la ficha del pozo: ' + !!as); if (as) await as.tap(); await p.waitForTimeout(200); await p.tap('#sheetX').catch(() => {});
  await run(5); const m2 = await ms(); ok(m2.b0m2 === 'done', 'misión 2 completada: ' + JSON.stringify(m2) + ' ' + await ev(() => JSON.stringify(BK.activeMissions().map(({ m }) => m.objectives.map((o) => BK.objectiveOk(o, m))))));
  paso('misión 3'); // m3: archivo, mejora y asignaciones
  await nav('people'); await p.waitForTimeout(200); await p.tap('#archBtn'); await p.waitForTimeout(300);
  await p.tap('#win .ftabs [data-t="hist"]'); await p.waitForTimeout(200); await p.tap('#win .x');
  await ev(() => { const r = BK.S.rooms.find((x) => x.type === 'dorm_prov'); return BK.upgrade(r.id); }); await run(200);
  await ev(() => BK.build('taller', 0, 9)); await run(400);
  await ev(() => { const idle = BK.S.people.filter((q) => !q.room && !BK.isChild(q.id)); const rooms = BK.S.rooms.filter((r) => BK.slots(r) > BK.workers(r).length && r.state === 'ok'); for (const q of idle) { const r = rooms.find((r) => BK.slots(r) > BK.workers(r).length); if (r) BK.assign(q.id, r.id); } });
  await run(5); ok((await ms()).b0m3 === 'done', 'misión 3 completada');
  paso('misión 4'); // m4: expedición a la gasolinera con la interfaz
  await ev(() => { while (!document.querySelector('#modal').hidden) BK.UI.closeModal(); });
  await nav('missions'); await p.waitForTimeout(200);
  await p.tap('.mrow.available[data-id="gasolinera"]'); await p.waitForTimeout(400);
  await p.tap('#win .pick[data-id="ramiro"]'); await p.tap('#win .pick[data-id="mateo"]'); await p.tap('#go'); await p.waitForTimeout(200);
  await run(205); ok((await ms()).b0m4 === 'done', 'misión 4 completada (expedición)');
  paso('misión 5'); // m5: llegada de Irene y decisión
  // otros avisos (por ejemplo, una mordida durante la expedición, que depende del azar) se cierran
  // hasta que aparezca la ventana de la llegada
  for (let i = 0; i < 12 && !(await p.$('#win .opt [data-a="accept"]')); i++) { await ev(() => BK.UI.closeModal()); await p.waitForTimeout(250); }
  const lleg = await ev(() => BK.arrival() && BK.arrival().id);
  ok(lleg === 'irene', 'llega Irene (' + lleg + ')');
  nota('ventana: ' + await ev(() => (document.querySelector('#win h2') || {}).textContent + ' | botones: ' + [...document.querySelectorAll('#win [data-a]')].map((b) => b.dataset.a).join(',')));
  const inv = await p.$('#win .opt [data-a="investigate"]'); if (inv) { await inv.tap(); await p.waitForTimeout(200); }
  await p.tap('#win .opt [data-a="accept"]'); await p.waitForTimeout(300); await run(5);
  const fin = await ev(() => ({ m: BK.S.story.missions.b0m5 && BK.S.story.missions.b0m5.state, b0: BK.S.story.blocks.b0 && BK.S.story.blocks.b0.state, d: BK.S.story.decisions.llegada_irene }));
  ok(fin.m === 'done', 'misión 5 completada'); ok(fin.b0 === 'done', 'el bloque 0 queda terminado');
  ok(fin.d && fin.d.choice === 'accept', 'la decisión de aceptar a Irene queda registrada');
  paso('recarga'); // persistencia
  await ev(() => BK.save(true)); const antes = await ev(() => JSON.stringify(BK.S.story.decisions));
  await p.reload(); await p.waitForTimeout(2000);
  ok(antes === await ev(() => JSON.stringify(BK.S.story.decisions)), 'las decisiones se conservan al recargar');
  ok(await ev(() => !!BK.person('irene')), 'Irene sigue en el refugio al recargar');
}, { dispositivo: MOVIL, guia: true });
