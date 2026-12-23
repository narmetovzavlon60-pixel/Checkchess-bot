import { Nardy, Step, legal, act } from './nardyRules';
export function nardyMove(s: Nardy): Step {
  const me = s.turn;
  const score = (n: Nardy) => n.off[me] * 40 + n.own[me].reduce((a, c, i) => a + c * i + (c && i ? 6 : 0) - (i < 6 ? c * 2 : 0), 0);
  const moves = legal(s);
  return moves.map((m) => ({ m, v: score(act(s, me, m)!) })).sort((a, b) => b.v - a.v)[0].m;
}
