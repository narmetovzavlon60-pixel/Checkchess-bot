import { Chess } from 'chess.js';
import type { Room } from './games/chess';
import { start as checkers } from './games/checkers';
import { deal } from './games/durak';
import { start as nardy } from './games/nardy';
import { startCorners } from './games/corners';
import { start as sea } from './games/sea';
import { isArena } from './arena';
import { outcome } from './rating';
import { match } from './tournament';

const seatOf = (r: Room, id: string) => (r.w === id ? 0 : r.b === id ? 1 : -1);

export function resign(code: string, r: Room, id: string): boolean {
  const seat = seatOf(r, id);
  if (code[0] === 'P' || seat < 0 || !r.w || !r.b || outcome(code, r) !== null) return false;
  r.forfeit = (1 - seat) as 0 | 1;
  r.reason = 'resign';
  return true;
}
// реванш начинается, когда согласны оба; стороны меняются местами
export function rematch(code: string, r: Room, id: string): boolean {
  if (code[0] === 'P' || match(code) || isArena(code) || seatOf(r, id) < 0 || outcome(code, r) === null) return false;
  r.votes = [...new Set([...(r.votes ?? []), id])];
  if (r.votes.length < 2) return false;
  [r.w, r.b] = [r.b, r.w];
  r.game = new Chess();
  if (r.ck) r.ck = r.ck.u ? startCorners() : checkers(r.ck.v);
  if (r.dk) r.dk = deal(code[1] === 'T');
  if (r.nd) r.nd = nardy();
  if (r.sm) r.sm = sea();
  r.votes = [];
  r.forfeit = r.reason = r.deadline = r.sig = undefined;
  r.bank = r.since = r.turnOf = r.log = r.drawBy = r.agreed = undefined;
  r.rated = false;
  return true;
}
export function draw(code: string, r: Room, id: string): boolean {
  if (!['C', 'S', 'U', 'E', 'G'].includes(code[0]) || seatOf(r, id) < 0 || !r.w || !r.b || outcome(code, r) !== null) return false;
  if (r.drawBy && r.drawBy !== id) r.agreed = true;
  else r.drawBy = id;
  return true;
}
