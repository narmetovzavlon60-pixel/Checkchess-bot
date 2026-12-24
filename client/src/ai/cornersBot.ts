import type { State, Move } from './checkersRules';
import { cornerMoves, cornerApply, home } from './corners';

// чем меньше, тем лучше: шашки снаружи идут к свободным клеткам цели, внутри теснятся вглубь угла
function far(s: State, side: string) {
  const zone = side === 'w' ? 'b' : 'w', cells = [...Array(64).keys()];
  const free = cells.filter((q) => home(zone, q) && s.board[q] !== side);
  const gap = (a: number, b: number) => Math.abs((a >> 3) - (b >> 3)) + Math.abs((a & 7) - (b & 7));
  const corner = side === 'w' ? 7 : 56;
  return cells.filter((q) => s.board[q] === side).reduce((sum, q) =>
    sum + (home(zone, q) ? gap(q, corner) : 12 + Math.min(...free.map((t) => gap(q, t))) * 5 + gap(q, corner)), 0);
}
export function cornersMove(s: State, level: number): Move {
  const side = s.turn;
  const list = cornerMoves(s).map((m) => {
    const next = cornerApply(s, m);
    let score = far(next, side);
    if (level === 3) score += Math.min(...cornerMoves({ ...next, turn: side }).map((x) => far(cornerApply({ ...next, turn: side }, x), side)));
    return { m, score: score + Math.random() * (level === 1 ? 25 : 4) };
  });
  return list.sort((a, b) => a.score - b.score)[0].m;
}
