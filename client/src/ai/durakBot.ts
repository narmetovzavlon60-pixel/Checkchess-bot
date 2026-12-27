import { Durak, Action, act, rank, suit, defender } from './durakRules';

export function durakMove(s: Durak, seat: number): Action {
  const trump = (c: number) => suit(c) === suit(s.trump);
  const hand = [...s.hands[seat]].sort((a, b) => rank(a) + (trump(a) ? 20 : 0) - rank(b) - (trump(b) ? 20 : 0));
  if (seat === defender(s) && !s.taking && s.table.some((p) => p.d === undefined)) {
    for (const card of hand) if (!trump(card) && act(s, seat, { type: 'transfer', card })) return { type: 'transfer', card };
    for (const card of hand) if (act(s, seat, { type: 'play', card })) return { type: 'play', card };
    return { type: 'take' };
  }
  for (const card of hand) {
    if (s.table.length && trump(card) && s.deck.length) continue; // козыри бережём
    if (act(s, seat, { type: 'play', card })) return { type: 'play', card };
  }
  return { type: 'done' };
}
