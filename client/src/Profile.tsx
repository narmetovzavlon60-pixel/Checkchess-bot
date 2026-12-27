import { useEffect, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { league, nextLeague } from './league';
import { useShop } from './data/themesShop';

type Stat = { rating: number; wins: number; losses: number; draws: number; game?: string };
type Me = Stat & { place: number; games?: Stat[] };
const NAMES: Record<string, string> = { C: 'Шахматы', S: 'Шашки', N: 'Нарды', U: 'Уголки', M: 'Морской бой' };

export default function Profile() {
  const save = useShop();
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    fetch(`${import.meta.env.VITE_SOCKET_URL}/me`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: WebApp.initData }) })
      .then((r) => (r.ok ? r.json() : null)).then(setMe).catch(() => {});
  }, []);
  const s = me ?? { rating: 1000, wins: 0, losses: 0, draws: 0 };
  const now = league(s.rating), next = nextLeague(s.rating), total = s.wins + s.losses + s.draws;
  const cells: [string, string | number][] = [['Место', me ? me.place : '—'], ['Онлайн-партий', total], ['Доля побед', total ? `${Math.round((s.wins / total) * 100)}%` : '—'],
    ['Победы', s.wins], ['Поражения', s.losses], ['Ничьи', s.draws], ['Всего партий', save.games], ['Дней подряд', save.streak], ['Монеты', save.coins]];
  return (
    <main>
      <h1>{WebApp.initDataUnsafe.user?.first_name ?? 'Гость'}</h1>
      <div className="hero"><div>{now.icon} {now.name}<strong>{s.rating}</strong></div></div>
      {next && <p className="panel"><span>До следующей лиги</span> <b>{next.from - s.rating}</b><progress className="bar" value={s.rating - now.from} max={next.from - now.from} /></p>}
      <div className="grid">{cells.map(([name, value]) => <div key={name} className="panel cell"><b>{value}</b><small>{name}</small></div>)}</div>
      {!!me?.games?.some((g) => NAMES[g.game!]) && <><h2>По играм</h2>
        <ul className="panel top">{me.games.filter((g) => NAMES[g.game!]).map((g) => <li key={g.game}><span>{NAMES[g.game!]}</span> {league(g.rating).icon}<b>{g.rating}</b></li>)}</ul></>}
    </main>
  );
}
