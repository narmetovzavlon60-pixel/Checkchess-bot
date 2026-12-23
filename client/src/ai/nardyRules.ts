// длинные нарды: own[игрок][i] считается по его пути, 0 это «голова»
export type Nardy = { own: number[][]; off: number[]; turn: number; dice: number[]; rolled: number[]; head: number; winner: number | null };
export type Step = { from: number; die: number };
const die = () => 1 + Math.floor(Math.random() * 6);

function roll(s: Nardy) {
  const a = die(), b = die();
  s.rolled = [a, b]; s.dice = a === b ? [a, a, a, a] : [a, b]; s.head = 0;
}
export function start(): Nardy {
  const own = [0, 1].map(() => Array.from({ length: 24 }, (_, i) => i ? 0 : 15));
  const s: Nardy = { own, off: [0, 0], turn: Math.round(Math.random()), dice: [], rolled: [], head: 0, winner: null };
  roll(s);
  return s;
}
function move(s: Nardy, m: Step): Nardy | null {
  const me = s.own[s.turn], opp = s.own[1 - s.turn], to = m.from + m.die;
  if (!me[m.from]) return null;
  const first = me[0] + (m.from === 0 || s.head ? s.head : 0) === 15;
  const limit = first && [3, 4, 6].includes(s.rolled[0]) && s.rolled[0] === s.rolled[1] ? 2 : 1;
  if (m.from === 0 && s.head >= limit) return null;
  if (to >= 24) {
    if (me.some((n, i) => n && i < 18)) return null;
    if (to > 24 && me.some((n, i) => n && i >= 18 && i < m.from)) return null;
  } else if (opp[(to + 12) % 24]) return null;
  const n: Nardy = structured(s);
  n.own[s.turn][m.from]--;
  if (to >= 24) n.off[s.turn]++; else n.own[s.turn][to]++;
  if (m.from === 0) n.head++;
  n.dice.splice(n.dice.indexOf(m.die), 1);
  return blocked(n) ? null : n;
}
const structured = (s: Nardy): Nardy => JSON.parse(JSON.stringify(s));
// нельзя запирать шесть пунктов подряд, если впереди нет ни одной шашки соперника
function blocked(s: Nardy) {
  const me = s.own[s.turn], opp = s.own[1 - s.turn];
  for (let a = 0; a <= 18; a++) {
    const lo = (a + 12) % 24, hi = (a + 17) % 24;
    if (lo < hi && [0, 1, 2, 3, 4, 5].every((k) => me[a + k]) && !s.off[1 - s.turn] && !opp.some((n, i) => n && i > hi)) return true;
  }
  return false;
}
// нужно использовать как можно больше костей
function depth(s: Nardy, memo: Map<string, number>): number {
  const key = s.own[s.turn].join() + s.dice.join() + s.head;
  const known = memo.get(key);
  if (known !== undefined) return known;
  let best = 0;
  for (const d of new Set(s.dice)) for (let from = 0; from < 24 && best < s.dice.length; from++) {
    const n = move(s, { from, die: d });
    if (n) best = Math.max(best, 1 + depth(n, memo));
  }
  memo.set(key, best);
  return best;
}
export function legal(s: Nardy): Step[] {
  if (s.winner !== null) return [];
  const memo = new Map<string, number>(), all: (Step & { len: number })[] = [];
  for (const d of new Set(s.dice)) for (let from = 0; from < 24; from++) {
    const n = move(s, { from, die: d });
    if (n) all.push({ from, die: d, len: 1 + depth(n, memo) });
  }
  const max = Math.max(0, ...all.map((x) => x.len));
  let best = all.filter((x) => x.len === max);
  if (max === 1) best = best.filter((x) => x.die === Math.max(...best.map((y) => y.die)));
  return best.map(({ from, die: d }) => ({ from, die: d }));
}
export function act(s: Nardy, seat: number, m: Step): Nardy | null {
  if (seat !== s.turn || !legal(s).some((x) => x.from === m?.from && x.die === m.die)) return null;
  const n = move(s, m)!;
  if (n.off[seat] === 15) { n.winner = seat; return n; }
  for (let i = 0; i < 20 && !legal(n).length; i++) { n.turn = 1 - n.turn; roll(n); }
  return n;
}
