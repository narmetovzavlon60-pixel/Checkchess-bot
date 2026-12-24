import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { useReward } from './data/themesShop';
import { sound } from './utils/sound';

type Info = { left: number | null; lost: boolean | null; over: boolean; reason?: string; voted: boolean; offered: boolean; code: string; player: boolean };
type State = Info & { until: number | null; socket: Socket };
export const clock = (info: Info | null, socket?: Socket) => window.dispatchEvent(new CustomEvent('clock', { detail: info && { ...info, socket } }));

export default function Clock() {
  const [state, setState] = useState<State | null>(null);
  const [now, setNow] = useState(Date.now());
  const [sure, setSure] = useState(false);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<State | null>).detail;
      setNow(Date.now()); setSure(false);
      setState(d && { ...d, until: d.left != null ? Date.now() + d.left : null });
      // запоминаем незаконченную партию, чтобы в неё можно было вернуться
      if (d?.player) {
        if (d.over) localStorage.removeItem('last');
        else localStorage.setItem('last', JSON.stringify({ code: d.code, at: Date.now() }));
      }
    };
    const t = setInterval(() => setNow(Date.now()), 1000);
    window.addEventListener('clock', on);
    return () => { clearInterval(t); window.removeEventListener('clock', on); };
  }, []);
  const lost = state?.lost ?? null;
  useReward(lost !== null, lost === false, lost === true);
  if (!state) return null;
  const s = state.until === null ? null : Math.max(0, Math.ceil((state.until - now) / 1000));
  const send = (name: string) => { sound('click'); state.socket.emit(name); };
  const duel = state.player && state.code[0] !== 'P';
  return (
    <div className="match">
      {lost !== null && <p className="clock low">{state.reason === 'resign' ? (lost ? 'Вы сдались' : 'Соперник сдался: вы победили') : lost ? 'Время вышло: вы проиграли' : 'Время вышло: вы победили'}</p>}
      {s !== null && !state.over && <p className={`clock ${s <= 10 ? 'low' : ''}`}>⏱ {s} с на ход</p>}
      {duel && !state.over && state.until !== null && <button onClick={() => (sure ? send('resign') : setSure(true))}>{sure ? 'Точно сдаться?' : '🏳 Сдаться'}</button>}
      {duel && state.over && <button disabled={state.voted} onClick={() => send('rematch')}>{state.voted ? 'Ждём ответа соперника' : state.offered ? 'Соперник предлагает реванш' : '↻ Реванш'}</button>}
    </div>
  );
}
