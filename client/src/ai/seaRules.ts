// морской бой 10×10: флот 4,3,3,2,2,2,1,1,1,1, корабли не касаются
export type Sea = { ships: number[][][]; shots: number[][]; ready: boolean[]; turn: number; winner: number | null };
export type SeaAction = { type: 'place' | 'ready' } | { type: 'shot'; cell: number };
export const around = (c: number) => [-1, 0, 1].flatMap((dr) => [-1, 0, 1].map((dc) => {
  const r = Math.floor(c / 10) + dr, k = (c % 10) + dc;
  return r >= 0 && r < 10 && k >= 0 && k < 10 ? r * 10 + k : -1;
})).filter((x) => x >= 0);

function fleet(): number[][] {
  for (;;) {
    const ships: number[][] = [], busy = new Set<number>();
    for (const size of [4, 3, 3, 2, 2, 2, 1, 1, 1, 1]) {
      for (let tries = 0; tries < 200; tries++) {
        const down = Math.random() < 0.5, r = Math.floor(Math.random() * (down ? 11 - size : 10)), c = Math.floor(Math.random() * (down ? 10 : 11 - size));
        const cells = Array.from({ length: size }, (_, i) => (r + (down ? i : 0)) * 10 + c + (down ? 0 : i));
        if (cells.some((x) => busy.has(x))) continue;
        ships.push(cells); cells.flatMap(around).forEach((x) => busy.add(x));
        break;
      }
    }
    if (ships.length === 10) return ships;
  }
}
export const start = (): Sea => ({ ships: [fleet(), fleet()], shots: [[], []], ready: [false, false], turn: Math.round(Math.random()), winner: null });

// поле владельца: . вода, s корабль, o мимо, x ранен, # потоплен
export function board(s: Sea, owner: number, open: boolean): string {
  const b = Array<string>(100).fill('.'), shots = new Set(s.shots[1 - owner]);
  for (const ship of s.ships[owner]) {
    const sunk = ship.every((c) => shots.has(c));
    if (sunk) ship.flatMap(around).forEach((c) => { if (b[c] === '.') b[c] = 'o'; });
    ship.forEach((c) => { b[c] = sunk ? '#' : shots.has(c) ? 'x' : open ? 's' : '.'; });
  }
  shots.forEach((c) => { if (b[c] === '.') b[c] = 'o'; });
  return b.join('');
}
export function act(s: Sea, seat: number, a: SeaAction): Sea | null {
  if (s.winner !== null || (seat !== 0 && seat !== 1)) return null;
  const n: Sea = JSON.parse(JSON.stringify(s));
  if (a.type === 'place' || a.type === 'ready') {
    if (n.ready[seat]) return null;
    if (a.type === 'place') n.ships[seat] = fleet(); else n.ready[seat] = true;
    return n;
  }
  if (a.type !== 'shot' || !n.ready[0] || !n.ready[1] || seat !== n.turn || !Number.isInteger(a.cell) || board(n, 1 - seat, false)[a.cell] !== '.') return null;
  n.shots[seat].push(a.cell);
  const enemy = n.ships[1 - seat];
  if (!enemy.some((ship) => ship.includes(a.cell))) n.turn = 1 - seat;
  else if (enemy.every((ship) => ship.every((c) => n.shots[seat].includes(c)))) n.winner = seat;
  return n;
}
export const view = (s: Sea, seat: number) => ({
  mine: board(s, seat < 0 ? 0 : seat, seat >= 0), enemy: board(s, seat < 0 ? 1 : 1 - seat, s.winner !== null),
  ready: s.ready, turn: s.turn, winner: s.winner,
});
export type SeaView = ReturnType<typeof view>;
