// один постоянный фоновый поток: повторный запуск на каждом ходу тормозил слабые телефоны
const create = () => new Worker(new URL('./bot.worker.ts', import.meta.url), { type: 'module' });
let worker: Worker | undefined, busy = false;

export function think<T>(data: object, done: (move: T) => void) {
  if (busy) { worker!.terminate(); worker = undefined; busy = false; }
  const w = (worker ??= create());
  let mine = false;
  const t = setTimeout(() => {
    mine = busy = true;
    w.onmessage = (e) => { mine = busy = false; done(e.data); };
    w.postMessage(data);
  }, 200);
  return () => {
    clearTimeout(t);
    if (mine) { w.terminate(); worker = undefined; busy = false; }
  };
}
