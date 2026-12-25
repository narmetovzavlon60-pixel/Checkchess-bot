import { Chess, Move } from 'chess.js';
const V: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const LIMIT = 1200; // мс: дольше бот не думает даже на слабом телефоне
function score(g: Chess) {
  let s = 0;
  g.board().forEach((row, y) => row.forEach((p, x) => {
    if (!p) return;
    const center = 14 - 2 * (Math.abs(3.5 - x) + Math.abs(3.5 - y));
    s += (V[p.type] + (p.type === 'k' ? 0 : center)) * (p.color === g.turn() ? 1 : -1);
  }));
  return s;
}
const order = <T extends { captured?: string }>(m: T[]) => m.sort((a, b) => (b.captured ? V[b.captured] : 0) - (a.captured ? V[a.captured] : 0));
function search(g: any, d: number, a: number, b: number, end: number): number {
  if (!d) return score(g);
  if (Date.now() > end) throw new Error('time');
  // внутренние ходы chess.js без записи нотации в десятки раз быстрее (версия закреплена)
  const moves = g._moves() as any[];
  if (!moves.length) return g.isCheck() ? -100000 - d : 0;
  for (const m of order(moves)) {
    g._makeMove(m);
    const v = -search(g, d - 1, -b, -a, end);
    g._undoMove();
    if (v >= b) return b;
    if (v > a) a = v;
  }
  return a;
}
export function botMove(fen: string, level: number): Move {
  const moves = order(new Chess(fen).moves({ verbose: true }).sort(() => Math.random() - 0.5));
  if (level === 1) return moves[Math.floor(Math.random() * moves.length)];
  const end = Date.now() + LIMIT;
  let best = moves[0];
  for (let depth = 1; depth <= level; depth++) {
    let top = -Infinity, pick = best;
    try {
      for (const m of [best, ...moves.filter((x) => x !== best)]) {
        const g = new Chess(fen);
        g.move(m);
        const v = -search(g, depth - 1, -Infinity, -top, end);
        if (v > top) { top = v; pick = m; }
      }
    } catch { break; }
    best = pick;
  }
  return best;
}
