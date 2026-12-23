// карта: 0..51, ранг = c % 13 (0 это двойка), масть = c / 13
export type Player = { chips: number; hand: number[]; bet: number; total: number; folded: boolean; acted: boolean };
export type Poker = {
  deck: number[]; players: Player[]; board: number[]; dealer: number; turn: number;
  current: number; minRaise: number; done: boolean; showdown: boolean; info: string;
};
export type PokerAction = { type: 'fold' | 'call' } | { type: 'raise'; to: number };
export const HANDS = ['старшая карта', 'пара', 'две пары', 'тройка', 'стрит', 'флеш', 'фулл-хаус', 'каре', 'стрит-флеш'];

function five(cs: number[]) {
  const r = cs.map((c) => c % 13);
  const count = (x: number) => r.filter((y) => y === x).length;
  r.sort((a, b) => count(b) - count(a) || b - a);
  const flush = cs.every((c) => Math.floor(c / 13) === Math.floor(cs[0] / 13));
  const uniq = new Set(r).size;
  const wheel = uniq === 5 && r[0] === 12 && r[1] === 3;
  const straight = wheel || (uniq === 5 && r[0] - r[4] === 4);
  const cat = straight && flush ? 8 : count(r[0]) === 4 ? 7 : count(r[0]) === 3 && uniq === 2 ? 6 : flush ? 5
    : straight ? 4 : count(r[0]) === 3 ? 3 : count(r[0]) === 2 && uniq === 3 ? 2 : count(r[0]) === 2 ? 1 : 0;
  return (wheel ? [3, 2, 1, 0, -1] : r).reduce((s, x) => s * 15 + x + 1, cat);
}
export function evaluate(cs: number[]): number {
  if (cs.length === 5) return five(cs);
  return Math.max(...cs.map((_, i) => evaluate(cs.filter((__, j) => i !== j))));
}
export const category = (score: number) => Math.floor(score / 15 ** 5);
export const shuffled = () => {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
};

function put(s: Poker, i: number, amount: number) {
  const p = s.players[i], x = Math.min(amount, p.chips);
  p.chips -= x; p.bet += x; p.total += x;
}

export function newHand(count: number, prev?: Poker): Poker {
  const deck = shuffled();
  const players = Array.from({ length: count }, (_, i) => ({
    chips: prev?.players[i]?.chips || 1000, hand: deck.splice(0, 2), bet: 0, total: 0, folded: false, acted: false,
  }));
  const dealer = prev ? (prev.dealer + 1) % count : Math.floor(Math.random() * count);
  const sb = count === 2 ? dealer : (dealer + 1) % count, bb = (sb + 1) % count;
  const s: Poker = { deck, players, board: [], dealer, turn: bb, current: 20, minRaise: 20, done: false, showdown: false, info: '' };
  put(s, sb, 10); put(s, bb, 20);
  advance(s);
  return s;
}

export function act(s: Poker, seat: number, a: PokerAction): Poker | null {
  if (s.done || seat !== s.turn) return null;
  const n: Poker = JSON.parse(JSON.stringify(s)), p = n.players[seat];
  if (a.type === 'fold') p.folded = true;
  else if (a.type === 'call') put(n, seat, n.current - p.bet);
  else if (a.type === 'raise') {
    const to = Math.min(Math.floor(a.to), p.bet + p.chips), size = to - n.current;
    if (p.acted || !(size > 0) || (size < n.minRaise && to < p.bet + p.chips)) return null;
    put(n, seat, to - p.bet);
    n.current = to;
    if (size >= n.minRaise) { n.minRaise = size; n.players.forEach((q) => { q.acted = false; }); }
  } else return null;
  p.acted = true;
  advance(n);
  return n;
}

function advance(s: Poker): void {
  const live = s.players.filter((p) => !p.folded);
  if (live.length === 1) return finish(s, false);
  for (let k = 1; k <= s.players.length; k++) {
    const i = (s.turn + k) % s.players.length, p = s.players[i];
    if (!p.folded && p.chips > 0 && (!p.acted || p.bet < s.current)) { s.turn = i; return; }
  }
  if (s.board.length === 5) return finish(s, true);
  s.board.push(...s.deck.splice(0, s.board.length ? 1 : 3));
  s.players.forEach((p) => { p.bet = 0; p.acted = false; });
  s.current = 0; s.minRaise = 20; s.turn = s.dealer;
  if (live.filter((p) => p.chips > 0).length < 2) s.players.forEach((p) => { p.acted = true; });
  advance(s);
}

function finish(s: Poker, showdown: boolean) {
  const scores = s.players.map((p) => p.folded ? -1 : showdown ? evaluate([...p.hand, ...s.board]) : 0);
  const won = s.players.map(() => 0);
  let prev = 0;
  for (const level of [...new Set(s.players.map((p) => p.total))].sort((a, b) => a - b)) {
    const pot = s.players.reduce((sum, p) => sum + Math.min(p.total, level) - Math.min(p.total, prev), 0);
    let ids = s.players.map((_, i) => i).filter((i) => !s.players[i].folded && s.players[i].total >= level);
    if (!ids.length) ids = s.players.map((_, i) => i).filter((i) => !s.players[i].folded);
    const best = Math.max(...ids.map((i) => scores[i]));
    const winners = ids.filter((i) => scores[i] === best);
    winners.forEach((i, k) => { won[i] += Math.floor(pot / winners.length) + (k < pot % winners.length ? 1 : 0); });
    prev = level;
  }
  won.forEach((w, i) => { s.players[i].chips += w; });
  s.done = true; s.showdown = showdown;
  s.info = won.map((w, i) => w ? `Игрок ${i + 1} получает ${w}${showdown ? ` (${HANDS[category(scores[i])]})` : ''}` : '').filter(Boolean).join('. ');
}

export const view = ({ deck, ...s }: Poker, seat: number) => ({
  ...s, players: s.players.map((p, i) => ({ ...p, hand: i === seat || (s.showdown && !p.folded) ? p.hand : [] })),
});
export type PokerView = ReturnType<typeof view>;
