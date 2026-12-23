// карта: 0..35, ранг = c % 9 (6..туз), масть = c / 9
export type Durak = {
  deck: number[]; hands: number[][]; table: { a: number; d?: number }[];
  trump: number; attacker: number; taking: boolean; transfer: boolean; winner: number | 'draw' | null;
};
export type Action = { type: 'play' | 'transfer'; card: number; target?: number } | { type: 'take' } | { type: 'done' };
export const rank = (c: number) => c % 9;
export const suit = (c: number) => Math.floor(c / 9);

export function deal(transfer: boolean): Durak {
  const deck = Array.from({ length: 36 }, (_, i) => i);
  for (let i = 35; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const hands = [deck.splice(0, 6), deck.splice(0, 6)];
  const trump = deck[0]; // нижняя карта, берётся последней
  const low = (h: number[]) => Math.min(99, ...h.filter((c) => suit(c) === suit(trump)).map(rank));
  return { deck, hands, table: [], trump, attacker: low(hands[1]) === low(hands[0]) ? Math.round(Math.random()) : low(hands[1]) < low(hands[0]) ? 1 : 0, taking: false, transfer, winner: null };
}

export const actor = (s: Durak) => !s.taking && s.table.some((p) => p.d === undefined) ? 1 - s.attacker : s.attacker;
export const beats = (s: Durak, d: number, a: number) =>
  suit(d) === suit(a) ? rank(d) > rank(a) : suit(d) === suit(s.trump);

export function act(s: Durak, seat: number, x: Action): Durak | null {
  if (s.winner !== null || seat !== actor(s)) return null;
  const n: Durak = JSON.parse(JSON.stringify(s));
  const def = 1 - n.attacker, defending = seat === def;
  if (x.type === 'take') {
    if (!defending) return null;
    n.taking = true;
  } else if (x.type === 'done') {
    if (defending || !n.table.length) return null;
    finish(n);
    return n;
  } else {
    const i = n.hands[seat].indexOf(x.card);
    if (i < 0) return null;
    if (x.type === 'transfer') {
      if (!defending || !n.transfer || n.table.some((p) => p.d !== undefined || rank(p.a) !== rank(x.card))) return null;
      if (n.hands[n.attacker].length < n.table.length + 1) return null;
      n.table.push({ a: x.card });
      n.attacker = seat;
    } else if (defending) {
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
    n.hands[seat].splice(i, 1);
  }
  const allBeaten = n.table.every((p) => p.d !== undefined);
  if (!n.taking && allBeaten && n.table.length && n.hands.some((h) => !h.length)) finish(n);
  return n;
}

function finish(s: Durak) {
  const def = 1 - s.attacker;
  const cards = s.table.flatMap((p) => p.d === undefined ? [p.a] : [p.a, p.d]);
  if (s.taking) s.hands[def].push(...cards);
  for (const i of [s.attacker, def])
    while (s.hands[i].length < 6 && s.deck.length) s.hands[i].push(s.deck.pop()!);
  if (!s.taking) s.attacker = def;
  s.table = [];
  s.taking = false;
  const out = s.hands.map((h) => !h.length);
  if (!s.deck.length && (out[0] || out[1])) s.winner = out[0] && out[1] ? 'draw' : out[0] ? 0 : 1;
}

export const view = (s: Durak, seat: number) => ({
  hand: s.hands[seat] ?? [], counts: s.hands.map((h) => h.length), table: s.table, deck: s.deck.length,
  trump: s.trump, actor: actor(s), attacker: s.attacker, taking: s.taking, transfer: s.transfer, winner: s.winner,
});
export type View = ReturnType<typeof view>;
