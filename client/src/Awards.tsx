import { useShop, claimAward, claimTask, todayStats } from './data/themesShop';
import { sound } from './utils/sound';

// id, значок, название, поле прогресса, цель, награда
const LIST = [
  ['first', '🎯', 'Первая партия', 'games', 1, 20], ['g25', '🎲', '25 партий', 'games', 25, 100], ['g100', '🔥', '100 партий', 'games', 100, 300],
  ['win1', '🥉', 'Первая победа', 'wins', 1, 30], ['win10', '🥈', '10 побед', 'wins', 10, 100], ['win50', '🥇', '50 побед', 'wins', 50, 400],
  ['s3', '📅', '3 дня подряд', 'streak', 3, 70], ['s7', '🗓', '7 дней подряд', 'streak', 7, 200],
  ['t1', '🎨', 'Первая купленная тема', 'themes', 1, 30], ['t5', '👑', '5 купленных тем', 'themes', 5, 150],
] as const;

const TASKS = [
  ['play1', 'Сыграть 1 партию', 'games', 1, 20], ['play3', 'Сыграть 3 партии', 'games', 3, 50], ['win1', 'Победить 1 раз', 'wins', 1, 40],
] as const;

export default function Awards() {
  const save = useShop();
  const value = { games: save.games, wins: save.wins, streak: save.streak, themes: save.owned.length };
  return (
    <main>
      <h1>📋 Задания на сегодня</h1>
      <div className="list">
        {TASKS.map(([id, name, field, goal, coins]) => {
          const day = todayStats(), now = Math.min(day[field], goal), got = day.got.includes(id);
          return (
            <div key={id} className="panel award">
              <span><b>{name}</b><progress value={now} max={goal} /><small>{now} / {goal}</small></span>
              <button disabled={got || now < goal} onClick={() => { claimTask(id, coins); sound('chip'); }}>{got ? '✓' : `+${coins} 🪙`}</button>
            </div>
          );
        })}
      </div>
      <h1>🏅 Достижения</h1>
      <div className="list">
        {LIST.map(([id, icon, name, field, goal, coins]) => {
          const now = Math.min(value[field], goal), got = save.got.includes(id);
          return (
            <div key={id} className="panel award">
              <i>{icon}</i>
              <span><b>{name}</b><progress value={now} max={goal} /><small>{now} / {goal}</small></span>
              <button disabled={got || now < goal} onClick={() => { claimAward(id, coins); sound('win'); }}>{got ? '✓' : `+${coins} 🪙`}</button>
            </div>
          );
        })}
      </div>
    </main>
  );
}
