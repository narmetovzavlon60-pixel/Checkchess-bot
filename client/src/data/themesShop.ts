import WebApp from '@twa-dev/sdk';
import { useEffect, useRef, useSyncExternalStore } from 'react';

type Item = { id: string; group: string; name: string; price: number; vars: Record<string, string> };
const item = (id: string, group: string, name: string, price: number, vars: Record<string, string> = {}): Item =>
  ({ id, group, name, price, vars });

export const ITEMS: Item[] = [
  item('chess', 'Шахматная доска', 'Синяя', 0),
  item('chess-wood', 'Шахматная доска', 'Дерево', 150, { '--light': '#e9cfa3', '--dark': '#8b5a33' }),
  item('chess-neon', 'Шахматная доска', 'Неон', 300, { '--light': '#b8fff1', '--dark': '#5b2a86' }),
  item('pieces', 'Шахматные фигуры', 'Классика', 0),
  item('pieces-gold', 'Шахматные фигуры', 'Золото', 250, { '--pw': 'sepia(1) saturate(4)' }),
  item('pieces-neon', 'Шахматные фигуры', 'Неон', 250, { '--pw': 'drop-shadow(0 0 3px #0ff)', '--pb': 'drop-shadow(0 0 3px #f0f)' }),
  item('checkers', 'Шашки', 'Синие', 0),
  item('checkers-wood', 'Шашки', 'Дерево', 150, { '--cl': '#e9cfa3', '--cd': '#8b5a33' }),
  item('checkers-mint', 'Шашки', 'Мята', 200, { '--cl': '#e4f7ee', '--cd': '#2f7d68' }),
  item('back', 'Рубашка карт', 'Классика', 0),
  item('back-neon', 'Рубашка карт', 'Неон', 200, { '--back': 'repeating-linear-gradient(45deg,#14f0d0 0 4px,#5b2a86 4px 10px)' }),
  item('back-gold', 'Рубашка карт', 'Золото', 300, { '--back': 'repeating-linear-gradient(45deg,#f6d365 0 4px,#9a6a12 4px 10px)' }),
  item('table', 'Фон стола', 'Без фона', 0),
  item('table-green', 'Фон стола', 'Сукно', 150, { '--table': '#14523a', '--fg': '#fff' }),
  item('table-wine', 'Фон стола', 'Бордо', 150, { '--table': '#4a1526', '--fg': '#fff' }),
  item('app', 'Тема приложения', 'Как в Telegram', 0),
  item('app-night', 'Тема приложения', 'Ночь', 100, { '--bg': '#0d1024', '--fg': '#eef0ff', '--accent': '#9d7bff' }),
  item('app-sunset', 'Тема приложения', 'Закат', 100, { '--bg': '#2b1630', '--fg': '#fff1e6', '--accent': '#ff8a5c' }),
];

type Save = { coins: number; owned: string[]; active: Record<string, string>; daily: string; wins: number; losses: number; updated: number; games: number; streak: number; got: string[]; day: { date: string; games: number; wins: number; got: string[] }; refPaid: number; welcomed: boolean; invited: number };
function load(): Save {
  const fresh: Save = { coins: 100, owned: [], active: {}, daily: '', wins: 0, losses: 0, updated: 0, games: 0, streak: 0, got: [], day: { date: '', games: 0, wins: 0, got: [] }, refPaid: 0, welcomed: false, invited: 0 };
  try { return { ...fresh, ...JSON.parse(localStorage.getItem('shop') ?? '{}') }; } catch { return fresh; }
}
let save = load();
const listeners = new Set<() => void>();
const startedWith = save.updated;
let pulled = false;
const api = (body: object) => fetch(`${import.meta.env.VITE_SOCKET_URL}/profile`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ initData: WebApp.initData, ...body }),
}).then((r) => { if (!r.ok) throw new Error(); return r.json(); });

function store(next: Save) {
  save = next;
  localStorage.setItem('shop', JSON.stringify(save));
  applyThemes();
  listeners.forEach((f) => f());
}
// +200 за каждого нового друга, +100 тому, кто пришёл по приглашению
function visit() {
  const ref = WebApp.initDataUnsafe.start_param?.match(/^ref_(\d+)$/)?.[1];
  fetch(`${import.meta.env.VITE_SOCKET_URL}/visit`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: WebApp.initData, ref }),
  }).then((r) => (r.ok ? r.json() : null)).then((v) => {
    if (!v) return;
    const fresh = Math.max(0, v.invited - save.refPaid), hello = v.welcome && !save.welcomed;
    if (fresh || hello || v.invited !== save.invited) update({ invited: v.invited, refPaid: save.refPaid + fresh, welcomed: save.welcomed || hello, coins: save.coins + fresh * 200 + (hello ? 100 : 0) });
  }).catch(() => {});
}
export function sync() {
  if (!WebApp.initData) return;
  api({}).then((r) => {
    pulled = true;
    if (r.save && r.save.updated > startedWith) store({ ...save, ...r.save });
    else api({ save }).catch(() => {});
    visit();
  }).catch(() => setTimeout(sync, 15000));
}

export function applyThemes() {
  const root = document.documentElement.style;
  ITEMS.flatMap((i) => Object.keys(i.vars)).forEach((k) => root.removeProperty(k));
  // порядок ITEMS: тема приложения применяется последней
  ITEMS.filter((i) => save.active[i.group] === i.id).forEach((i) => Object.entries(i.vars).forEach(([k, v]) => root.setProperty(k, v)));
}
function update(patch: Partial<Save>) {
  store({ ...save, ...patch, updated: Date.now() });
  if (pulled) api({ save }).catch(() => {});
}
export const useShop = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => save);

export function choose(i: Item) {
  const has = !i.price || save.owned.includes(i.id);
  if (!has && save.coins < i.price) return false;
  update({
    coins: save.coins - (has ? 0 : i.price),
    owned: has ? save.owned : [...save.owned, i.id],
    active: { ...save.active, [i.group]: i.id },
  });
  return true;
}
export const today = () => new Date().toDateString();
export const claimDaily = () => { if (save.daily !== today()) update({ daily: today(), coins: save.coins + 100, streak: save.daily === new Date(Date.now() - 864e5).toDateString() ? save.streak + 1 : 1 }); };

// 10 монет за участие, ещё 50 за победу
export function useReward(over: boolean, won: boolean, lost = false) {
  const paid = useRef(over);
  useEffect(() => {
    if (over && !paid.current) {
      update({ coins: save.coins + (won ? 60 : 10), day: { ...todayStats(), games: todayStats().games + 1, wins: todayStats().wins + (won ? 1 : 0) }, games: save.games + 1, wins: save.wins + (won ? 1 : 0), losses: save.losses + (lost ? 1 : 0) });
      window.dispatchEvent(new CustomEvent('result', { detail: won }));
    }
    paid.current = over;
  }, [over]);
}
export const claimAward = (id: string, coins: number) => { if (!save.got.includes(id)) update({ got: [...save.got, id], coins: save.coins + coins }); };
export const todayStats = () => (save.day.date === today() ? save.day : { date: today(), games: 0, wins: 0, got: [] as string[] });
export function claimTask(id: string, coins: number) {
  const day = todayStats();
  if (!day.got.includes(id)) update({ day: { ...day, got: [...day.got, id] }, coins: save.coins + coins });
}
