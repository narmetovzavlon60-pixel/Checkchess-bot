import { useState } from 'react';
import Shop from './Shop';
import { useShop } from './data/themesShop';
import WebApp from '@twa-dev/sdk';
import App, { uid } from './App';
import Checkers from './Checkers';
import Durak from './Durak';
import Poker from './Poker';

const invited = WebApp.initDataUnsafe.start_param?.replace('room_', '');

export default function Root() {
  const [game, setGame] = useState(invited?.startsWith('S') ? 'checkers' : invited?.startsWith('D') ? 'durak' : invited?.startsWith('P') ? 'poker' : 'chess');
  const [shop, setShop] = useState(false);
  const { coins } = useShop();
  return (
    <>
      <div className="tabs">
        <button aria-pressed={game === 'chess'} onClick={() => { setGame('chess'); setShop(false); }}>Шахматы</button>
        <button aria-pressed={game === 'checkers'} onClick={() => { setGame('checkers'); setShop(false); }}>Шашки</button>
        <button aria-pressed={game === 'durak'} onClick={() => { setGame('durak'); setShop(false); }}>Дурак</button>
        <button aria-pressed={game === 'poker'} onClick={() => { setGame('poker'); setShop(false); }}>Покер</button>
        <button aria-pressed={shop} onClick={() => setShop(!shop)}>🪙 {coins}</button>
      </div>
      {shop && <Shop />}
      <div hidden={shop}>
      {game === 'poker' ? <Poker uid={uid} invited={invited?.startsWith('P') ? invited : undefined} /> : game === 'durak' ? <Durak uid={uid} invited={invited?.startsWith('D') ? invited : undefined} /> : game === 'chess' ? <App /> : <Checkers uid={uid} invited={invited?.startsWith('S') ? invited : undefined} />}
      </div>
    </>
  );
}
