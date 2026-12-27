// карта: 0..35, ранг = c % 9 (6..туз), масть = c / 9; игроков от 2 до 4
export type Durak = {
  deck: number[]; hands: number[][]; table: { a: number; d?: number }[]; trump: number; attacker: number; thrower: number;
  passes: number; taking: boolean; transfer: boolean; winner: number | 'draw' | null; loser: number | null;
};
export type Action = { type: 'play' | 'transfer'; card: number; target?: number } | { type: 'take' } | { type: 'done' };
export const rank = (c: number) => c % 9;
export const suit = (c: number) => Math.floor(c / 9);
const next = (s: Durak, i: number) => {
  for (let k = 1; k <= s.hands.length; k++) { const j = (i + k) % s.hands.length; if (s.hands[j].length) return j; }
  return i;
};
export const defender = (s: Durak) => next(s, s.attacker);

export function deal(transfer: boolean, players = 2): Durak {
  const deck = Array.from({ length: 36 }, (_, i) => i);
  for (let i = 35; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const hands = Array.from({ length: players }, () => deck.splice(0, 6));
  const trump = deck[0];
  const low = hands.map((h) => Math.min(99, ...h.filter((c) => suit(c) === suit(trump)).map(rank)));
  const first = Math.min(...low) === 99 ? Math.floor(Math.random() * players) : low.indexOf(Math.min(...low));
  return { deck, hands, table: [], trump, attacker: first, thrower: first, passes: 0, taking: false, transfer, winner: null, loser: null };
}
export const actor = (s: Durak) => !s.taking && s.table.some((p) => p.d === undefined) ? defender(s) : s.thrower;
export const beats = (s: Durak, d: number, a: number) => suit(d) === suit(a) ? rank(d) > rank(a) : suit(d) === suit(s.trump);
// кто ещё может подкидывать
const throwers = (s: Durak) => s.hands.map((h, i) => i).filter((i) => s.hands[i].length && i !== defender(s));
const nextThrower = (s: Durak, from: number) => {
  let j = from;
  do j = next(s, j); while (j === defender(s) && throwers(s).length);
  return j;
};

export function act(s: Durak, seat: number, x: Action): Durak | null {
  if (s.winner !== null || seat !== actor(s)) return null;
  const n: Durak = JSON.parse(JSON.stringify(s));
  const def = defender(n), defending = seat === def;
  if (x.type === 'take') {
    if (!defending) return null;
    n.taking = true; n.passes = 0;
  } else if (x.type === 'done') {
    if (defending || !n.table.length) return null;
    if (++n.passes >= throwers(n).length) finish(n); else n.thrower = nextThrower(n, seat);
    return n;
  } else {
    const i = n.hands[seat].indexOf(x.card);
    if (i < 0) return null;
    if (x.type === 'transfer') {
      if (!defending || !n.transfer || n.table.some((p) => p.d !== undefined || rank(p.a) !== rank(x.card))) return null;
      const to = next(n, seat);
      if (to === seat || n.hands[to].length < n.table.length + 1) return null;
      n.hands[seat].splice(i, 1);
      n.table.push({ a: x.card });
      // переводящий становится атакующим; если карт не осталось, защищается всё равно следующий
      n.attacker = n.thrower = seat; n.passes = 0;
      return n;
    }
    if (defending) {
      const fits = (p: { a: number; d?: number }) => p.d === undefined && beats(n, x.card, p.a);
      const pair = x.target !== undefined && n.table[x.target] && fits(n.table[x.target]) ? n.table[x.target] : n.table.find(fits);
      if (!pair) return null;
      pair.d = x.card;
    } else {
      const ranks = n.table.flatMap((p) => p.d === undefined ? [rank(p.a)] : [rank(p.a), rank(p.d)]);
      const open = n.table.filter((p) => p.d === undefined).length;
      if (n.table.length && (!ranks.includes(rank(x.card)) || n.table.length >= 6 || open >= n.hands[def].length)) return null;
      n.table.push({ a: x.card });
    }
    n.passes = 0;
    n.hands[seat].splice(i, 1);
    if (defending && !n.hands[def].length) { finish(n, def); return n; }
  }
  if (!n.hands[n.thrower].length) {
    if (throwers(n).length) n.thrower = nextThrower(n, n.thrower);
    else if (!n.taking && n.table.every((p) => p.d !== undefined)) finish(n);
    else if (n.taking) finish(n);
  }
  return n;
}

function finish(s: Durak, def = defender(s)) {
  const cards = s.table.flatMap((p) => p.d === undefined ? [p.a] : [p.a, p.d]);
  if (s.taking) s.hands[def].push(...cards);
  const count = s.hands.length;
  const order = [...Array(count).keys()].map((k) => (s.attacker + k) % count).filter((i) => i !== def);
  for (const i of [...order, def])
    while (s.hands[i].length < 6 && s.deck.length) s.hands[i].push(s.deck.pop()!);
  s.attacker = !s.taking && s.hands[def].length ? def : next(s, def);
  s.thrower = s.attacker; s.table = []; s.taking = false; s.passes = 0;
  const left = s.hands.map((h, i) => i).filter((i) => s.hands[i].length);
  if (!s.deck.length && left.length < 2) {
    s.loser = left[0] ?? null;
    s.winner = left.length ? (count === 2 ? 1 - left[0] : -1) : 'draw';
  }
}

export const view = (s: Durak, seat: number) => ({
  hand: s.hands[seat] ?? [], counts: s.hands.map((h) => h.length), table: s.table, deck: s.deck.length, trump: s.trump,
  actor: actor(s), attacker: s.attacker, defender: defender(s), taking: s.taking, transfer: s.transfer, winner: s.winner, loser: s.loser,
});
export type View = ReturnType<typeof view>;
