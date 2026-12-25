import { useEffect, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { sound } from './utils/sound';

type View = { id: string; game: string; started: boolean; owner: boolean; joined: boolean; left: number; table: { name: string; points: number }[]; games: { rival: string; code: string; result: string | null }[] };
const NAMES: Record<string, string> = { C: 'Шахматы', S: 'Шашки', D: 'Дурак', N: 'Нарды', U: 'Уголки', M: 'Морской бой' };

export default function Tournament({ invited }: { invited?: string }) {
  const [id, setId] = useState(invited ?? localStorage.getItem('tour') ?? '');
  const [t, setT] = useState<View | null>(null);
  const [error, setError] = useState('');

  async function call(body: object) {
    try {
      const r = await fetch(`${import.meta.env.VITE_SOCKET_URL}/t`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: WebApp.initData, id, ...body }) });
      if (r.status === 404) { localStorage.removeItem('tour'); setId(''); setT(null); return; }
      if (!r.ok) throw new Error();
      const v: View = await r.json();
      localStorage.setItem('tour', v.id); setId(v.id); setT(v); setError('');
    } catch { setError('Нет связи с сервером. Откройте игру через Telegram и попробуйте ещё раз.'); }
  }
  useEffect(() => {
    if (!id) return;
    void call({ action: 'get' });
    const timer = setInterval(() => void call({ action: 'get' }), 5000);
    return () => clearInterval(timer);
  }, [id]);

  const play = (code: string) => { sound('click'); sessionStorage.setItem('room', code); location.reload(); };
  const share = () => WebApp.openTelegramLink('https://t.me/share/url?url=' +
    encodeURIComponent(`https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=room_${id}`));
  const leave = () => { localStorage.removeItem('tour'); setId(''); setT(null); };

  return (
    <main>
      <h1>🏆 Турнир</h1>
      {error && <p className="panel">{error}</p>}
      {!id && <>
        <p className="panel">Каждый играет с каждым, до 8 участников. Победа 1 очко, ничья ½. Выберите игру:</p>
        <nav className="chips">{Object.entries(NAMES).map(([g, name]) => <button key={g} onClick={() => call({ action: 'create', game: g })}>{name}</button>)}</nav>
      </>}
      {t && <>
        <p>{NAMES[t.game]} · {t.id}</p>
        <ol className="panel top">{t.table.map((p, i) => <li key={i}>{p.name}<b>{p.points}</b></li>)}</ol>
        {!t.started && <div className="actions">
          {!t.joined && <button className="gold" onClick={() => call({ action: 'join' })}>Участвовать</button>}
          {t.joined && <button onClick={share}>Пригласить друга</button>}
          {t.owner && t.table.length > 1 && <button className="gold" onClick={() => call({ action: 'start' })}>Начать турнир</button>}
        </div>}
        {t.started && <>
          <h2>Ваши партии</h2>
          {t.games.map((g) => <div key={g.code} className="actions">
            {g.result === null ? <button onClick={() => play(g.code)}>Играть: {g.rival}</button> : <button disabled>{g.rival}: {g.result}</button>}
          </div>)}
          {t.left === 0 && <p className="panel">Турнир завершён</p>}
        </>}
        <button onClick={leave}>Другой турнир</button>
      </>}
    </main>
  );
}
