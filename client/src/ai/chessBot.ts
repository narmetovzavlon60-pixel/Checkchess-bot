import { Chess, Move } from 'chess.js';
const V = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
function score(g: Chess) {
  let s = 0;
  g.board().forEach((row, y) => row.forEach((p, x) => {
    if (!p) return;
    const center = 14 - 2 * (Math.abs(3.5 - x) + Math.abs(3.5 - y));
    s += (V[p.type] + (p.type === 'k' ? 0 : center)) * (p.color === g.turn() ? 1 : -1);
  }));
  return s;
}
const order = (m: Move[]) => m.sort((a, b) => (b.captured ? V[b.captured] : 0) - (a.captured ? V[a.captured] : 0));
function search(g: Chess, d: number, a: number, b: number): number {
  if (g.isCheckmate()) return -100000 - d;
  if (g.isDraw()) return 0;
  if (!d) return score(g);
  for (const m of order(g.moves({ verbose: true }))) {
    g.move(m);
    const v = -search(g, d - 1, -b, -a);
    g.undo();
    if (v >= b) return b;
    if (v > a) a = v;
  }
  return a;
}
export function botMove(fen: string, level: number): Move {
  const g = new Chess(fen);
  const moves = g.moves({ verbose: true }).sort(() => Math.random() - 0.5);
  if (level === 1) return moves[0];
  let best = moves[0], top = -Infinity;
  for (const m of order(moves)) {
    g.move(m);
    const v = -search(g, level - 1, -Infinity, -top);
    g.undo();
    if (v > top) { top = v; best = m; }
  }
  return best;
}
