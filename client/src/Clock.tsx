import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { useReward } from './data/themesShop';
import { sound } from './utils/sound';

type Info = { left: number | null; lost: boolean | null; over: boolean; reason?: string; voted: boolean; offered: boolean; code: string; player: boolean; tour: boolean;
  agreed: boolean; drawMine: boolean; drawTheirs: boolean; log: string[]; running: boolean | null; bank: number[] | null };
const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
type State = Info & { at: number; until: number | null; socket: Socket };
export const clock = (info: Info | null, socket?: Socket) => window.dispatchEvent(new CustomEvent('clock', { detail: info && { ...info, socket } }));

export default function Clock() {
  const [state, setState] = useState<State | null>(null);
  const [now, setNow] = useState(Date.now());
  const [sure, setSure] = useState(false);
  const [emote, setEmote] = useState('');
  useEffect(() => {
    if (!state?.socket) return;
    let timer: number;
    const on = (e: string) => { setEmote(e); clearTimeout(timer); timer = window.setTimeout(() => setEmote(''), 2000); };
    state.socket.on('emote', on);
    return () => { state.socket.off('emote', on); clearTimeout(timer); };
  }, [state?.socket]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<State | null>).detail;
      setNow(Date.now()); setSure(false);
      setState(d && { ...d, at: Date.now(), until: d.left != null ? Date.now() + d.left : null });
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
  useReward(lost !== null || !!state?.agreed, lost === false, lost === true);
  if (!state) return null;
  const s = state.until === null ? null : Math.max(0, Math.ceil((state.until - now) / 1000));
  const send = (name: string) => { sound('click'); state.socket.emit(name); };
  const duel = state.player && state.code[0] !== 'P';
  return (
    <div className="match">
      {lost !== null && <p className="clock low">{state.reason === 'resign' ? (lost ? 'Вы сдались' : 'Соперник сдался: вы победили') : lost ? 'Время вышло: вы проиграли' : 'Время вышло: вы победили'}</p>}
      {state.agreed && <p className="clock">Ничья по согласию</p>}
      {state.bank && <div className="banks">{['Вы', 'Соперник'].map((name, i) => {
        const active = !state.over && state.running === (i === 0);
        return <span key={name} className={`clock ${active ? 'on' : ''}`}>{name} {mmss(Math.max(0, state.bank![i] - (active ? now - state.at : 0)))}</span>;
      })}</div>}
      {state.log.length > 0 && <div className="moves">{state.log.map((m, i) => <span key={i}>{i % 2 === 0 && <b>{i / 2 + 1}.</b>} {m}</span>).reverse()}</div>}
      {!state.bank && s !== null && !state.over && <p className={`clock ${s <= 10 ? 'low' : ''}`}>⏱ {s} с на ход</p>}
      {duel && !state.over && state.bank && <button disabled={state.drawMine} onClick={() => send('draw')}>{state.drawTheirs ? 'Принять ничью' : state.drawMine ? 'Ничья предложена' : '🤝 Ничья'}</button>}
      {duel && !state.over && state.until !== null && <button onClick={() => (sure ? send('resign') : setSure(true))}>{sure ? 'Точно сдаться?' : '🏳 Сдаться'}</button>}
      {state.player && <div className="emotes">{['👍', '😄', '😮', '😢', '🔥', '🤝'].map((e) => <button key={e} onClick={() => state.socket.emit('emote', e)}>{e}</button>)}</div>}
      {emote && <span className="bubble">{emote}</span>}
      {duel && state.over && !state.tour && <button disabled={state.voted} onClick={() => send('rematch')}>{state.voted ? 'Ждём ответа соперника' : state.offered ? 'Соперник предлагает реванш' : '↻ Реванш'}</button>}
    </div>
  );
}
