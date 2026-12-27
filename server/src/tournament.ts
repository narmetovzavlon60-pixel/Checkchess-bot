import express, { Express } from 'express';
import { notify } from './notify';
import { db, user, hasDb } from './profile';

type Pair = { a: number; b: number; code: string; result: 0 | 1 | 'draw' | null };
type Tour = { id: string; game: string; owner: number; players: { id: number; name: string }[]; started: boolean; pairs: Pair[] };
const tours = new Map<string, Tour>();
if (hasDb) db('tournaments?limit=500').then((rows) => rows.forEach((r) => { if (Array.isArray(r.data.pairs)) tours.set(r.id, r.data); })).catch((e) => console.error(e));

const save = async (t: Tour) => { if (hasDb) await db('tournaments', { id: t.id, data: t }); tours.set(t.id, t); };
const rand = (n: number) => Math.random().toString(36).slice(2, 2 + n).toUpperCase().padEnd(n, '0');

export function match(code: string) {
  for (const t of tours.values()) {
    const pair = t.pairs.find((p) => p.code === code);
    if (pair) return { t, pair, ids: [t.players[pair.a].id, t.players[pair.b].id] };
  }
}
export async function record(code: string, winner: number | null) {
  const m = match(code);
  if (!m || m.pair.result !== null) return;
  m.pair.result = winner === null ? 'draw' : winner === m.ids[0] ? 0 : 1;
  await save(m.t).catch((e) => console.error(e));
}
function view(t: Tour, me: number) {
  const points = t.players.map((_, i) => t.pairs.reduce((s, p) => s + (p.result === 'draw' && (p.a === i || p.b === i) ? 0.5 : (p.result === 0 && p.a === i) || (p.result === 1 && p.b === i) ? 1 : 0), 0));
  const mine = t.players.findIndex((p) => p.id === me);
  return {
    id: t.id, game: t.game, started: t.started, owner: t.owner === me, joined: mine >= 0,
    table: t.players.map((p, i) => ({ name: p.name, points: points[i] })).sort((x, y) => y.points - x.points),
    games: t.pairs.filter((p) => p.a === mine || p.b === mine).map((p) => ({
      rival: t.players[p.a === mine ? p.b : p.a].name, code: p.code,
      result: p.result === null ? null : p.result === 'draw' ? '½' : (p.result === 0) === (p.a === mine) ? '1' : '0',
    })),
    left: t.pairs.filter((p) => p.result === null).length,
  };
}
export function tournamentRoutes(app: Express) {
  app.post('/t', express.json({ limit: '10kb' }), async (req, res) => {
    try {
      const u = user(req.body?.initData);
      if (!u) { res.sendStatus(401); return; }
      const { action, game, id } = req.body;
      const me = { id: u.id, name: u.first_name.slice(0, 32) };
      let t = tours.get(String(id));
      if (action === 'create' && ['C', 'S', 'D', 'N', 'U', 'M'].includes(game)) {
        t = { id: 'T' + rand(5), game, owner: u.id, players: [me], started: false, pairs: [] };
        await save(t);
      }
      if (!t) { res.sendStatus(404); return; }
      if (action === 'join' && !t.started && t.players.length < 8 && !t.players.some((p) => p.id === u.id)) { t.players.push(me); await save(t); }
      if (action === 'start' && !t.started && t.owner === u.id && t.players.length > 1) {
        for (let a = 0; a < t.players.length; a++) for (let b = a + 1; b < t.players.length; b++)
          t.pairs.push({ a, b, code: t.game === 'D' ? 'DP' + rand(4) : t.game + rand(5), result: null });
        t.started = true;
        await save(t);
        t.players.filter((p) => p.id !== u.id).forEach((p) => notify(p.id, t!.id, '🏆 Турнир начался! Ваши партии ждут.\n🏆 Turnir boshlandi!'));
      }
      res.json(view(t, u.id));
    } catch (e) { console.error(e); res.sendStatus(500); }
  });
}
