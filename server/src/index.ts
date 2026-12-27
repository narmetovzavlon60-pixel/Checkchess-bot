import express from 'express';
import cors from 'cors';
import { profileRoutes, user } from './profile';
import { ratingRoutes, settle } from './rating';
import { notify, setBot, muted } from './notify';
import { arm, expire, mover } from './clock';
import { arenaSocket, arenaRoutes, isArena } from './arena';
import { matchmaking } from './find';
import { visitRoutes } from './visits';
import { resign, rematch, draw } from './match';
import { outcome } from './rating';
import { tournamentRoutes, match } from './tournament';
import { view as seaView } from './games/sea';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { Bot, InlineKeyboard } from 'grammy';
import { Room, newRoom, seat, move, moveCheckers, moveDurak, seatPoker, movePoker, moveNardy, moveSea, seatMany, moveMany } from './games/chess';
import { view as pokerView } from './games/poker';
import { view as durakView } from './games/durak';

const origin = process.env.WEBAPP_URL?.replace(/\/$/, '') || '*';
const app = express();
app.use(cors({ origin }));
app.get('/health', (_q, res) => { res.send('ok'); });
profileRoutes(app);
ratingRoutes(app);
tournamentRoutes(app);
visitRoutes(app);
arenaRoutes(app);
// одна ошибка не должна ронять все партии
process.on('unhandledRejection', (e) => console.error(e));
const http = createServer(app);
const io = new Server(http, { cors: { origin } });
const rooms = new Map<string, Room>();
const view = (r: Room) => ({ fen: r.game.fen(), ck: r.ck, ready: !!(r.w && r.b) });
// в дураке каждый получает только свою руку
async function send(code: string, r: Room) {
  arm(code, r);
  const sockets = await io.in(code).fetchSockets();
  const away = (uid?: string) => (uid && !sockets.some((x) => x.data.id === uid) ? r.tg?.[uid]?.id : undefined);
  const seat = mover(code, r);
  const turn = seat === null || code[0] === 'P' ? undefined : away([r.w, r.b][seat]);
  if (turn) notify(turn, code, '♟ Ваш ход! Часы идут.\n♟ Sizning navbatingiz!');
  for (const s of sockets) {
    const seat = s.data.role === 'w' ? 0 : s.data.role === 'b' ? 1 : -1;
    s.emit('state', { ...view(r), dk: r.dk && durakView(r.dk, code[0] === 'K' ? (/^\d$/.test(s.data.role) ? Number(s.data.role) : -1) : seat), joined: r.ids.length,
      clock: { names: seat < 0 ? [] : [seat, 1 - seat].map((i) => { const uid = [r.w, r.b][i]; return uid ? r.tg?.[uid]?.first_name ?? null : null; }), left: r.deadline ? r.deadline - Date.now() : null, lost: r.forfeit === undefined || seat < 0 ? null : seat !== r.forfeit,
        over: outcome(code, r) !== null, reason: r.reason, code, player: seat >= 0 || code[0] === 'P', tour: !!match(code) || isArena(code), arena: isArena(code),
        agreed: !!r.agreed, drawMine: r.drawBy === s.data.id, drawTheirs: !!r.drawBy && r.drawBy !== s.data.id,
        log: r.log ?? [],
        running: r.deadline && r.bank ? r.turnOf === seat : null,
        bank: r.bank && seat >= 0 ? [seat, 1 - seat].map((i) => i === r.turnOf && r.deadline ? Math.max(0, r.deadline - Date.now()) : r.bank![i]) : null,
        voted: !!r.votes?.includes(s.data.id), offered: !!r.votes?.some((v) => v !== s.data.id) }, nd: r.nd, sm: r.sm && seaView(r.sm, s.data.role === 'w' ? 0 : s.data.role === 'b' ? 1 : -1),
      pk: r.pk && pokerView(r.pk, /^[0-3]$/.test(s.data.role) ? Number(s.data.role) : -1) });
  }
}

