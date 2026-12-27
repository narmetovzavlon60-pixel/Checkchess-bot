import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import WebApp from '@twa-dev/sdk';
import { PokerAction, PokerView, newHand, act, view, evaluate, category, HANDS } from './ai/pokerRules';
import { useReward } from './data/themesShop';
import { pokerMove } from './ai/pokerBot';
import { clock } from './Clock';
import { sound, muted, toggleMute } from './utils/sound';
import { Face } from './Face';

type Mode = 'menu' | 'bot' | 'local' | 'online';
const name = (c: number) => ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'В', 'Д', 'К', 'Т'][c % 13] + '♠♣♦♥'[Math.floor(c / 13)];
const Cards = ({ list }: { list: number[] }) => <>{list.map((c) =>
  <span key={c} className={`card ${c > 25 ? 'red' : ''}`}><Face label={name(c)} /></span>)}</>;

export default function PokerGame({ uid, invited }: { uid: string; invited?: string }) {
  const [mode, setMode] = useState<Mode>(invited ? 'online' : 'menu');
  const [code, setCode] = useState(invited ?? '');
  const [count, setCount] = useState(3);
  const [state, setState] = useState(() => newHand(2));
  const [remote, setRemote] = useState<PokerView>();
  const [joined, setJoined] = useState(0);
  const [role, setRole] = useState('s');
  const [shown, setShown] = useState(-1);
  const [rules, setRules] = useState(false);
  const [mute, setMute] = useState(muted);
  const socket = useRef<Socket>();

  const seat = mode === 'online' ? (role === 's' ? -1 : +role) : mode === 'bot' ? 0 : state.turn;
  const v = mode === 'online' ? remote : view(state, seat);

  useReward(!!v?.done, mode !== 'local' && seat >= 0 && !!v?.info.includes(`Игрок ${seat + 1} получает`));

  useEffect(() => {
    if (mode !== 'bot' || state.done || state.turn === 0) return;
    const t = setTimeout(() => {
      const next = act(state, state.turn, pokerMove(state, state.turn)) ?? act(state, state.turn, { type: 'call' });
      if (next) { sound(next.done ? 'end' : 'card'); setState(next); }
    }, 450);
    return () => clearTimeout(t);
  }, [state, mode]);

  useEffect(() => {
    if (mode !== 'online' || !code) return;
    const s = io(import.meta.env.VITE_SOCKET_URL);
    socket.current = s;
    s.on('connect', () => s.emit('join', { code, id: uid, initData: WebApp.initData }));
    s.on('role', setRole);
    s.on('state', (x: { pk?: PokerView; joined: number }) => { clock((x as any).clock, s); setRemote(x.pk); setJoined(x.joined); sound('card'); });
    return () => { s.disconnect(); clock(null); setRemote(undefined); setJoined(0); };
  }, [mode, code]);

  function send(a: PokerAction) {
    if (mode === 'online') { socket.current?.emit('move', { action: a }); return; }
    const next = act(state, state.turn, a);
    if (!next) return;
    sound(next.done ? 'end' : 'chip');
    WebApp.HapticFeedback.impactOccurred('light');
    setShown(-1);
    setState(next);
  }
  function deal() {
    sound('card');
    if (mode === 'online') socket.current?.emit('move', { action: { type: 'deal' } });
    else { setShown(-1); setState(newHand(state.players.length, state)); }
  }
  const begin = (m: Mode) => {
    sound('click'); setState(newHand(m === 'menu' ? 2 : count)); setShown(-1); setMode(m);
    setCode(m === 'online' ? 'P' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0') : '');
  };
  const share = () => WebApp.openTelegramLink('https://t.me/share/url?url=' +
    encodeURIComponent(`https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=room_${code}`));
  const who = (i: number) => mode !== 'local' && i === seat ? 'Вы' : `Игрок ${i + 1}`;
  const me = v?.players[seat];
  const own = me?.hand ?? [];
  const combo = !v || own.length < 2 ? '' : v.board.length >= 3 ? HANDS[category(evaluate([...own, ...v.board]))] : own[0] % 13 === own[1] % 13 ? 'пара' : 'старшая карта';
  const mine = !!v && !v.done && v.turn === seat && !!me;
  const pot = v?.players.reduce((a, p) => a + p.total, 0) ?? 0;
  const raises = !mine || !v || !me || me.acted ? [] : [...new Set([v.current + v.minRaise, v.current + Math.max(pot, v.minRaise), me.bet + me.chips]
    .map((x) => Math.min(x, me.bet + me.chips)))].filter((x) => x > v.current);

  return (
    <main>
      <header>
        {mode !== 'menu' && <button onClick={() => begin('menu')}>Меню</button>}
        <h1>Покер</h1>
        <button aria-label="Звук" onClick={() => setMute(toggleMute())}>{mute ? '🔇' : '🔊'}</button>
        <button aria-label="Правила" onClick={() => setRules(!rules)}>?</button>
      </header>
      {rules && <p className="panel">Техасский Холдем: 2 своих карты и 5 общих, блайнды 10/20, виртуальные фишки. Побеждает лучшая комбинация из 5 карт. По возрастанию: пара, две пары, тройка, стрит, флеш, фулл-хаус, каре, стрит-флеш.</p>}
      {mode === 'menu' ? (
        <nav>
          <label>Игроков за столом (бот и один экран)
            <select value={count} onChange={(e) => setCount(+e.target.value)}>
              <option>2</option><option>3</option><option>4</option>
            </select>
          </label>
          <button onClick={() => begin('online')}>Онлайн (комната)</button>
          <button onClick={() => begin('bot')}>Играть с ботом</button>
          <button onClick={() => begin('local')}>На одном экране</button>
        </nav>
      ) : mode === 'local' && !state.done && shown !== state.turn ? (
        <div className="panel">
          <p>Передайте телефон Игроку {state.turn + 1}</p>
          <button onClick={() => setShown(state.turn)}>Я готов, показать карты</button>
        </div>
      ) : (
        <>
          {v && <>
            <div className="felt poker-felt">
              <div className="seats">
                {v.players.map((p, i) => i === seat ? null : (
                  <div key={i} className={`seat ${!v.done && v.turn === i ? 'turn' : ''} ${p.folded ? 'out' : ''}`}>
                    <div className="cards mini">{p.hand.length ? <Cards list={p.hand} /> : !p.folded && <><span className="card back" /><span className="card back" /></>}</div>
                    <span className="ava b">{mode === 'bot' ? '🤖' : i + 1}</span>
                    <span className="plate">{who(i)}{i === v.dealer && ' Ⓓ'}<small>{p.folded ? 'сбросил' : `🪙 ${p.chips}`}</small></span>
                    {p.bet > 0 && <span className="pot">{p.bet}</span>}
                  </div>
                ))}
              </div>
              <div className="cards">
                <Cards list={v.board} />
                {Array.from({ length: 5 - v.board.length }, (_, i) => <span key={i} className="slot" />)}
              </div>
              <span className="pot">Банк 🪙 {pot}</span>
            </div>
            <p className={`banner ${mine ? 'go' : ''}`} aria-live="polite">{v.done ? v.info : mine ? 'Ваш ход' : `Думает ${who(v.turn)}…`}</p>
            {me && <div className={`you ${mine ? 'turn' : ''}`}>
              <div className="cards hand"><Cards list={me.hand} /></div>
              <span className="plate">{combo && <b>{combo}</b>}<small>🪙 {me.chips}{me.bet > 0 && ` · ставка ${me.bet}`}{seat === v.dealer && ' · дилер'}{me.folded && ' · фолд'}</small></span>
            </div>}
            {mine && me && <div className="actions">
              <button className="danger" onClick={() => send({ type: 'fold' })}>Сбросить</button>
              <button onClick={() => send({ type: 'call' })}>{v.current > me.bet ? `Уравнять ${Math.min(v.current - me.bet, me.chips)}` : 'Пропустить'}</button>
              {raises.map((x) => <button className="gold" key={x} onClick={() => send({ type: 'raise', to: x })}>{x === me.bet + me.chips ? 'Ва-банк' : 'Поднять до'} {x}</button>)}
            </div>}
          </>}
          {mode === 'online' && <p className="panel">Комната {code}, игроков {joined} из 4. <button onClick={share}>Пригласить</button></p>}
          {((v?.done && (mode !== 'online' || seat >= 0)) || (!v && seat >= 0 && joined > 1)) && <button onClick={deal}>Раздать карты</button>}
        </>
      )}
    </main>
  );
}
