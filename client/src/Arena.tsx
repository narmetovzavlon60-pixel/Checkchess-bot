import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import WebApp from '@twa-dev/sdk';
import { sound } from './utils/sound';

type Info = { game: string; open: boolean; left: number; table: { name: string; points: number; games: number }[] };
const NAMES: Record<string, string> = { C: 'Шахматы', S: 'Шашки', N: 'Нарды', D: 'Дурак', U: 'Уголки', M: 'Морской бой' };
const hms = (ms: number) => new Date(Math.max(0, ms)).toISOString().slice(11, 19);

export default function Arena({ onFound }: { onFound: (code: string) => void }) {
  const [info, setInfo] = useState<(Info & { at: number }) | null>(null);
  const [searching, setSearching] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const load = () => fetch(`${import.meta.env.VITE_SOCKET_URL}/arena`).then((r) => r.json()).then((x: Info) => setInfo({ ...x, at: Date.now() })).catch(() => {});
    load();
    const a = setInterval(load, 15000), b = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }, []);
  useEffect(() => {
    if (!searching) return;
    const s = io(import.meta.env.VITE_SOCKET_URL);
    s.on('connect', () => s.emit('arena', { initData: WebApp.initData }));
    s.on('found', (code: string) => { sound('win'); onFound(code); });
    return () => { s.disconnect(); };
  }, [searching]);
  return (
    <main>
      <h1>🏟 Вечерняя арена</h1>
      {!info ? <div className="loader wait" /> : <>
        <div className="hero"><div>{NAMES[info.game]}<strong>{hms(info.left - (now - info.at))}</strong>{info.open ? 'до конца арены' : 'до начала в 20:00'}</div></div>
        {info.open && <div className="actions"><button className="gold" onClick={() => setSearching(!searching)}>{searching ? 'Ищем соперника… Отмена' : 'Играть'}</button></div>}
        <p className="panel">Победа 1 очко, ничья ½. Играйте партию за партией, пока идёт арена.</p>
        {info.table.length > 0 && <ol className="panel top">{info.table.map((p, i) => <li key={i}>{p.name} · {p.games}<b>{p.points}</b></li>)}</ol>}
      </>}
    </main>
  );
}
