import type { Express } from 'express';
import type { Server, Socket } from 'socket.io';
import { db, user, hasDb } from './profile';
import { notify } from './notify';

type Row = { name: string; points: number; games: number };
type Day = { id: string; players: Record<string, Row>; pairs: Record<string, number[]> };
// 20:00–21:00 по Ташкенту (UTC+5); игра меняется по дням недели, начиная с воскресенья
const OFFSET = 5 * 36e5, FROM = 20 * 36e5, TO = 21 * 36e5;
const GAMES = ['C', 'C', 'S', 'N', 'D', 'U', 'M'];
export const clockNow = () => {
  const local = Date.now() + OFFSET, inDay = local % 864e5, date = new Date(local);
  const open = !!process.env.ARENA_ALWAYS || (inDay >= FROM && inDay < TO);
  return { id: 'ARENA' + date.toISOString().slice(0, 10), game: GAMES[date.getUTCDay()], open, left: open ? TO - inDay : (FROM - inDay + 864e5) % 864e5 };
};
let day: Day = { id: '', players: {}, pairs: {} };
async function today(): Promise<Day> {
  const { id } = clockNow();
  if (day.id !== id) {
    const saved = hasDb ? (await db(`tournaments?id=eq.${id}`).catch(() => []))[0]?.data : undefined;
    day = saved ?? { id, players: {}, pairs: {} };
  }
  return day;
}
const save = () => (hasDb ? db('tournaments', { id: day.id, data: day }).catch((e) => console.error(e)) : undefined);

let waiting: { socket: Socket; uid: number; name: string } | undefined;
export const isArena = (code: string) => code in day.pairs;

export function arenaSocket(_io: Server, s: Socket) {
  s.on('arena', async (p: { initData?: unknown }) => {
    const u = user(p?.initData), now = clockNow();
    if (!u || !now.open) return;
    const d = await today();
    const other = waiting;
    // с одним и тем же соперником не больше трёх партий за вечер
    const met = other ? Object.values(d.pairs).filter((ids) => ids.includes(u.id) && ids.includes(other.uid)).length : 0;
    if (other && other.socket.connected && other.uid !== u.id && met < 3) {
      waiting = undefined;
      const code = (now.game === 'D' ? 'DP' : now.game) + Math.random().toString(36).slice(2, now.game === 'D' ? 6 : 7).toUpperCase().padEnd(now.game === 'D' ? 4 : 5, '0');
      d.pairs[code] = [other.uid, u.id];
      for (const [id, name] of [[u.id, u.first_name], [other.uid, other.name]] as const) d.players[id] ??= { name: name.slice(0, 32), points: 0, games: 0 };
      await save();
      s.emit('found', code); other.socket.emit('found', code);
    } else waiting = { socket: s, uid: u.id, name: u.first_name };
  });
  s.on('disconnect', () => { if (waiting?.socket === s) waiting = undefined; });
}
export async function arenaRecord(code: string, ids: number[], end: 0 | 1 | 'draw') {
  if (!isArena(code)) return;
  ids.forEach((id, seat) => {
    const row = day.players[id];
    if (row) { row.games++; row.points += end === 'draw' ? 0.5 : end === seat ? 1 : 0; }
  });
  await save();
}
export function arenaRoutes(app: Express) {
  app.get('/arena', async (_q, res) => {
    const d = await today();
    res.json({ ...clockNow(), table: Object.values(d.players).sort((a, b) => b.points - a.points || a.games - b.games).slice(0, 10) });
  });
}
// напоминание тем, кто играл вчера
let reminded = '';
setInterval(async () => {
  const now = clockNow();
  if (!now.open || reminded === now.id || now.left < 55 * 60000 || !hasDb) return;
  reminded = now.id;
  const before = 'ARENA' + new Date(Date.now() + OFFSET - 864e5).toISOString().slice(0, 10);
  const old = (await db(`tournaments?id=eq.${before}`).catch(() => []))[0]?.data as Day | undefined;
  Object.keys(old?.players ?? {}).forEach((id) => notify(Number(id), '', '🏟 Арена началась! До 21:00.\n🏟 Arena boshlandi!'));
}, 60000);
// после перезапуска сервера подхватываем партии сегодняшней арены
void today().catch((e) => console.error(e));
