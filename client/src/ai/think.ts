// бот думает в отдельном потоке, чтобы интерфейс не подвисал
export function think<T>(data: object, done: (move: T) => void) {
  const w = new Worker(new URL('./bot.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = (e) => { done(e.data); w.terminate(); };
  const t = setTimeout(() => w.postMessage(data), 400);
  return () => { clearTimeout(t); w.terminate(); };
}
