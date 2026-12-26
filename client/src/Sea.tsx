import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import WebApp from '@twa-dev/sdk';
import { Sea, SeaAction, SeaView, start, act, view, board } from './ai/seaRules';
import { useReward } from './data/themesShop';
import Player from './Players';
import { clock } from './Clock';
import { sound } from './utils/sound';

type Mode = 'menu' | 'bot' | 'local' | 'online';
// бот добивает раненого, иначе стреляет в шахматном порядке
function botShot(s: Sea) {
  const b = board(s, 0, false), free = [...b].flatMap((v, i) => (v === '.' ? [i] : []));
  const hit = [...b].flatMap((v, i) => (v === 'x' ? [i] : []));
  const near = free.filter((c) => hit.some((h) => (Math.abs(c - h) === 10 || (Math.abs(c - h) === 1 && Math.floor(c / 10) === Math.floor(h / 10)))));
  const line = near.filter((c) => hit.some((h) => hit.includes(2 * h - c) && Math.abs(c - h) % (hit.length > 1 ? 1 : 100) === 0));
  const checker = free.filter((c) => (Math.floor(c / 10) + c) % 2 === 0);
  const pool = line.length ? line : near.length ? near : checker.length ? checker : free;
  return pool[Math.floor(Math.random() * pool.length)];
}
const fresh = (bot: boolean) => { const s = start(); return bot ? act(s, 1, { type: 'ready' })! : s; };

export default function SeaGame({ uid, invited }: { uid: string; invited?: string }) {
  const [mode, setMode] = useState<Mode>(invited ? 'online' : 'menu');
  const [code, setCode] = useState(invited ?? '');
  const [state, setState] = useState(() => fresh(false));
  const [remote, setRemote] = useState<SeaView>();
  const [role, setRole] = useState('');
  const [shown, setShown] = useState(-1);
  const socket = useRef<Socket>();
  const actor = !state.ready[0] ? 0 : !state.ready[1] ? 1 : state.turn;
  const seat = mode === 'online' ? (role === 'w' ? 0 : role === 'b' ? 1 : -1) : mode === 'bot' ? 0 : actor;
  const v = mode === 'online' ? remote : view(state, seat);
  useReward(!!v && v.winner !== null, mode !== 'local' && v?.winner === seat, mode !== 'local' && seat >= 0 && v?.winner === 1 - seat);

  useEffect(() => {
    if (mode !== 'bot' || actor !== 1 || state.winner !== null) return;
    const t = setTimeout(() => { const n = act(state, 1, { type: 'shot', cell: botShot(state) }); if (n) { sound(n.turn === state.turn ? 'boom' : 'splash'); setState(n); } }, 500);
    return () => clearTimeout(t);
  }, [state, mode]);
  useEffect(() => {
    if (mode !== 'online' || !code) return;
    const s = io(import.meta.env.VITE_SOCKET_URL);
    socket.current = s;
    s.on('connect', () => s.emit('join', { code, id: uid, initData: WebApp.initData }));
    s.on('role', setRole);
    s.on('state', (x: { sm: SeaView; clock: any }) => { setRemote(x.sm); clock(x.clock, s); sound('move'); });
    return () => { s.disconnect(); clock(null); setRemote(undefined); };
  }, [mode, code]);

  function send(a: SeaAction) {
    if (mode === 'online') { socket.current?.emit('move', { action: a }); return; }
    const n = act(state, seat, a);
    if (!n) return;
    sound(a.type !== 'shot' ? 'click' : n.winner !== null ? 'end' : n.turn === state.turn ? 'boom' : 'splash');
    WebApp.HapticFeedback.impactOccurred('light');
    setState(n);
  }
  const begin = (m: Mode) => {
    sound('click'); setState(fresh(m === 'bot')); setShown(-1); setMode(m);
    setCode(m === 'online' ? 'M' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0') : '');
  };
  const share = () => WebApp.openTelegramLink('https://t.me/share/url?url=' +
    encodeURIComponent(`https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=room_${code}`));
  const battle = !!v && v.ready[0] && v.ready[1];
  const mine = !!v && battle && v.winner === null && v.turn === seat;
  const grid = (cells: string, shoot?: boolean) => (
    <div className={`sea ${shoot ? '' : 'small'}`}>
      {[...cells].map((c, i) => <button key={i} aria-label={`${'АБВГДЕЖЗИК'[i % 10]}${Math.floor(i / 10) + 1}`} className={c === '.' ? '' : `c${'sox#'.indexOf(c)}`}
        disabled={!shoot || !mine || c !== '.'} onClick={() => send({ type: 'shot', cell: i })}>{c === 'o' ? '•' : c === 'x' || c === '#' ? '✕' : ''}</button>)}
    </div>
  );

  return (
    <main>
      <header>{mode !== 'menu' && <button onClick={() => begin('menu')}>Меню</button>}<h1>Морской бой</h1></header>
      {mode === 'menu' ? (
        <>
          <p className="panel">Потопите весь флот соперника. Попали — стреляете ещё раз. Корабли не касаются друг друга.</p>
          <nav>
            <button onClick={() => begin('online')}>Онлайн (комната)</button>
            <button onClick={() => begin('bot')}>Играть с ботом</button>
            <button onClick={() => begin('local')}>На одном экране</button>
          </nav>
        </>
      ) : mode === 'local' && state.winner === null && shown !== actor ? (
        <div className="panel">
          <p>Передайте телефон Игроку {actor + 1}</p>
          <button onClick={() => setShown(actor)}>Я готов</button>
        </div>
      ) : !v ? <p>Подключаемся к серверу…</p> : (
        <>
          <p className={`banner ${mine ? 'go' : ''}`} aria-live="polite">{v.winner !== null ? (mode === 'local' ? `Победил Игрок ${v.winner + 1}` : v.winner === seat ? 'Победа!' : 'Ваш флот потоплен')
            : !battle ? (seat >= 0 && v.ready[seat] ? 'Ждём соперника' : 'Расставьте корабли') : mine ? 'Ваш выстрел' : 'Стреляет соперник…'}</p>
          <Player mine={false} mode={mode} color="b" active={battle && v.winner === null && v.turn !== seat} title={mode === 'local' ? `Игрок ${2 - seat}` : undefined} note={`на плаву: ${20 - (v.enemy.match(/[x#]/g)?.length ?? 0)} клеток`} />
          {battle && grid(v.enemy, true)}
          {grid(v.mine)}
          <Player mine mode={mode} color="w" active={mine} title={mode === 'local' ? `Игрок ${seat + 1}` : undefined} note={`на плаву: ${20 - (v.mine.match(/[x#]/g)?.length ?? 0)} клеток`} />
          {seat >= 0 && !v.ready[seat] && <div className="actions">
            <button onClick={() => send({ type: 'place' })}>Переставить</button>
            <button className="gold" onClick={() => send({ type: 'ready' })}>Готово</button>
          </div>}
          {mode === 'online' && <p className="panel">Комната {code}. <button onClick={share}>Пригласить друга</button></p>}
          {mode !== 'online' && v.winner !== null && <button onClick={() => begin(mode)}>Новая партия</button>}
        </>
      )}
    </main>
  );
}
