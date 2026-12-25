import { botMove } from './chessBot';
import { checkersMove } from './checkersBot';

// считаем прямо в приложении: расчёт ограничен по времени и не требует догружать файлы
export function think<T>(data: any, done: (move: T) => void) {
  const t = setTimeout(() => {
    if (data.game === 'chess') {
      const m = botMove(data.state, data.level);
      done({ from: m.from, to: m.to } as T);
    } else done(checkersMove(data.state, data.level) as T);
  }, 250);
  return () => clearTimeout(t);
}
