import { lazy, Suspense, useEffect, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { uid } from './uid';
import { league } from './league';
import Clock from './Clock';
import { lang, toggleLang } from './i18n';
import Legal from './Legal';
import { useShop, claimDaily, today } from './data/themesShop';
import { sound } from './utils/sound';
const App = lazy(() => import('./App'));
const Checkers = lazy(() => import('./Checkers'));
const Durak = lazy(() => import('./Durak'));
const Poker = lazy(() => import('./Poker'));
const Nardy = lazy(() => import('./Nardy'));
const Shop = lazy(() => import('./Shop'));
const Profile = lazy(() => import('./Profile'));
const Sea = lazy(() => import('./Sea'));
const Find = lazy(() => import('./Find'));
const Awards = lazy(() => import('./Awards'));
const Tournament = lazy(() => import('./Tournament'));

const invited = (sessionStorage.getItem('room') || WebApp.initDataUnsafe.start_param)?.replace('room_', '');
const user = WebApp.initDataUnsafe.user;
const GAMES = [
  { id: 'chess', icon: '♞', name: 'Шахматы', hint: 'Три уровня бота', rules: 'Поставьте мат королю соперника.' },
  { id: 'checkers', icon: '⛂', name: 'Шашки', hint: 'Русские, с дамками', rules: 'Бить обязательно. Побеждает тот, кто оставил соперника без ходов.' },
  { id: 'corners', icon: '◩', name: 'Уголки', hint: 'Кто первым займёт угол', rules: 'Переведите все свои шашки в угол соперника раньше него.' },
  { id: 'sea', icon: '⚓', name: 'Морской бой', hint: 'Потопите флот', rules: 'Найдите и потопите все корабли соперника раньше него.' },
  { id: 'durak', icon: '♠', name: 'Дурак', hint: 'Подкидной и переводной', rules: 'Избавьтесь от всех карт раньше соперника. Козырь бьёт любую некозырную.' },
  { id: 'poker', icon: '♦', name: 'Покер', hint: 'Техасский Холдем', rules: 'Соберите лучшую комбинацию из 5 карт или заставьте всех сбросить.' },
  { id: 'nardy', icon: '⚅', name: 'Нарды', hint: 'Длинные, с костями', rules: 'Заведите шашки в дом и выведите все 15 раньше соперника.' },
];
const prefix: Record<string, string> = { C: 'chess', S: 'checkers', D: 'durak', P: 'poker', N: 'nardy', U: 'corners', M: 'sea', T: 'tour' };

export default function Root() {
  const [page, setPage] = useState(prefix[invited?.[0] ?? ''] ?? 'lobby');
  const [splash, setSplash] = useState(true);
  const [room, setRoom] = useState(invited);
  const [board, setBoard] = useState('');
  const [help, setHelp] = useState(false);
  const [result, setResult] = useState<boolean | null>(null);
  const [top, setTop] = useState<{ name: string; rating: number }[]>([]);
  const [me, setMe] = useState<{ rating: number; wins: number; losses: number; draws: number; place: number } | null>(null);
  const [legal, setLegal] = useState(false);
  const [shop, setShop] = useState(false);
  const save = useShop();

  // незаконченная партия за последние 30 минут
  const last = (() => { try { const x = JSON.parse(localStorage.getItem('last') ?? 'null'); return x && Date.now() - x.at < 18e5 ? x.code as string : ''; } catch { return ''; } })();
  const resume = () => { sessionStorage.setItem('room', last); location.reload(); };
  useEffect(() => {
    sessionStorage.removeItem('room');
    const t = setTimeout(() => setSplash(false), 1700);
    const done = (e: Event) => {
      const won = (e as CustomEvent<boolean>).detail;
      setResult(won);
      if (won) { sound('win'); WebApp.HapticFeedback.notificationOccurred('success'); }
      setTimeout(() => setResult(null), 2600);
    };
    window.addEventListener('result', done);
    return () => { clearTimeout(t); window.removeEventListener('result', done); };
  }, []);
  useEffect(() => {
    if (page !== 'lobby') return;
    fetch(`${import.meta.env.VITE_SOCKET_URL}/top?game=${board}`).then((r) => (r.ok ? r.json() : [])).then(setTop).catch(() => setTop([]));
    fetch(`${import.meta.env.VITE_SOCKET_URL}/me`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: WebApp.initData }) })
      .then((r) => (r.ok ? r.json() : null)).then(setMe).catch(() => {});
  }, [page, board]);

  const invite = () => { sound('click'); WebApp.openTelegramLink('https://t.me/share/url?url=' +
    encodeURIComponent(`https://t.me/${import.meta.env.VITE_BOT_USERNAME}?startapp=ref_${user?.id ?? 0}`) +
    '&text=' + encodeURIComponent('Сыграем? Шахматы, шашки, дурак и нарды прямо в Telegram')); };
  const go = (id: string) => {
    if (id === 'find' || id === 'tour') { try { WebApp.requestWriteAccess(); } catch { /* старый Telegram */ } } setRoom(undefined); sound('click'); setPage(id); setShop(false); };
  const avatar = user?.photo_url
    ? <img className="avatar" src={user.photo_url} alt="" />
    : <span className="avatar">{user?.first_name[0] ?? '♛'}</span>;

  if (splash) return (
    <div className="splash">
      <div className="logo">♛</div>
      <h1>Game Hub</h1>
      {avatar}
      <p>{user?.first_name ?? 'Гость'} · 🪙 {save.coins}</p>
      <div className="loader" />
    </div>
  );
  return (
    <>
      <div className="tabs">
        <button onClick={() => go('lobby')}>⌂ Игры</button>
        <button aria-pressed={shop} onClick={() => { sound('click'); setShop(!shop); }}>🛍 Магазин · 🪙 {save.coins}</button>
      </div>
      <Suspense fallback={<div className="loader wait" />}>
      {shop && <Shop />}
      <div hidden={shop} className={`page in-${page}`} key={page}>
        {page === 'chess' && <App invited={room?.[0] === 'C' ? room : undefined} />}
        {page === 'checkers' && <Checkers uid={uid} invited={room?.[0] === 'S' ? room : undefined} />}
        {page === 'corners' && <Checkers key="u" corners uid={uid} invited={room?.[0] === 'U' ? room : undefined} />}
        {page === 'sea' && <Sea uid={uid} invited={room?.[0] === 'M' ? room : undefined} />}
        {page === 'durak' && <Durak uid={uid} invited={room?.[0] === 'D' ? room : undefined} />}
        {page === 'poker' && <Poker uid={uid} invited={room?.[0] === 'P' ? room : undefined} />}
        {page === 'profile' && <Profile />}
        {page === 'find' && <Find onFound={(code) => { setRoom(code); setPage(prefix[code[0]]); }} onBot={(g) => go(prefix[g])} />}
        {page === 'awards' && <Awards />}
        {page === 'tour' && <Tournament invited={room?.[0] === 'T' ? room : undefined} />}
        {page === 'nardy' && <Nardy uid={uid} invited={room?.[0] === 'N' ? room : undefined} />}
        {page === 'lobby' && (
          <main>
            <header><button className="me" aria-label="Профиль" onClick={() => go('profile')}>{avatar}</button><h1 onClick={() => go('profile')}>{user?.first_name ?? 'Гость'}<small>{league(me?.rating ?? 1000).icon} {league(me?.rating ?? 1000).name} · {me?.rating ?? 1000} · Профиль ›</small></h1>
              <button aria-label="Til / Язык" onClick={toggleLang}>{lang === 'ru' ? 'UZ' : 'RU'}</button>
              <button aria-label="Правила" onClick={() => setHelp(!help)}>?</button></header>
            <button className="bonus" disabled={save.daily === today()} onClick={() => { claimDaily(); sound('chip'); }}>
              <span>🪙 <b>{save.coins}</b></span>{save.daily === today() ? 'Бонус получен' : 'Забрать +100'}
            </button>
            {last && <button className="bonus" onClick={resume}>↩ Вернуться в партию<span>{last}</span></button>}
            <button className="find" onClick={() => go('find')}>⚡ Найти соперника<small>Онлайн с любым игроком</small></button>
            <button className="bonus" onClick={invite}>🎁 Пригласить друга<span>+200 🪙 · {save.invited}</span></button>
            <button className="bonus" onClick={() => go('tour')}>🏆 Турниры<span>до 8 игроков</span></button>
            <button className="bonus" onClick={() => go('awards')}>🏅 Задания и достижения<span>{save.got.length} / 10</span></button>
            <h2>Выберите игру</h2>
            <div className="list">
              {GAMES.map((g) => (
                <button key={g.id} className={`row-game g-${g.id}`} onClick={() => go(g.id)}>
                  <i>{g.icon}</i><span><b>{g.name}</b><small>{g.hint}</small></span><em>Играть</em>
                </button>
              ))}
            </div>
            <button className="legal-link" onClick={() => setLegal(true)}>{lang === 'ru' ? 'Условия и конфиденциальность' : 'Shartlar va maxfiylik'}</button>
            {legal && <div className="legal-layer"><Legal onClose={() => setLegal(false)} /></div>}
            <p className="version">v 26.12-2</p>
            {help && <div className="panel">{GAMES.map((g) => <p key={g.id}><b>{g.name}.</b> {g.rules}</p>)}
              <p>В каждой игре есть режимы: комната с друзьями, бот и один телефон на двоих.</p></div>}
            <h2>Рейтинг онлайн-игроков</h2>
            <div className="chips">{[['', 'Все'], ['C', 'Шахматы'], ['S', 'Шашки'], ['D', 'Дурак'], ['N', 'Нарды'], ['U', 'Уголки'], ['M', 'Морской бой']].map(([id, name]) =>
              <button key={id} aria-pressed={board === id} onClick={() => { sound('click'); setTop([]); setBoard(id); }}>{name}</button>)}</div>
            {top.length > 0 ? <ol className="panel top">{top.map((p, i) => <li key={i}>{p.name}<b>{p.rating}</b></li>)}</ol>
              : <p className="panel">Пока никого. Сыграйте онлайн первым.</p>}
          </main>
        )}
        <Clock key={`clock-${page}`} />
      </div>
      </Suspense>
      {result !== null && (
        <div className={`result ${result ? 'won' : ''}`} onClick={() => setResult(null)}>
          {result && Array.from({ length: 24 }, (_, i) => <span key={i} style={{ left: `${(i * 41) % 100}%`, animationDelay: `${(i % 8) * 0.1}s`, background: `hsl(${i * 47} 90% 62%)` }} />)}
          <div><i>{result ? '🏆' : '🏁'}</i>{result ? 'Победа!' : 'Партия окончена'}<small>+{result ? 60 : 10} монет</small></div>
        </div>
      )}
    </>
  );
}
