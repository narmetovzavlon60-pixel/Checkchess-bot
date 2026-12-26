import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { uid } from './uid';
import { sound } from './utils/sound';

const GAMES = [['C', 'Шахматы'], ['S', 'Шашки'], ['D', 'Дурак'], ['N', 'Нарды'], ['U', 'Уголки'], ['M', 'Морской бой']];

export default function Find({ onFound, onBot }: { onFound: (code: string) => void; onBot: (game: string) => void }) {
  const [game, setGame] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [online, setOnline] = useState(0);
  useEffect(() => {
    if (!game) return;
    setSeconds(0);
    const s = io(import.meta.env.VITE_SOCKET_URL);
    s.on('connect', () => s.emit('find', { game, id: uid }));
    s.on('online', setOnline);
    s.on('found', (code: string) => { sound('win'); onFound(code); });
    const t = setInterval(() => setSeconds((x) => x + 1), 1000);
    return () => { clearInterval(t); s.disconnect(); };
  }, [game]);
  return (
    <main>
      <h1>⚡ Найти соперника</h1>
      {!game ? <nav className="chips">{GAMES.map(([id, name]) => <button key={id} onClick={() => { sound('click'); setGame(id); }}>{name}</button>)}</nav> : (
        <div className="panel searching">
          <div className="loader wait" />
          <p>Ищем соперника… {seconds} с</p>
          {online > 0 && <p>Сейчас в игре: {online}</p>}
          {seconds >= 15 && <button className="gold" onClick={() => onBot(game)}>Пока никого — сыграть с ботом</button>}
          <button onClick={() => setGame('')}>Отмена</button>
        </div>
      )}
    </main>
  );
}
