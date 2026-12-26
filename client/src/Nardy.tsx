import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import WebApp from '@twa-dev/sdk';
import { Nardy, Step, start, legal, act } from './ai/nardyRules';
import { nardyMove } from './ai/nardyBot';
import { useReward } from './data/themesShop';
import Player from './Players';
import { clock } from './Clock';
import { sound, muted, toggleMute } from './utils/sound';

type Mode = 'menu' | 'bot' | 'local' | 'online';
export default function NardyGame({ uid, invited }: { uid: string; invited?: string }) {
  const [mode, setMode] = useState<Mode>(invited ? 'online' : 'menu');
  const [code, setCode] = useState(invited ?? '');
  const [s, setState] = useState<Nardy>(start);
  const [human, setHuman] = useState(0);
  const [sel, setSel] = useState(-1);
  const [role, setRole] = useState('');
  const [ready, setReady] = useState(false);
  const [rules, setRules] = useState(false);
  const [mute, setMute] = useState(muted);
  const socket = useRef<Socket>();
  const seat = mode === 'online' ? (role === 'w' ? 0 : role === 'b' ? 1 : -1) : mode === 'bot' ? human : s.turn;
  const mine = s.winner === null && seat === s.turn && (mode !== 'online' || ready);
  const moves = mine ? legal(s) : [];
  useReward(s.winner !== null, mode !== 'local' && s.winner === seat, mode !== 'local' && seat >= 0 && s.winner === 1 - seat);

  useEffect(() => {
    if (mode !== 'bot' || s.turn === human || s.winner !== null) return;
    const t = setTimeout(() => { const n = act(s, s.turn, nardyMove(s)); if (n) { sound(n.turn !== s.turn ? 'dice' : 'move'); setState(n); } }, 700);
    return () => clearTimeout(t);
  }, [s, mode, human]);
  useEffect(() => {
    if (mode !== 'online' || !code) return;
    const io_ = io(import.meta.env.VITE_SOCKET_URL);
    socket.current = io_;
    io_.on('connect', () => io_.emit('join', { code, id: uid, initData: WebApp.initData }));
    io_.on('disconnect', () => setReady(false));
    io_.on('role', setRole);
    io_.on('state', (x: { nd: Nardy; ready: boolean }) => { clock((x as any).clock, io_); setState(x.nd); setReady(x.ready); setSel(-1); sound('move'); });
    return () => { io_.disconnect(); clock(null); setReady(false); };
  }, [mode, code]);

  function play(m: Step) {
    setSel(-1);
    if (mode === 'online') { socket.current?.emit('move', { action: m }); return; }
    const n = act(s, seat, m);
    if (!n) return;
    sound(n.winner !== null ? 'end' : n.turn !== s.turn ? 'dice' : 'move');
    WebApp.HapticFeedback.impactOccurred('light');
    setState(n);
  }
  const begin = (m: Mode) => {
    sound('click'); setHuman(Math.round(Math.random())); setState(start()); setSel(-1); setMode(m);
    setCode(m === 'online' ? 'N' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0') : '');
  };
  const share = () => WebApp.openTelegramLink('https://t.me/share/url?url=' +
    encodeURIComponent(`https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=room_${code}`));

  // to, i: пункты доски в координатах первого игрока
  const board = (p: number, i: number) => p ? (i + 12) % 24 : i;
  const targets = new Map(moves.filter((m) => m.from === sel && sel + m.die < 24).map((m) => [board(s.turn, sel + m.die), m]));
  const bear = moves.find((m) => m.from === sel && sel + m.die >= 24);
  function tap(i: number) {
    const target = targets.get(i);
    if (target) return play(target);
    const from = board(s.turn, i);
    setSel(moves.some((m) => m.from === from) ? from : -1);
  }
  const point = (i: number) => {
    const p = s.own[0][i] ? 0 : 1, n = s.own[p][board(p, i)];
    const active = moves.some((m) => board(s.turn, m.from) === i);
    return (
      <button key={i} aria-label={`Пункт ${i + 1}: ${n}`} onClick={() => tap(i)}
        className={`${targets.has(i) ? 'target' : ''} ${sel >= 0 && board(s.turn, sel) === i ? 'sel' : ''} ${active ? 'can' : ''}`}>
        {Array.from({ length: Math.min(n, 5) }, (_, k) => <i key={k} className={p ? 'b' : 'w'}>{k === 4 && n > 5 ? n : ''}</i>)}
      </button>
    );
  };
  return (
    <main>
      <header>
        {mode !== 'menu' && <button onClick={() => begin('menu')}>Меню</button>}
        <h1>Нарды</h1>
        <button aria-label="Звук" onClick={() => setMute(toggleMute())}>{mute ? '🔇' : '🔊'}</button>
        <button aria-label="Правила" onClick={() => setRules(!rules)}>?</button>
      </header>
      {rules && <p className="panel">Длинные нарды: оба идут против часовой стрелки, на занятый соперником пункт вставать нельзя. С «головы» снимают одну шашку за ход (в первый ход при 3-3, 4-4, 6-6 две). Заведите все 15 шашек в дом и выведите первым.</p>}
      {mode === 'menu' ? (
        <nav>
          <button onClick={() => begin('online')}>Онлайн (комната)</button>
          <button onClick={() => begin('bot')}>Играть с ботом</button>
          <button onClick={() => begin('local')}>На одном экране</button>
        </nav>
      ) : (
        <>
          <p aria-live="polite">{s.winner !== null ? `Победили ${s.winner ? 'чёрные' : 'белые'}` : mode === 'online' && !ready ? 'Ждём соперника: отправьте приглашение' : `Ход ${s.turn ? 'чёрных' : 'белых'}${mine ? ' (вы)' : ', ждите'}`}</p>
          <Player mine={false} mode={mode} color={seat === 1 && mode !== 'local' ? 'w' : 'b'} active={s.winner === null && s.turn === (seat === 1 && mode !== 'local' ? 0 : 1)} />
          <div className="nardy">
            <div className="row top">{Array.from({ length: 12 }, (_, k) => point(11 - k))}</div>
            <div className="dice">{s.rolled.map((d, k) => <span key={`${k}${d}${s.turn}`} className={`die d${d}`} aria-label={String(d)}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>)}</div>
            <div className="row">{Array.from({ length: 12 }, (_, k) => point(12 + k))}</div>
          </div>
          <Player mine mode={mode} color={seat === 1 && mode !== 'local' ? 'b' : 'w'} active={s.winner === null && s.turn === (seat === 1 && mode !== 'local' ? 1 : 0)} />
          <p>Выведено: белые {s.off[0]}, чёрные {s.off[1]}</p>
          {bear && <div className="actions"><button className="gold" onClick={() => play(bear)}>Выбросить шашку</button></div>}
          {mode === 'online' && <p className="panel">Комната {code}. <button onClick={share}>Пригласить друга</button></p>}
          {mode !== 'online' && <button onClick={() => begin(mode)}>Новая партия</button>}
        </>
      )}
    </main>
  );
}
