import { useEffect, useState } from 'react';
import { latest } from './Clock';
import WebApp from '@twa-dev/sdk';

type Info = { bank: number[] | null; names?: (string | null)[]; at: number };
const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

// карточка игрока над и под доской; в онлайне берёт имя и часы из событий сервера
export default function Player({ mine, mode, active, color, title, note }: { mine: boolean; mode: string; active: boolean; color: 'w' | 'b'; title?: string; note?: string }) {
  const [info, setInfo] = useState<Info | null>(() => latest && { ...(latest as any), at: Date.now() });
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const on = (e: Event) => { const d = (e as CustomEvent).detail; setNow(Date.now()); setInfo(d && { ...d, at: Date.now() }); };
    const t = setInterval(() => setNow(Date.now()), 1000);
    window.addEventListener('clock', on);
    return () => { clearInterval(t); window.removeEventListener('clock', on); };
  }, []);
  const i = mine ? 0 : 1, user = WebApp.initDataUnsafe.user;
  const name = title ?? (mode === 'local' ? (color === 'w' ? 'Белые' : 'Чёрные') : mine ? user?.first_name ?? 'Вы' : mode === 'bot' ? 'Бот' : info?.names?.[1] ?? 'Соперник');
  const time = mode === 'online' && info?.bank ? mmss(Math.max(0, info.bank[i] - (active ? now - info.at : 0))) : null;
  return (
    <div className={`pcard ${active ? 'turn' : ''}`}>
      {mine && mode !== 'local' && user?.photo_url ? <img src={user.photo_url} alt="" /> : <span className={`ava ${color}`}>{mode === 'bot' && !mine ? '🤖' : name[0]}</span>}
      <b>{name}<small>{note ?? (color === 'w' ? 'белые' : 'чёрные')}</small></b>
      {time && <time>{time}</time>}
    </div>
  );
}
