/* ¿Dice la verdad el porcentaje de éxito? En partidas de IA se ensayan ataques que no estaban previstos, contra lo que el rival
   iba a hacer de todos modos ese turno, y se compara lo anunciado con lo que pasó.
   Uso: node herramientas/calibrar.mjs [repartos por dificultad] [primer reparto] */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Host } from '../src/partida/anfitrion.js';
import * as M from '../src/motor/index.js';
import { DIFFICULTIES } from '../src/datos/balance.js';

/* Ensaya con distintas fuerzas: todo lo que hay enfrente, dos tercios y algo menos de la mitad */
const SHARE = [1, 0.7, 0.45];
export function trials(s, plan, tick, every = { war: 2, peace: 24 }) {
  const rows = [];
  for (const foe of M.aliveIds(s)) for (const to of M.controlled(s, foe)) for (const c of [...new Set(M.NEIGHBORS[to].map(n => M.controller(s, n.id)))].sort()) {
    if (c === foe || M.allied(s, c, foe)) continue;
    const war = M.atWar(s, c, foe), step = war ? every.war : every.peace;
    if ((!war && M.warCheck(s, c, foe)) || tick.n++ % step) continue;
    const share = SHARE[Math.floor(tick.n / step) % 3];
    let parts = M.NEIGHBORS[to].filter(n => M.controller(s, n.id) === c).map(n => ({ from: n.id, sea: n.sea, n: Math.floor((s.provinces[n.id].troops - 1) * share) })).filter(x => x.n > 0);
    if (parts.some(x => !x.sea)) parts = parts.filter(x => !x.sea);
    if (!parts.length) continue;
    const o = M.odds(s, c, to, parts), rich = M.clone(s); rich.countries[c].res += 99;
    const mine = [...(war ? [] : [{ t: 'guerra', target: foe }]), ...parts.map(x => ({ t: 'atacar', from: x.from, to, n: x.n }))];
    const fight = M.resolveTurn(rich, { ...plan, [c]: mine }).events.find(e => e.kind === 'batalla' && e.prov === to && e.team.includes(c));
    if (fight) rows.push({ war, odds: o.odds, win: +fight.win, close: o.win && o.need <= o.max });
  }
  return rows;
}
export function play({ difficulty, variant }, every) {
  const h = Host.create({ humans: [], difficulty, variant: variant % 9, start: ['normales', 'abundantes', 'escasos'][Math.floor(variant / 9) % 3] }), tick = { n: variant }, rows = [];
  while (!h.state.over) { const s = h.state; h.resolve(); rows.push(...trials(s, h.lastPlan, tick, every)); }
  return rows;
}

if (!isMainThread) parentPort.postMessage(workerData.flatMap(j => play(j)));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +(process.argv[2] || 9), from = +(process.argv[3] || 0), jobs = Object.keys(DIFFICULTIES).flatMap(difficulty => Array.from({ length: n }, (_, i) => ({ difficulty, variant: from + i })));
  const cores = Math.min(os.availableParallelism(), jobs.length);
  const R = (await Promise.all(Array.from({ length: cores }, (_, i) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: jobs.filter((_, k) => k % cores === i) }); w.on('message', ok); w.on('error', no); })))).flat();
  const table = rows => { const g = {}; for (const r of rows) { const k = r.odds >= 0.95 ? '95–98 %' : r.odds >= 0.9 ? '90–94 %' : `${String(Math.floor(r.odds * 10) * 10).padStart(2, '0')}–${Math.floor(r.odds * 10) * 10 + 9} %`; (g[k] ??= []).push(r); } return Object.fromEntries(Object.entries(g).sort().map(([k, l]) => [k, { ataques: l.length, anunciado: (100 * l.reduce((a, r) => a + r.odds, 0) / l.length).toFixed(0) + ' %', real: (100 * l.reduce((a, r) => a + r.win, 0) / l.length).toFixed(0) + ' %' }])); };
  console.log(`${R.length} ataques ensayados en ${jobs.length} partidas`);
  console.log('En guerra'); console.table(table(R.filter(r => r.war)));
  console.log('Por sorpresa'); console.table(table(R.filter(r => !r.war)));
}
