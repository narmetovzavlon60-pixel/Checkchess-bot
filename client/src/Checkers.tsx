import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import WebApp from '@twa-dev/sdk';
import { State, Move, start, variant, legal, apply, result } from './ai/checkersRules';
import { useReward } from './data/themesShop';
import { think } from './ai/think';
import Player from './Players';
import { startCorners } from './ai/corners';
import { clock } from './Clock';
import { sound, muted, toggleMute } from './utils/sound';

type Mode = 'menu' | 'bot' | 'local' | 'online';
const random = (p: string) => p + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0');

export default function Checkers({ uid, invited, corners }: { uid: string; invited?: string; corners?: boolean }) {
  const [mode, setMode] = useState<Mode>(invited ? 'online' : 'menu');
  const [code, setCode] = useState(invited ?? '');
  const [state, setState] = useState(corners ? startCorners : () => start(variant(invited ?? 'S')));
  const [sel, setSel] = useState<number[]>([]);
  const [human, setHuman] = useState<'w' | 'b'>('w');
  const [kind, setKind] = useState(invited?.[0] === 'E' ? 'E' : invited?.[0] === 'G' ? 'G' : 'S');
  const [level, setLevel] = useState(2);
  const [flip, setFlip] = useState(true);
  const [mute, setMute] = useState(muted);
  const [rules, setRules] = useState(false);
  const [role, setRole] = useState('');
  const [ready, setReady] = useState(false);
  const socket = useRef<Socket>();
  // откуда приехала шашка: пустая теперь клетка, где раньше стоял тот же цвет
  const prev = useRef(state.board), moved = useRef<{ from: number; to: number }>();
  if (prev.current !== state.board) {
    const old = prev.current, to = [...state.board].findIndex((p, q) => p !== '.' && old[q] === '.');
    const from = [...old].findIndex((p, q) => state.board[q] === '.' && p.toLowerCase() === state.board[to]?.toLowerCase());
    moved.current = to >= 0 && from >= 0 ? { from, to } : undefined;
    prev.current = state.board;
  }
  const winner = result(state);
  const moves = winner ? [] : legal(state);

  useReward(!!winner, mode !== 'local' && winner === (mode === 'online' ? role : human), mode !== 'local' && (winner === 'w' || winner === 'b') && role !== 's' && winner !== (mode === 'online' ? role : human));

  const update = (next: State) => {
    setState((old) => {
      if (old.board !== next.board) {
        const count = (s: State) => s.board.replace(/\./g, '').length;
        sound(result(next) ? 'end' : count(next) < count(old) ? 'capture' : 'move');
        WebApp.HapticFeedback.impactOccurred('light');
      }
      return next;
    });
    setSel([]);
  };

  useEffect(() => {
    if (mode !== 'bot' || state.turn === human || winner) return;
    return think<Move>({ game: 'checkers', state, level }, (m) => update(apply(state, m)));
  }, [state, mode, level, human]);

  useEffect(() => {
    if (mode !== 'online' || !code) return;
    const s = io(import.meta.env.VITE_SOCKET_URL);
    socket.current = s;
    s.on('connect', () => s.emit('join', { code, id: uid, initData: WebApp.initData }));
    s.on('disconnect', () => setReady(false));
    s.on('role', setRole);
    s.on('state', (v: { ck: State; ready: boolean }) => { clock((v as any).clock, s); setReady(v.ready); update(v.ck); });
    return () => { s.disconnect(); clock(null); setReady(false); };
  }, [mode, code]);

  const canPlay = mode === 'local' || (mode === 'bot' && state.turn === human) || (mode === 'online' && ready && role === state.turn);

  function click(q: number) {
    if (!canPlay) return;
    if (moves.some((m) => m.path[0] === q)) { sound('click'); setSel([q]); return; }
    const path = [...sel, q];
    const match: Move | undefined = moves.find((m) => path.every((x, i) => m.path[i] === x));
    if (!sel.length || !match) return;
    if (match.path.length > path.length) { setSel(path); return; }
    if (mode === 'online') { socket.current?.emit('move', { path }); setSel([]); }
    else update(apply(state, match));
  }

  const begin = (m: Mode) => {
    sound('click'); setHuman(Math.random() < 0.5 ? 'w' : 'b'); setState(corners ? startCorners() : start(variant(kind))); setSel([]); setMode(m);
    setCode(m === 'online' ? random(corners ? 'U' : kind) : '');
  };
  const share = () => WebApp.openTelegramLink('https://t.me/share/url?url=' +
    encodeURIComponent(`https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=room_${code}`));
  const reversed = mode === 'online' ? role === 'b' : mode === 'bot' ? human === 'b' : mode === 'local' && flip && state.turn === 'b';
  const cells = Array.from({ length: 64 }, (_, i) => reversed ? 63 - i : i);

  return (
    <main>
      <header>
        {mode !== 'menu' && <button onClick={() => begin('menu')}>Меню</button>}
        <h1>{corners ? 'Уголки' : 'Шашки'}</h1>
        <button aria-label="Звук" onClick={() => setMute(toggleMute())}>{mute ? '🔇' : '🔊'}</button>
        <button aria-label="Правила" onClick={() => setRules(!rules)}>?</button>
      </header>
      {rules && corners && <p className="panel">Переведите все 9 шашек в угол соперника. Ход на соседнюю клетку или прыжками через любые шашки, по горизонтали и вертикали. За 40 ходов нужно освободить свой угол, иначе поражение.</p>}
      {rules && !corners && kind !== 'S' && <p className="panel">{kind === 'E' ? 'Английские: простая ходит и бьёт только вперёд, дамка ходит на одну клетку. Бить обязательно.' : 'Поддавки: правила русских шашек, но выигрывает тот, кто остался без шашек или без ходов.'}</p>}
      {rules && !corners && kind === 'S' && <p className="panel">Простая ходит по диагонали вперёд, бьёт вперёд и назад. Дамка ходит на любое расстояние. Бить обязательно, серию нужно довести до конца, нажимая клетки по очереди. Кто не может ходить, проиграл. 15 ходов каждой стороны только дамками без взятий: ничья.</p>}
      {mode === 'menu' ? (
        <nav>
          <button onClick={() => begin('online')}>Онлайн (комната)</button>
          <button onClick={() => begin('bot')}>Играть с ботом</button>
          <button onClick={() => begin('local')}>На одном экране</button>
          {!corners && <label>Вид шашек
            <select value={kind} onChange={(e) => setKind(e.target.value)}><option value="S">Русские</option><option value="E">Английские</option><option value="G">Поддавки</option></select>
          </label>}
          <label>Сложность бота
            <select value={level} onChange={(e) => setLevel(+e.target.value)}>
              <option value={1}>Лёгкая</option><option value={2}>Средняя</option><option value={3}>Сложная</option>
            </select>
          </label>
        </nav>
      ) : (
        <>
          <p aria-live="polite">{winner === 'draw' ? 'Ничья' : winner ? `Победили ${winner === 'w' ? 'белые' : 'чёрные'}`
            : mode === 'online' && !ready ? 'Ждём соперника или сервер' : `Ход ${state.turn === 'w' ? 'белых' : 'чёрных'}${moves[0]?.taken.length ? ', нужно бить' : ''}`}</p>
          <Player mine={false} mode={mode} color={reversed ? 'w' : 'b'} active={!winner && state.turn === (reversed ? 'w' : 'b')} />
          <div className="board">
            {cells.map((q) => {
              const p = state.board[q];
              return (
                <button key={q} onClick={() => click(q)} aria-label={`Клетка ${'abcdefgh'[q & 7]}${8 - (q >> 3)}`}
                  className={`${((q >> 3) + (q & 7)) % 2 ? 'dark' : ''} ${sel.includes(q) ? 'sel' : ''} ${corners && sel.length && moves.some((m) => m.path[0] === sel[0] && m.path[1] === q) ? 'target' : ''}`}>
                  {p !== '.' && <i key={p + q} className={`${p.toLowerCase()} ${moved.current?.to === q ? 'slide' : ''}`}
                    style={moved.current?.to === q ? { '--dx': `${((moved.current.from & 7) - (q & 7)) * (reversed ? -119 : 119)}%`, '--dy': `${((moved.current.from >> 3) - (q >> 3)) * (reversed ? -119 : 119)}%` } as React.CSSProperties : undefined}>{p === p.toUpperCase() ? '♛' : ''}</i>}
                </button>
              );
            })}
          </div>
          <Player mine mode={mode} color={reversed ? 'b' : 'w'} active={!winner && state.turn === (reversed ? 'b' : 'w')} />
          {mode === 'local' && <label><input type="checkbox" checked={flip} onChange={() => setFlip(!flip)} /> Переворачивать доску</label>}
          {mode === 'online' && <p className="panel">Комната {code}. {role === 's' && 'Вы зритель. '}<button onClick={share}>Пригласить друга</button></p>}
          {mode !== 'online' && <button onClick={() => begin(mode)}>Новая партия</button>}
        </>
      )}
    </main>
  );
}
