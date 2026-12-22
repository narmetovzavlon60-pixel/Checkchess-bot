import { ITEMS, useShop, choose, claimDaily, today } from './data/themesShop';
import { sound } from './utils/sound';

export default function Shop() {
  const save = useShop();
  const claimed = save.daily === today();
  return (
    <main>
      <div className="hero">
        <div>Ваш баланс<strong>🪙 {save.coins}</strong></div>
        <button disabled={claimed} onClick={() => { claimDaily(); sound('chip'); }}>{claimed ? 'Завтра ещё' : '🎁 +100'}</button>
      </div>
      {[...new Set(ITEMS.map((i) => i.group))].map((group) => (
        <section key={group}>
          <h2>{group}</h2>
          <div className="grid">
            {ITEMS.filter((i) => i.group === group).map((i) => {
              const v = i.vars;
              const has = !i.price || save.owned.includes(i.id);
              const on = save.active[group] ? save.active[group] === i.id : !i.price;
              const preview = v['--back'] ?? (v['--dark'] ? `conic-gradient(${v['--dark']} 25%,${v['--light']} 0 50%,${v['--dark']} 0 75%,${v['--light']} 0) 0 0/29px 29px`
                : v['--cd'] ? `conic-gradient(${v['--cd']} 25%,${v['--cl']} 0 50%,${v['--cd']} 0 75%,${v['--cl']} 0) 0 0/29px 29px`
                : v['--accent'] ? `linear-gradient(135deg,${v['--bg']} 50%,${v['--accent']})`
                : v['--table'] ?? (v['--pw'] ? 'linear-gradient(135deg,#f6d365,#8a2be2)' : 'linear-gradient(135deg,#3d5a80,#dce6f2)'));
              return (
                <button key={i.id} className="item" aria-pressed={on} disabled={!has && save.coins < i.price}
                  onClick={() => { if (choose(i)) sound(has ? 'click' : 'chip'); }}>
                  <i style={{ background: preview }} />
                  {i.name}
                  <small>{on ? '✓ выбрано' : has ? 'выбрать' : `🪙 ${i.price}`}</small>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
