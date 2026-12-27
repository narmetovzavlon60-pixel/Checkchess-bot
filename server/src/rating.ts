import express, { Express } from 'express';
import { db, user, hasDb } from './profile';
import { arenaRecord } from './arena';
import { record } from './tournament';
import { Room, chessEnd } from './games/chess';
import { result } from './games/checkers';

type Stat = { id: number; name: string; rating: number; wins: number; losses: number; draws: number };
const memory = new Map<number, Stat>();
const games = new Map<string, Stat & { game?: string }>();
const load = async (id: number): Promise<Stat | undefined> => hasDb ? (await db(`ratings?id=eq.${id}`))[0] : memory.get(id);

// кто выиграл: место 0 (w), 1 (b), ничья или партия ещё идёт
export function outcome(code: string, r: Room): 0 | 1 | 'draw' | null {
  if (r.forfeit !== undefined) return r.forfeit;
  if (r.agreed) return 'draw';
  if (code[0] === 'D') return (r.dk?.winner ?? null) as 0 | 1 | 'draw' | null;
  if (code[0] === 'M') return (r.sm?.winner ?? null) as 0 | 1 | null;
  if (code[0] === 'N') return (r.nd?.winner ?? null) as 0 | 1 | null;
  if ('SEGU'.includes(code[0])) { const x = r.ck && result(r.ck); return x ? (x === 'draw' ? 'draw' : x === 'w' ? 0 : 1) : null; }
  if (code[0] === 'C' && chessEnd(r).over) return chessEnd(r).mate ? (r.game.turn() === 'w' ? 1 : 0) : 'draw';
  return null;
}
export async function settle(code: string, r: Room) {
  const end = outcome(code, r);
  const players = [r.w, r.b].map((uid) => (uid ? r.tg?.[uid] : undefined));
  if (end === null || r.rated || !players[0] || !players[1] || players[0].id === players[1].id) return;
  r.rated = true;
  await arenaRecord(code, [players[0].id, players[1].id], end);
  await record(code, end === 'draw' ? null : players[end]!.id);
  try {
    for (const [seat, p] of players.entries()) {
      const fresh = { id: p!.id, name: '', rating: 1000, wins: 0, losses: 0, draws: 0 };
      const apply = (x: Stat) => {
        x.name = p!.first_name.slice(0, 32);
        if (end === 'draw') { x.draws++; x.rating += 5; }
        else if (end === seat) { x.wins++; x.rating += 25; }
        else { x.losses++; x.rating = Math.max(0, x.rating - 15); }
        return x;
      };
      const total = apply((await load(p!.id)) ?? { ...fresh });
      if (hasDb) await db('ratings', total); else memory.set(total.id, total);
      // отдельная таблица по игре; общий рейтинг уже записан
      const game = code[0], key = `${game}:${p!.id}`;
      const own = apply((hasDb ? (await db(`game_ratings?id=eq.${p!.id}&game=eq.${game}`))[0] : games.get(key)) ?? { ...fresh, game });
      if (hasDb) await db('game_ratings', own); else games.set(key, own);
    }
  } catch (e) { console.error(e); }
}
export function ratingRoutes(app: Express) {
  app.get('/top', async (q, res) => {
    try {
      const game = ['C', 'S', 'D', 'N', 'U', 'M'].find((g) => g === q.query.game);
      const rows: Stat[] = hasDb ? await db(game ? `game_ratings?game=eq.${game}&order=rating.desc&limit=10` : 'ratings?order=rating.desc&limit=10')
        : [...(game ? [...games.values()].filter((x) => x.game === game) : memory.values())].sort((a, b) => b.rating - a.rating).slice(0, 10);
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
      const own = hasDb ? await db(`game_ratings?id=eq.${u.id}`).catch(() => []) : [...games.values()].filter((x) => x.id === u.id);
      res.json({ ...s, place: above + 1, games: own });
    } catch (e) { console.error(e); res.sendStatus(500); }
  });
}
