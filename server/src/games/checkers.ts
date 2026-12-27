export type State = { board: string; turn: 'w' | 'b'; quiet: number; u?: boolean; v?: 'en' | 'give' };
import { cornerMoves, cornerApply, cornerResult } from './corners';
export type Move = { path: number[]; taken: number[] };
export const variant = (code: string): State['v'] => code[0] === 'E' ? 'en' : code[0] === 'G' ? 'give' : undefined;
export const start = (v?: State['v']): State => ({
  v,
  board: Array.from({ length: 64 }, (_, i) => ((i >> 3) + (i & 7)) % 2 === 0 ? '.' : i < 24 ? 'b' : i >= 40 ? 'w' : '.').join(''),
  turn: 'w', quiet: 0,
});
const D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const at = (p: number, dr: number, dc: number, n: number) => {
  const r = (p >> 3) + dr * n, c = (p & 7) + dc * n;
  return r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1;
};
const last = (side: string) => side === 'w' ? 0 : 7;

function jumps(b: string[], p: number, king: boolean, side: string, path: number[], taken: number[], en = false): Move[] {
  const out: Move[] = [];
  for (const [dr, dc] of D) {
    if (en && !king && dr !== (side === 'w' ? -1 : 1)) continue;
    let n = 1;
    if (king && !en) while (b[at(p, dr, dc, n)] === '.') n++;
    const v = at(p, dr, dc, n);
    if (v < 0 || b[v] === '.' || b[v].toLowerCase() === side || taken.includes(v)) continue;
    const found: Move[][] = [], stops: number[] = [];
    for (let m = n + 1; b[at(p, dr, dc, m)] === '.'; m++) {
      const q = at(p, dr, dc, m);
      stops.push(q);
      // в английских превращение в дамку завершает ход
      found.push(en && !king && (q >> 3) === last(side) ? [] : jumps(b, q, king || (q >> 3) === last(side), side, [...path, q], [...taken, v], en));
      if (!king || en) break;
    }
    if (found.some((f) => f.length)) found.forEach((f) => out.push(...f));
    else stops.forEach((q) => out.push({ path: [...path, q], taken: [...taken, v] }));
  }
  return out;
}

export function legal(s: State): Move[] {
  if (s.u) return cornerMoves(s);
  const takes: Move[] = [], steps: Move[] = [];
  [...s.board].forEach((piece, p) => {
    if (piece.toLowerCase() !== s.turn) return;
    const king = piece !== s.turn;
    const b = [...s.board];
    b[p] = '.';
    takes.push(...jumps(b, p, king, s.turn, [p], [], s.v === 'en'));
    for (const [dr, dc] of D) {
      if (!king && dr !== (s.turn === 'w' ? -1 : 1)) continue;
      for (let n = 1; b[at(p, dr, dc, n)] === '.'; n++) {
        steps.push({ path: [p, at(p, dr, dc, n)], taken: [] });
        if (!king || s.v === 'en') break;
      }
    }
  });
  return takes.length ? takes : steps;
}

export function apply(s: State, m: Move): State {
  if (s.u) return cornerApply(s, m);
  const b = [...s.board];
  let piece = b[m.path[0]];
  const king = piece !== s.turn;
  b[m.path[0]] = '.';
  if (m.path.slice(1).some((q) => (q >> 3) === last(s.turn))) piece = piece.toUpperCase();
  m.taken.forEach((q) => { b[q] = '.'; });
  b[m.path[m.path.length - 1]] = piece;
  return { v: s.v, board: b.join(''), turn: s.turn === 'w' ? 'b' : 'w', quiet: king && !m.taken.length ? s.quiet + 1 : 0 };
}

export const result = (s: State): 'w' | 'b' | 'draw' | null =>
  s.u ? cornerResult(s) : !legal(s).length ? ((s.turn === 'w') === (s.v !== 'give') ? 'b' : 'w') : s.quiet >= 30 ? 'draw' : null;
