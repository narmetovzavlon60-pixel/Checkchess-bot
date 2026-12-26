import { Bot, InlineKeyboard } from 'grammy';

let bot: Bot | undefined;
const last = new Map<string, number>();
export const muted = new Set<number>();
export const setBot = (b: Bot) => { bot = b; };

// не чаще раза в минуту на человека и комнату; ошибки (бот заблокирован) не мешают игре
export function notify(userId: number, code: string, text: string) {
  const key = `${userId}:${code}`;
  if (!bot || muted.has(userId) || Date.now() - (last.get(key) ?? 0) < 60000) return;
  last.set(key, Date.now());
  let keyboard: InlineKeyboard | undefined;
  try { keyboard = new InlineKeyboard().url('Открыть / Ochish', `https://t.me/${bot.botInfo.username}?startapp=room_${code}`); } catch { /* имя бота ещё не получено */ }
  bot.api.sendMessage(userId, `${text}\n\n/mute — отключить / o‘chirish`, { reply_markup: keyboard }).catch((e) => console.error(e.message));
}
