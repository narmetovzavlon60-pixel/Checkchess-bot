import { ITEMS, useShop, choose, claimDaily, today } from './data/themesShop';
import { sound } from './utils/sound';

export default function Shop() {
  const save = useShop();
  return (
    <main>
      <h1>Магазин тем</h1>
      <p>Монет: {save.coins}. За партию 10, за победу ещё 50.</p>
      <button disabled={save.daily === today()} onClick={() => { claimDaily(); sound('end'); }}>
        {save.daily === today() ? 'Бонус получен, приходите завтра' : 'Забрать 100 монет'}
      </button>
      {[...new Set(ITEMS.map((i) => i.group))].map((group) => (
        <section key={group}>
          <h2>{group}</h2>
          {ITEMS.filter((i) => i.group === group).map((i) => {
            const has = !i.price || save.owned.includes(i.id);
            const on = save.active[group] ? save.active[group] === i.id : !i.price;
            return (
              <button key={i.id} className="item" aria-pressed={on} disabled={!has && save.coins < i.price}
                onClick={() => { if (choose(i)) sound('click'); }}>
                <i style={{ background: i.vars['--back'] ?? i.vars['--dark'] ?? i.vars['--cd'] ?? i.vars['--table'] ?? i.vars['--bg'] ?? '#5577aa' }} />
                {i.name}: {on ? 'выбрано' : has ? 'выбрать' : `купить за ${i.price}`}
              </button>
            );
          })}
        </section>
      ))}
    </main>
  );
}
