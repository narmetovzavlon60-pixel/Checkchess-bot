// уголки: 3×3, шаг или цепочка прыжков по горизонтали и вертикали, без взятий
import type { State, Move } from './checkersRules';
const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const home = (side: string, q: number) => side === 'w' ? (q >> 3) >= 5 && (q & 7) <= 2 : (q >> 3) <= 2 && (q & 7) >= 5;
export const startCorners = (): State => ({
  board: Array.from({ length: 64 }, (_, q) => home('w', q) ? 'w' : home('b', q) ? 'b' : '.').join(''), turn: 'w', quiet: 0, u: true,
});
const at = (p: number, dr: number, dc: number) => {
  const r = (p >> 3) + dr, c = (p & 7) + dc;
  return r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1;
};
export function cornerMoves(s: State): Move[] {
  const out: Move[] = [];
  [...s.board].forEach((piece, from) => {
    if (piece !== s.turn) return;
    const empty = (q: number) => q >= 0 && (q === from || s.board[q] === '.');
    const found = new Set<number>(), queue = [from];
    for (const [dr, dc] of D) { const q = at(from, dr, dc); if (q >= 0 && s.board[q] === '.') found.add(q); }
    for (const p of queue) for (const [dr, dc] of D) {
      const over = at(p, dr, dc), to = over < 0 ? -1 : at(over, dr, dc);
      if (over >= 0 && !empty(over) && empty(to) && !queue.includes(to)) { queue.push(to); found.add(to); }
    }
    found.delete(from);
    found.forEach((to) => out.push({ path: [from, to], taken: [] }));
  });
  return out;
}
export function cornerApply(s: State, m: Move): State {
  const b = [...s.board];
  b[m.path[1]] = b[m.path[0]]; b[m.path[0]] = '.';
  return { board: b.join(''), turn: s.turn === 'w' ? 'b' : 'w', quiet: s.quiet + 1, u: true };
}
// победа: занять чужой угол; после 40 ходов нельзя оставаться дома; после 80 считаем дошедших
export function cornerResult(s: State): 'w' | 'b' | 'draw' | null {
  const count = (side: string, zone: string) => [...s.board].filter((p, q) => p === side && home(zone, q)).length;
  const w = count('w', 'b'), b = count('b', 'w');
  if (w === 9) return 'w';
  if (b === 9) return 'b';
  if (s.quiet >= 80) {
    const lazyW = count('w', 'w') > 0, lazyB = count('b', 'b') > 0;
    if (lazyW !== lazyB) return lazyW ? 'b' : 'w';
    if (lazyW || s.quiet >= 160) return w === b ? 'draw' : w > b ? 'w' : 'b';
  }
  return cornerMoves(s).length ? null : s.turn === 'w' ? 'b' : 'w';
}
