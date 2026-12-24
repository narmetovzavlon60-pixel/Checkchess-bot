export const LEAGUES = [
  { from: 0, name: 'Бронза', icon: '🥉' }, { from: 1100, name: 'Серебро', icon: '🥈' },
  { from: 1250, name: 'Золото', icon: '🥇' }, { from: 1450, name: 'Алмаз', icon: '💎' },
];
export const league = (rating: number) => [...LEAGUES].reverse().find((l) => rating >= l.from)!;
export const nextLeague = (rating: number) => LEAGUES.find((l) => l.from > rating);
