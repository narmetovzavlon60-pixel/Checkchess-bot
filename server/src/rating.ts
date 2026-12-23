import express, { Express } from 'express';
import { db, user, hasDb } from './profile';
import type { Room } from './games/chess';
import { result } from './games/checkers';

type Stat = { id: number; name: string; rating: number; wins: number; losses: number; draws: number };
const memory = new Map<number, Stat>();
const load = async (id: number): Promise<Stat | undefined> => hasDb ? (await db(`ratings?id=eq.${id}`))[0] : memory.get(id);

// кто выиграл: место 0 (w), 1 (b), ничья или партия ещё идёт
function outcome(code: string, r: Room): 0 | 1 | 'draw' | null {
  if (r.forfeit !== undefined) return r.forfeit;
  if (code[0] === 'D') return (r.dk?.winner ?? null) as 0 | 1 | 'draw' | null;
  if (code[0] === 'N') return (r.nd?.winner ?? null) as 0 | 1 | null;
  if (code[0] === 'S') { const x = r.ck && result(r.ck); return x ? (x === 'draw' ? 'draw' : x === 'w' ? 0 : 1) : null; }
  if (code[0] === 'C' && r.game.isGameOver()) return r.game.isCheckmate() ? (r.game.turn() === 'w' ? 1 : 0) : 'draw';
  return null;
}
export async function settle(code: string, r: Room) {
  const end = outcome(code, r);
  const players = [r.w, r.b].map((uid) => (uid ? r.tg?.[uid] : undefined));
  if (end === null || r.rated || !players[0] || !players[1] || players[0].id === players[1].id) return;
  r.rated = true;
  try {
    for (const [seat, p] of players.entries()) {
      const s = (await load(p!.id)) ?? { id: p!.id, name: '', rating: 1000, wins: 0, losses: 0, draws: 0 };
      s.name = p!.first_name.slice(0, 32);
      if (end === 'draw') { s.draws++; s.rating += 5; }
      else if (end === seat) { s.wins++; s.rating += 25; }
      else { s.losses++; s.rating = Math.max(0, s.rating - 15); }
      if (hasDb) await db('ratings', s); else memory.set(s.id, s);
    }
  } catch (e) { console.error(e); }
}
export function ratingRoutes(app: Express) {
  app.get('/top', async (_q, res) => {
    try {
      const rows: Stat[] = hasDb ? await db('ratings?order=rating.desc&limit=10') : [...memory.values()].sort((a, b) => b.rating - a.rating).slice(0, 10);
      res.json(rows.map(({ name, rating }) => ({ name, rating })));
    } catch (e) { console.error(e); res.sendStatus(500); }
  });
  app.post('/me', express.json({ limit: '10kb' }), async (req, res) => {
    try {
      const u = user(req.body?.initData);
      if (!u) { res.sendStatus(401); return; }
      const s = await load(u.id);
      if (!s) { res.json(null); return; }
      const above = hasDb ? (await db(`ratings?select=id&rating=gt.${s.rating}`)).length : [...memory.values()].filter((x) => x.rating > s.rating).length;
      res.json({ ...s, place: above + 1 });
    } catch (e) { console.error(e); res.sendStatus(500); }
  });
}