io.on('connection', (s) => {
  matchmaking(io, s);
  arenaSocket(io, s);
  let code = '', id = '';
  s.on('join', (p: { code?: unknown; id?: unknown; initData?: unknown }) => {
    if (typeof p?.code !== 'string' || typeof p.id !== 'string' || !/^[A-Z0-9]{6}$/.test(p.code)) return;
    if (code) s.leave(code);
    code = p.code; id = p.id;
    const r = rooms.get(code) ?? newRoom(code);
    s.data.id = id;
    rooms.set(code, r);
    r.touched = Date.now();
    s.join(code);
    const pair = match(code), tg = user(p.initData);
    // в турнирную партию за стол садятся только назначенные участники
    s.data.role = code[0] === 'K' ? seatMany(r, code, id) : code[0] === 'P' ? seatPoker(r, id) : pair && !(tg && pair.ids.includes(tg.id)) ? 's' : seat(r, id);
    s.emit('role', s.data.role);
    const who = user(p.initData);
    // создатель ушёл отправлять приглашение: зовём его, когда соперник зашёл
    const host = r.w === id ? r.b : r.w;
    if (s.data.role !== 's' && host && host !== id && r.tg?.[host]) {
      void io.in(code).fetchSockets().then((all) => { if (!all.some((x) => x.data.id === host)) notify(r.tg![host].id, code, '🤝 Соперник зашёл в комнату.\n🤝 Raqib xonaga kirdi.'); });
    }
    if (who && (s.data.role === 'w' || s.data.role === 'b')) (r.tg ??= {})[id] = who;
    void send(code, r);
  });
  s.on('emote', (e: unknown) => {
    // только из списка, только игроки, не чаще раза в 2 секунды
    if (!code || s.data.role === 's' || Date.now() - (s.data.emoted ?? 0) < 2000 || !['👍', '😄', '😮', '😢', '🔥', '🤝'].includes(e as string)) return;
    s.data.emoted = Date.now();
    s.to(code).emit('emote', e);
  });
  s.on('draw', () => {
    const r = rooms.get(code);
    if (r && draw(code, r, id)) { void settle(code, r); void send(code, r); }
  });
  s.on('resign', () => {
    const r = rooms.get(code);
    if (r && resign(code, r, id)) { void settle(code, r); void send(code, r); }
  });
  s.on('rematch', async () => {
    const r = rooms.get(code);
    if (!r) return;
    if (rematch(code, r, id)) {
      for (const x of await io.in(code).fetchSockets()) {
        x.data.role = x.data.id === r.w ? 'w' : x.data.id === r.b ? 'b' : 's';
        x.emit('role', x.data.role);
      }
    }
    void send(code, r);
  });
  s.on('move', (m: { from?: unknown; to?: unknown; path?: unknown; action?: any }) => {
    const r = rooms.get(code);
    if (!r || !m || r.forfeit !== undefined) return;
    r.touched = Date.now();
    if (code[0] === 'K') moveMany(r, code, id, m.action);
    else if (code[0] === 'P') movePoker(r, id, m.action);
    else if (r.sm) moveSea(r, id, m.action);
    else if (r.nd) moveNardy(r, id, m.action);
    else if (r.dk) moveDurak(r, id, m.action);
    else if (r.ck) moveCheckers(r, id, m.path);
    else if (typeof m.from === 'string' && typeof m.to === 'string') move(r, id, m.from, m.to);
    void settle(code, r);
    void send(code, r);
  });
});
setInterval(() => rooms.forEach((r, c) => { if (expire(c, r)) { void settle(c, r); void send(c, r); } }), 1000);
setInterval(() => rooms.forEach((r, c) => { if (Date.now() - r.touched > 36e5) rooms.delete(c); }), 36e5);

if (process.env.BOT_TOKEN && process.env.WEBAPP_URL) {
  const bot = new Bot(process.env.BOT_TOKEN);
  bot.command('start', (c) => c.reply('Шахматы, шашки, дурак и покер', {
    reply_markup: new InlineKeyboard().webApp('Играть', process.env.WEBAPP_URL!),
  }));
  setBot(bot);
  bot.command('mute', (c) => { muted.add(c.from!.id); return c.reply('Уведомления выключены. Включить: /unmute'); });
  bot.command('unmute', (c) => { muted.delete(c.from!.id); return c.reply('Уведомления включены.'); });
  bot.command(['terms', 'privacy'], (c) => c.reply(
    'Checkchess: только развлечение и обучение, без игры на деньги. Полные условия и политика конфиденциальности внутри приложения.\n\n' +
    'Checkchess: faqat koʻngilochar va oʻrganish uchun, pulga oʻyin yoʻq. Toʻliq shartlar va maxfiylik siyosati ilova ichida.',
    { reply_markup: new InlineKeyboard().webApp('Открыть / Ochish', process.env.WEBAPP_URL!) }));
  bot.catch((e) => console.error(e.message));
  bot.start().catch((e) => console.error(e.message));
}
http.listen(Number(process.env.PORT) || 3001);
