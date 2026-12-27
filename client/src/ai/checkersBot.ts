import { cornersMove } from './cornersBot';
import { State, Move, legal, apply } from './checkersRules';

function score(s: State) {
  let v = 0;
  [...s.board].forEach((p, i) => {
    if (p === '.') return;
    const side = p.toLowerCase();
    const advance = side === 'w' ? 7 - (i >> 3) : i >> 3;
    v += (p === side ? 100 + advance * 4 : 300) * (side === s.turn ? 1 : -1);
  });
  return s.v === 'give' ? -v : v;
}
let end = 0;
function search(s: State, d: number, a: number, b: number): number {
  if (Date.now() > end) throw new Error('time');
  const moves = legal(s);
  if (!moves.length) return s.v === 'give' ? 100000 + d : -100000 - d;
  if (d <= 0 && !moves[0].taken.length) return score(s);
  for (const m of moves) {
    const v = -search(apply(s, m), d - 1, -b, -a);
    if (v >= b) return b;
    if (v > a) a = v;
  }
  return a;
}
export function checkersMove(s: State, level: number): Move {
  if (s.u) return cornersMove(s, level);
  const moves = legal(s).sort(() => Math.random() - 0.5);
  if (level === 1) return moves[0];
  let best = moves[0];
  end = Date.now() + 1000;
  for (let depth = 1; depth <= (level === 2 ? 2 : 5); depth++) {
    let top = -Infinity, pick = best;
    try {
      for (const m of [best, ...moves.filter((x) => x !== best)]) {
        const v = -search(apply(s, m), depth, -Infinity, -top);
        if (v > top) { top = v; pick = m; }
      }
    } catch { break; }
    best = pick;
  }
  return best;
}
