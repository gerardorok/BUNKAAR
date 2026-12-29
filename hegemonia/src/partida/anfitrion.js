/* Anfitrión de la partida: reúne órdenes, llama a la IA y resuelve. En multijugador esta clase vive en el servidor:
   los clientes solo envían órdenes y mandos, y reciben el estado. */
import * as M from '../motor/index.js';
import { decide } from '../ia/estratega.js';
import { initiatives, evaluate } from '../ia/diplomatico.js';

const MAX_HUMAN_OFFERS = 3;   // ofertas nuevas de la IA que recibe un humano por turno

export class Host {
  constructor(state) {
    this.state = state;
    this.orders = {};          // órdenes planificadas de cada humano
    this.ready = new Set();
  }
  static create(config) { const h = new Host(M.newGame(config)); h.openTurn(); return h; }

  /* Comienzo de turno: las IA negocian. El orden rota para que nadie hable siempre primero. */
  openTurn() {
    const s = this.state;
    this.orders = Object.fromEntries(s.config.humans.map(h => [h, []]));
    this.ready.clear();
    if (s.over) return;
    const ids = M.aliveIds(s), offers = {};
    for (let i = 0; i < ids.length; i++) {
      const c = ids[(i + s.turn) % ids.length], st = s.countries[c];
      if (!st.ai) continue;
      for (const cmd of initiatives(s, c)) {
        if (cmd.t === 'ayuda') { this.command(c, cmd); continue; }
        const human = s.countries[cmd.to].human;
        if (human && cmd.kind !== 'paz' && (offers[cmd.to] = (offers[cmd.to] || 0) + 1) > MAX_HUMAN_OFFERS) continue;
        (st.ai.memory.asked ??= {})[cmd.to + cmd.kind] = s.turn;
        this.command(c, { t: cmd.t, to: cmd.to, kind: cmd.kind, terms: cmd.terms });
      }
    }
  }

  /* Mando diplomático inmediato. Si el destinatario es una IA, contesta en el acto. */
  command(c, cmd) {
    const s = this.state;
    if (cmd.t === 'ayuda') cmd = { ...cmd, reserved: s.countries[c].money - M.budget(s, c, this.orders[c] || []).money };
    const r = M.applyCommand(s, c, cmd);
    if (r.ok && cmd.t === 'proponer') {
      if (s.countries[cmd.to].ai) {
        const v = evaluate(s, cmd.to, r.proposal);
        const worst = [...v.factors].sort((a, b) => a[1] - b[1])[0];
        const reply = M.applyCommand(s, cmd.to, { t: 'responder', id: r.proposal.id, accept: v.score >= 0, reason: worst?.[1] < 0 ? worst[0] : null });
        r.accepted = reply.accepted; r.verdict = v;
      } else M.emit(s, 'oferta', 'diplomatica', 2, { who: [c, cmd.to], proposal: r.proposal.id, treaty: cmd.kind, terms: cmd.terms || {} }, [cmd.to]);
    }
    if (r.ok) this.prune();
    return r;
  }

  /* Órdenes planificadas del turno */
  addOrder(c, o) {
    const error = M.checkOrder(this.state, c, o, this.orders[c]);
    if (error) return { ok: false, error };
    this.orders[c].push(o);
    return { ok: true };
  }
  removeOrder(c, i) { this.orders[c].splice(i, 1); return this.prune(); }
  /* Un cambio puede invalidar órdenes que dependían de él */
  prune() {
    const dropped = [];
    for (const c in this.orders) { const r = M.sanitize(this.state, c, this.orders[c]); this.orders[c] = r.ok; dropped.push(...r.bad); }
    return dropped;
  }

  /* Un jugador da por terminado su turno; se resuelve cuando están todos (o cuando el reloj lo fuerza) */
  finish(c) { this.ready.add(c); return this.state.config.humans.every(h => this.ready.has(h) || !this.state.countries[h].alive); }

  resolve() {
    const s = this.state, plan = { ...this.orders };
    for (const c of M.aliveIds(s)) if (s.countries[c].ai) { const d = decide(s, c); plan[c] = d.orders; s.countries[c].ai.memory = d.memory; }
    const r = M.resolveTurn(s, plan);
    this.state = r.state;
    this.lastPlan = plan;
    this.openTurn();
    return r;
  }
  save() { return JSON.stringify({ state: this.state, orders: this.orders }); }
  static load(text) {
    const d = JSON.parse(text);
    if (d.state?.v !== M.VERSION) return null;
    const h = new Host(d.state); h.orders = d.orders; h.prune();
    return h;
  }
}
