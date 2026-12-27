import { Room, chessEnd } from './games/chess';
import { result } from './games/checkers';
import { actor, act as durakAct } from './games/durak';
import { act as pokerAct } from './games/poker';

// 5 минут на партию плюс 3 секунды за ход в шахматах и шашках
const BANK = Number(process.env.CLOCK_MS) || 300000, INC = 3000;
const TURN = Number(process.env.TURN_MS) || 60000;

// чей ход: 0 (w), 1 (b) или null, если партия не идёт
export function mover(code: string, r: Room): number | null {
  if (code[0] === 'K') return r.dk && r.dk.winner === null ? actor(r.dk) : null;
  if (code[0] === 'P') return r.pk && !r.pk.done ? r.pk.turn : null;
  if (!r.w || !r.b || r.forfeit !== undefined || r.agreed) return null;
  if (code[0] === 'D') return r.dk && r.dk.winner === null ? actor(r.dk) : null;
  if (code[0] === 'M') return r.sm && r.sm.winner === null && r.sm.ready[0] && r.sm.ready[1] ? r.sm.turn : null;
  if (code[0] === 'N') return r.nd && r.nd.winner === null ? r.nd.turn : null;
  if ('SEGU'.includes(code[0])) return r.ck && !result(r.ck) ? (r.ck.turn === 'w' ? 0 : 1) : null;
  return chessEnd(r).over ? null : r.game.turn() === 'w' ? 0 : 1;
}
// новый отсчёт только после изменения позиции; повторный вход время не добавляет
export function arm(code: string, r: Room) {
  const seat = mover(code, r);
  if (seat === null) { r.deadline = undefined; return; }
  const sig = JSON.stringify([r.game.fen(), r.ck, r.dk, r.nd, r.pk, r.sm]);
  if (sig === r.sig) return;
  r.drawBy = undefined;
  if ('CSEGU'.includes(code[0])) {
    const now = Date.now();
    r.bank ??= [BANK, BANK];
    if (r.since !== undefined) r.bank[r.turnOf!] = Math.max(0, r.bank[r.turnOf!] - (now - r.since)) + INC;
    r.since = now; r.turnOf = seat; r.sig = sig;
    r.deadline = now + r.bank[seat];
    return;
  }
  r.deadline = Date.now() + (r.sig ? TURN : TURN * 2);
  r.sig = sig;
}
// true, если время вышло и состояние изменилось
export function expire(code: string, r: Room): boolean {
  if (!r.deadline || Date.now() < r.deadline) return false;
  const seat = mover(code, r);
  if (seat === null || !r.deadline || Date.now() < r.deadline) return false;
  if (code[0] === 'K') {
    const d = r.dk!;
    r.dk = durakAct(d, seat, { type: 'take' }) ?? durakAct(d, seat, { type: 'done' }) ?? durakAct(d, seat, { type: 'play', card: d.hands[seat][0] }) ?? d;
  } else if (code[0] === 'P') {
    const p = r.pk!.players[seat];
    r.pk = pokerAct(r.pk!, seat, { type: p.bet < r.pk!.current ? 'fold' : 'call' }) ?? r.pk;
  } else r.forfeit = (1 - seat) as 0 | 1;
  arm(code, r);
  return true;
}
