import { Poker, PokerAction, evaluate, shuffled } from './pokerRules';

export function pokerMove(s: Poker, seat: number): PokerAction {
  const me = s.players[seat];
  const rivals = s.players.filter((p, i) => i !== seat && !p.folded).length;
  const known = [...me.hand, ...s.board];
  let wins = 0;
  const end = Date.now() + 150;
  let t = 0;
  for (; t < 150 && (t < 30 || Date.now() < end); t++) {
    const d = shuffled().filter((c) => !known.includes(c));
    const board = [...s.board, ...d.splice(0, 5 - s.board.length)];
    const mine = evaluate([...me.hand, ...board]);
    if (Array.from({ length: rivals }, () => evaluate([...d.splice(0, 2), ...board])).every((x) => x <= mine)) wins++;
  }
  const equity = wins / t, pot = s.players.reduce((a, p) => a + p.total, 0);
  const toCall = Math.min(s.current - me.bet, me.chips);
  const to = Math.min(s.current + Math.max(s.minRaise, Math.floor(pot / 2)), me.bet + me.chips);
  if (!me.acted && to > s.current && equity > Math.max(0.6, 1.6 / (rivals + 1))) return { type: 'raise', to };
  return !toCall || equity > toCall / (pot + toCall) + 0.05 ? { type: 'call' } : { type: 'fold' };
}
