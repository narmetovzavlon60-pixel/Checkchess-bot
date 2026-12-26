import { uid } from './uid';
import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { io, Socket } from 'socket.io-client';
import WebApp from '@twa-dev/sdk';
import { useReward } from './data/themesShop';
import { think } from './ai/think';
import Player from './Players';
import { clock } from './Clock';
import { sound, muted, toggleMute } from './utils/sound';

type Mode = 'menu' | 'bot' | 'local' | 'online';
const random = () => Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');

export default function App({ invited }: { invited?: string }) {
  const [mode, setMode] = useState<Mode>(invited ? 'online' : 'menu');
  const [code, setCode] = useState(invited ?? '');
  const [fen, setFen] = useState(new Chess().fen());
  const [human, setHuman] = useState<'w' | 'b'>('w');
  const [level, setLevel] = useState(2);
  const [flip, setFlip] = useState(true);
  const [mute, setMute] = useState(muted);
  const [rules, setRules] = useState(false);
  const [role, setRole] = useState('');
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(false);
  const [from, setFrom] = useState('');
  const socket = useRef<Socket>();
  const game = new Chess(fen);
  const turn = game.turn();

  useReward(game.isGameOver(), mode !== 'local' && game.isCheckmate() && turn !== (mode === 'online' ? role : human), mode !== 'local' && role !== 's' && game.isCheckmate() && turn === (mode === 'online' ? role : human));

  const apply = (next: string) => {
    const count = (f: string) => f.split(' ')[0].replace(/[^a-z]/gi, '').length;
    const over = new Chess(next).isGameOver();
    setFen((old) => {
      if (old !== next) {
        sound(over ? 'end' : new Chess(next).inCheck() ? 'check' : count(next) < count(old) ? 'capture' : 'move');
        WebApp.HapticFeedback.impactOccurred('light');
      }
      return next;
    });
    setFrom('');
  };

  function move(a: string, b: string): boolean {
    const allowed = mode === 'local' || (mode === 'bot' && turn === human) || (mode === 'online' && ready && online && turn === role);
    if (!allowed) return false;
    const g = new Chess(fen);
    try { g.move({ from: a, to: b, promotion: 'q' }); } catch { return false; }
    if (mode === 'online') socket.current?.emit('move', { from: a, to: b });
    else apply(g.fen());
    return true;
  }

  useEffect(() => {
    if (mode !== 'bot' || turn === human || game.isGameOver()) return;
    return think<{ from: string; to: string }>({ game: 'chess', state: fen, level }, (m) => {
      const g = new Chess(fen);
      g.move({ ...m, promotion: 'q' });
      apply(g.fen());
    });
  }, [fen, mode, level, human]);

  useEffect(() => {
    if (mode !== 'online' || !code) return;
    const s = io(import.meta.env.VITE_SOCKET_URL);
    socket.current = s;
    s.on('connect', () => { setOnline(true); s.emit('join', { code, id: uid, initData: WebApp.initData }); });
    s.on('disconnect', () => setOnline(false));
    s.on('role', setRole);
    s.on('state', (v: { fen: string; ready: boolean }) => { clock((v as any).clock, s); setReady(v.ready); apply(v.fen); });
    return () => { s.disconnect(); clock(null); setOnline(false); setReady(false); };
  }, [mode, code]);

  const start = (m: Mode) => {
    sound('click');
    setHuman(Math.random() < 0.5 ? 'w' : 'b');
    setFen(new Chess().fen()); setFrom(''); setMode(m);
    setCode(m === 'online' ? 'C' + random().slice(1) : '');
  };
  const share = () => WebApp.openTelegramLink('https://t.me/share/url?url=' +
    encodeURIComponent(`https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=room_${code}`));

  const status = game.isCheckmate() ? `Мат. Победили ${turn === 'w' ? 'чёрные' : 'белые'}`
    : game.isStalemate() ? 'Пат. Ничья' : game.isDraw() ? 'Ничья'
    : mode === 'online' && !online ? 'Подключаемся к серверу…'
    : mode === 'online' && !ready ? 'Ждём соперника'
    : `Ход ${turn === 'w' ? 'белых' : 'чёрных'}${game.inCheck() ? ', шах' : ''}`;
  const dark = mode === 'online' ? role === 'b' : mode === 'bot' ? human === 'b' : mode === 'local' && flip && turn === 'b';
  const marks = Object.fromEntries((from ? [from, ...game.moves({ square: from as any, verbose: true }).map((m) => m.to)] : [])
    .map((q) => [q, { boxShadow: 'inset 0 0 0 4px #ffcf4a' }]));

  return (
    <main>
      <header>
        {mode !== 'menu' && <button onClick={() => start('menu')}>Меню</button>}
        <h1>Шахматы{WebApp.initDataUnsafe.user ? `, ${WebApp.initDataUnsafe.user.first_name}` : ''}</h1>
        <button aria-label="Звук" onClick={() => setMute(toggleMute())}>{mute ? '🔇' : '🔊'}</button>
        <button aria-label="Правила" onClick={() => setRules(!rules)}>?</button>
      </header>
      {rules && <p className="panel">Цель: поставить мат королю соперника. Пат даёт ничью. Пешка превращается в ферзя. Нажмите фигуру, затем клетку, или перетащите её. Режимы: комната с другом, бот или вдвоём на одном телефоне.</p>}
      {mode === 'menu' ? (
        <nav>
          <button onClick={() => start('online')}>Онлайн (комната)</button>
          <button onClick={() => start('bot')}>Играть с ботом</button>
          <button onClick={() => start('local')}>На одном экране</button>
          <label>Сложность бота
            <select value={level} onChange={(e) => setLevel(+e.target.value)}>
              <option value={1}>Лёгкая</option><option value={2}>Средняя</option><option value={3}>Сложная</option>
            </select>
          </label>
        </nav>
      ) : (
        <>
          <p aria-live="polite">{status}</p>
          <Player mine={false} mode={mode} color={dark ? 'w' : 'b'} active={!game.isGameOver() && turn === (dark ? 'w' : 'b')} />
          <Chessboard position={fen} boardOrientation={dark ? 'black' : 'white'} customSquareStyles={marks}
            customDarkSquareStyle={{ background: 'var(--dark, #3d5a80)' }} customLightSquareStyle={{ background: 'var(--light, #dce6f2)' }}
            onPieceDrop={(a, b) => move(a, b)}
            onSquareClick={(q) => { if (!from || !move(from, q)) setFrom(q); }} />
          <Player mine mode={mode} color={dark ? 'b' : 'w'} active={!game.isGameOver() && turn === (dark ? 'b' : 'w')} />
          {mode === 'local' && <label><input type="checkbox" checked={flip} onChange={() => setFlip(!flip)} /> Переворачивать доску</label>}
          {mode === 'online' && <p className="panel">Комната {code}. {role === 's' && 'Вы зритель. '}<button onClick={share}>Пригласить друга</button></p>}
          {mode !== 'online' && <button onClick={() => start(mode)}>Новая партия</button>}
        </>
      )}
    </main>
  );
}
