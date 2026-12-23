import { botMove } from './chessBot';
import { checkersMove } from './checkersBot';
onmessage = (e) => {
  const { game, state, level } = e.data;
  if (game === 'chess') { const m = botMove(state, level); postMessage({ from: m.from, to: m.to }); }
  else postMessage(checkersMove(state, level));
};
