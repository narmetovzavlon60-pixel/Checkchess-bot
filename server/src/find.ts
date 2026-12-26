import type { Server, Socket } from 'socket.io';

const waiting = new Map<string, { socket: Socket; id: string }>();
const rand = (n: number) => Math.random().toString(36).slice(2, 2 + n).toUpperCase().padEnd(n, '0');

// быстрый поиск соперника: первый ждёт, второй получает ту же комнату
export function matchmaking(io: Server, s: Socket) {
  const leave = () => waiting.forEach((w, g) => { if (w.socket === s) waiting.delete(g); });
  s.on('find', (p: { game?: unknown; id?: unknown }) => {
    const game = p?.game, id = p?.id;
    if (typeof game !== 'string' || typeof id !== 'string' || !'CSUMDN'.includes(game) || game.length !== 1) return;
    leave();
    const other = waiting.get(game);
    if (other && other.socket.connected && other.id !== id) {
      waiting.delete(game);
      const code = game === 'D' ? 'DP' + rand(4) : game + rand(5);
      s.emit('found', code); other.socket.emit('found', code);
    } else waiting.set(game, { socket: s, id });
    io.emit('online', io.engine.clientsCount);
  });
  s.on('disconnect', leave);
}
