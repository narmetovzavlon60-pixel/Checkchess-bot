import { useEffect, useState } from 'react';
import { useReward } from './data/themesShop';

type Time = { left: number | null; lost: boolean | null };
export const clock = (detail: Time | null) => window.dispatchEvent(new CustomEvent('clock', { detail }));

export default function Clock() {
  const [time, setTime] = useState<{ until: number | null; lost: boolean | null }>({ until: null, lost: null });
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<Time | null>).detail;
      setNow(Date.now());
      setTime({ until: d?.left != null ? Date.now() + d.left : null, lost: d?.lost ?? null });
    };
    const t = setInterval(() => setNow(Date.now()), 1000);
    window.addEventListener('clock', on);
    return () => { clearInterval(t); window.removeEventListener('clock', on); };
  }, []);
  useReward(time.lost !== null, time.lost === false, time.lost === true);
  if (time.lost !== null) return <p className="clock low">Время вышло: вы {time.lost ? 'проиграли' : 'победили'}</p>;
  if (time.until === null) return null;
  const s = Math.max(0, Math.ceil((time.until - now) / 1000));
  return <p className={`clock ${s <= 10 ? 'low' : ''}`}>⏱ {s} с на ход</p>;
}
