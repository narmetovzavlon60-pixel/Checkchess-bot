import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import WebApp from '@twa-dev/sdk';
import { Action, View, deal, act, view, actor, rank, suit, beats } from './ai/durakRules';
import { durakMove } from './ai/durakBot';
import { useReward } from './data/themesShop';
import Player from './Players';
import { clock } from './Clock';
import { sound, muted, toggleMute } from './utils/sound';
import { Face } from './Face';

type Mode = 'menu' | 'bot' | 'local' | 'online';
const name = (c: number) => ['6', '7', '8', '9', '10', 'В', 'Д', 'К', 'Т'][rank(c)] + '♠♣♦♥'[suit(c)];
const Card = ({ c, onClick, on, dim }: { c: number; onClick?: () => void; on?: boolean; dim?: boolean }) =>
  <button className={`card ${suit(c) > 1 ? 'red' : ''} ${on ? 'sel' : ''} ${dim === undefined ? '' : dim ? 'dim' : 'ok'}`} onClick={onClick}><Face label={name(c)} /></button>;

export default function DurakGame({ uid, invited }: { uid: string; invited?: string }) {
  const [mode, setMode] = useState<Mode>(invited ? 'online' : 'menu');
  const [code, setCode] = useState(invited ?? '');
  const [transfer, setTransfer] = useState(false);
  const [count, setCount] = useState(2);
  const [state, setState] = useState(() => deal(false));
  const [remote, setRemote] = useState<View>();
  const [role, setRole] = useState('');
  const [joined, setJoined] = useState(0);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(-1);
  const [target, setTarget] = useState<number>();
  const [rules, setRules] = useState(false);
  const [mute, setMute] = useState(muted);
  const socket = useRef<Socket>();
  const many = code[0] === 'K';

  const seat = mode === 'online' ? (many ? (/^\d$/.test(role) ? +role : -1) : role === 'w' ? 0 : role === 'b' ? 1 : -1) : mode === 'bot' ? 0 : actor(state);
  const v = mode === 'online' ? remote : view(state, seat);
  const hidden = mode === 'local' && shown !== seat && state.winner === null;
  const mine = !!v && v.winner === null && v.actor === seat && (mode !== 'online' || ready);
  const defending = !!v && seat === v.defender;

  useEffect(() => {
    if (mode !== 'bot' || actor(state) === 0 || state.winner !== null) return;
    const t = setTimeout(() => {
      const bot = actor(state), next = act(state, bot, durakMove(state, bot));
      if (next) { sound(next.winner !== null ? 'end' : 'card'); setState(next); }
    }, 700);
    return () => clearTimeout(t);
  }, [state, mode]);

  useEffect(() => {
    if (mode !== 'online' || !code) return;
    const s = io(import.meta.env.VITE_SOCKET_URL);
    socket.current = s;
    s.on('connect', () => s.emit('join', { code, id: uid, initData: WebApp.initData }));
    s.on('disconnect', () => setReady(false));
    s.on('role', setRole);
    s.on('state', (x: { dk?: View; ready: boolean; joined: number; clock: any }) => {
      clock(x.clock, s); setRemote(x.dk); setJoined(x.joined); setReady(code[0] === 'K' ? !!x.dk : x.ready); setTarget(undefined); sound('card');
    });
    return () => { s.disconnect(); clock(null); setRemote(undefined); setReady(false); };
  }, [mode, code]);

  function send(x: Action) {
    if (!mine) return;
    if (mode === 'online') { socket.current?.emit('move', { action: x }); return; }
    const next = act(state, seat, x);
    if (!next) return;
    sound(next.winner !== null ? 'end' : x.type === 'take' ? 'capture' : 'card');
    WebApp.HapticFeedback.impactOccurred('light');
    if (actor(next) !== seat) setShown(-1);
    setState(next);
    setTarget(undefined);
  }
  const begin = (m: Mode) => {
    sound('click'); setState(deal(transfer, count)); setShown(-1); setMode(m);
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
    setCode(m !== 'online' ? '' : count === 2 ? 'D' + (transfer ? 'T' : 'P') + rand : 'K' + (transfer ? 'T' : 'P') + count + rand.slice(0, 3));
  };
  const again = () => (mode === 'online' ? socket.current?.emit('move', { action: { type: 'again' } }) : begin(mode));
  const share = () => WebApp.openTelegramLink('https://t.me/share/url?url=' +
    encodeURIComponent(`https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=room_${code}`));
  const who = (i: number) => mode !== 'local' && i === seat ? 'Вы' : mode === 'bot' ? `Бот ${i}` : `Игрок ${i + 1}`;
  const can = (c: number) => {
    if (!mine || !v) return false;
    if (defending && !v.taking && v.table.some((p) => p.d === undefined)) return v.table.some((p) => p.d === undefined && beats(v as any, c, p.a));
    const ranks = v.table.flatMap((p) => p.d === undefined ? [rank(p.a)] : [rank(p.a), rank(p.d)]);
    return !v.table.length || (ranks.includes(rank(c)) && v.table.length < 6 && v.table.filter((p) => p.d === undefined).length < v.counts[v.defender]);
  };
  useReward(!!v && v.winner !== null, mode !== 'local' && !!v && v.winner !== 'draw' && v.loser !== seat && seat >= 0, mode !== 'local' && v?.loser === seat);

  return (
    <main>
      <header>
        {mode !== 'menu' && <button onClick={() => begin('menu')}>Меню</button>}
        <h1>Дурак</h1>
        <button aria-label="Звук" onClick={() => setMute(toggleMute())}>{mute ? '🔇' : '🔊'}</button>
        <button aria-label="Правила" onClick={() => setRules(!rules)}>?</button>
      </header>
      {rules && <p className="panel">36 карт, по 6 на руках, от 2 до 4 игроков. Первым ходит младший козырь. Отбивается следующий по кругу, остальные подкидывают по очереди. В переводном можно перевести ход картой того же достоинства. Проигрывает тот, кто остался с картами.</p>}
      {mode === 'menu' ? (
        <nav>
          <label>Игроков <select value={count} onChange={(e) => setCount(+e.target.value)}><option>2</option><option>3</option><option>4</option></select></label>
          <label><input type="checkbox" checked={transfer} onChange={() => setTransfer(!transfer)} /> Переводной</label>
          <button onClick={() => begin('online')}>Онлайн (комната)</button>
          <button onClick={() => begin('bot')}>Играть с ботом</button>
          <button onClick={() => begin('local')}>На одном экране</button>
        </nav>
      ) : hidden ? (
        <div className="panel">
          <p>Передайте телефон Игроку {actor(state) + 1}</p>
          <button onClick={() => setShown(actor(state))}>Я готов, показать карты</button>
        </div>
      ) : !v ? (
        <div className="panel">
          <p>{many && joined ? `Ждём игроков: ${joined} из ${code[2]}` : 'Подключаемся к серверу…'}</p>
          <button onClick={share}>Пригласить друга</button>
        </div>
      ) : (
        <>
          <div className="rivals">
            {v.counts.map((_, k) => (Math.max(seat, 0) + 1 + k) % v.counts.length).slice(0, -1).map((i) => (
              <Player key={i} mine={false} mode={many ? 'local' : mode} color="b" active={v.winner === null && v.actor === i} title={who(i)} note={`карт: ${v.counts[i]}${i === v.defender ? ' · отбивается' : ''}`} />
            ))}
          </div>
          <div className={`felt durak-felt ${v.attacker === seat ? 'atk-me' : 'atk-them'}`}>
            <div className="deck">
              <Card c={v.trump} />
              {v.deck > 1 && <span className="card back" />}
              <b>{v.deck}</b><small>козырь {name(v.trump)}</small>
            </div>
            <div className="cards table">
              {v.table.map((p, i) => (
                <span key={p.a}><Card c={p.a} on={target === i} onClick={() => setTarget(i)} />{p.d !== undefined && <Card c={p.d} />}</span>
              ))}
              {!v.table.length && <em className="hint">{mine ? 'Нажмите на светящуюся карту' : 'Стол пуст'}</em>}
            </div>
          </div>
          <p className={`banner ${mine ? 'go' : ''}`} aria-live="polite">{v.winner === 'draw' ? 'Ничья' : v.winner !== null ? `${who(v.loser!)}: дурак`
            : mode === 'online' && !ready ? 'Ждём соперника: отправьте приглашение' : !mine ? `Ходит: ${who(v.actor)}`
            : defending ? 'Отбивайтесь или возьмите карты' : !v.table.length ? 'Ваш ход: атакуйте' : 'Подкиньте или нажмите «Бито»'}</p>
          <div className="cards hand">{v.hand.map((c) => <Card key={c} c={c} dim={!can(c)} onClick={() => send({ type: 'play', card: c, target })} />)}</div>
          <div className="actions">
            {mine && defending && !v.taking && <>
              <button className="danger" onClick={() => send({ type: 'take' })}>Взять карты</button>
              {v.transfer && v.table.every((p) => p.d === undefined) && v.hand.filter((c) => rank(c) === rank(v.table[0].a)).map((c) =>
                <button key={c} onClick={() => send({ type: 'transfer', card: c })}>Перевести {name(c)}</button>)}
            </>}
            {mine && !defending && v.table.length > 0 && <button className="gold" onClick={() => send({ type: 'done' })}>{v.taking ? 'Отдать' : 'Бито'}</button>}
          </div>
          {mode === 'online' && <p className="panel">Комната {code}. {seat < 0 && 'Вы зритель. '}<button onClick={share}>Пригласить друга</button></p>}
          {v.winner !== null && (mode !== 'online' || many) && <button onClick={again}>Новая партия</button>}
        </>
      )}
    </main>
  );
}
