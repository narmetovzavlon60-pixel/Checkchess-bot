import { Chess } from 'chess.js';
import { startCorners } from './corners';
import * as sea from './sea';
import * as nardy from './nardy';
import { State, start, variant, legal, apply, result } from './checkers';
export type Room = { game: Chess; ck?: State; ids: string[]; tg?: Record<string, { id: number; first_name: string }>; rated?: boolean; deadline?: number; sig?: string; forfeit?: 0 | 1; reason?: 'resign'; votes?: string[]; bank?: number[]; since?: number; turnOf?: number; log?: string[]; drawBy?: string; agreed?: boolean; end?: { key: string; over: boolean; mate: boolean }; nd?: nardy.Nardy; sm?: sea.Sea; w?: string; b?: string; touched: number };
export const newRoom = (code: string): Room => ({ game: new Chess(), ck: 'SEG'.includes(code[0]) ? start(variant(code)) : code[0] === 'U' ? startCorners() : undefined, ids: [], sm: code[0] === 'M' ? sea.start() : undefined, nd: code[0] === 'N' ? nardy.start() : undefined, touched: Date.now() });
export function seat(r: Room, id: string): 'w' | 'b' | 's' {
  if (r.w === id) return 'w';
  if (r.b === id) return 'b';
  if (!r.w && (r.b || Math.random() < 0.5)) { r.w = id; return 'w'; }
  if (!r.b) { r.b = id; return 'b'; }
  return 's';
}
export function move(r: Room, id: string, from: string, to: string): boolean {
  const side = r.game.turn();
  if (r[side] !== id || !r.w || !r.b) return false;
  try { const m = r.game.move({ from, to, promotion: 'q' }); (r.log ??= []).push(m.san); return true; } catch { return false; }
}
export function moveCheckers(r: Room, id: string, path: unknown): void {
  if (!r.ck || r[r.ck.turn] !== id || !r.w || !r.b || result(r.ck) || !Array.isArray(path)) return;
  const m = legal(r.ck).find((x) => x.path.join() === path.join());
  if (!m) return;
  r.ck = apply(r.ck, m);
  const cell = (q: number) => 'abcdefgh'[q & 7] + (8 - (q >> 3));
  (r.log ??= []).push(m.path.map(cell).join(m.taken.length ? ':' : '-'));
}
export function moveNardy(r: Room, id: string, x: any): void {
  const seat = r.w === id ? 0 : r.b === id ? 1 : -1;
  if (r.nd && seat >= 0 && r.w && r.b && x) r.nd = nardy.act(r.nd, seat, x) ?? r.nd;
}
export function moveSea(r: Room, id: string, x: any): void {
  const seat = r.w === id ? 0 : r.b === id ? 1 : -1;
  if (r.sm && seat >= 0 && r.w && r.b && x) r.sm = sea.act(r.sm, seat, x) ?? r.sm;
}
// проверка конца партии дорогая, поэтому считается один раз на позицию
export function chessEnd(r: Room) {
  const key = `${r.log?.length ?? 0} ${r.game.fen()}`;
  if (r.end?.key !== key) r.end = { key, over: r.game.isGameOver(), mate: r.game.isCheckmate() };
  return r.end;
}
